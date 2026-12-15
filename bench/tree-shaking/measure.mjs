#!/usr/bin/env node
/**
 * Reproducible tree-shaking size measurements for is-kit (#569).
 *
 * Separate from CI regressions (`pnpm test:treeshake`). Uses the same pinned
 * bundlers from `tests/tree-shaking/` and the fixtures in `./fixtures/`.
 *
 * Examples:
 *   node bench/tree-shaking/measure.mjs --package current
 *   node bench/tree-shaking/measure.mjs --package 1.17.2 --package 1.18.0 --package current
 *   node bench/tree-shaking/measure.mjs --package current --json --write
 *
 * `--write` saves a local gitignored `results.json` for inspection. Prefer
 * re-running the harness over committing generated snapshots.
 */
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
  copyFileSync
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(ROOT, '../..');
const TOOLING = join(REPO, 'tests/tree-shaking');
const FIXTURES = join(ROOT, 'fixtures');
const DEFAULT_RESULTS_PATH = join(ROOT, 'results.json');
const GZIP_LEVEL = 9;
const PRE_CHANGE_MAIN = 'f899ece6e606095361ee4baf63e2d4e22a1b4186';

const ESBUILD_OPTIONS = {
  bundle: true,
  format: 'esm',
  target: 'es2020',
  platform: 'browser',
  write: false,
  logLevel: 'silent',
  treeShaking: true
};

const ROLLDOWN_INPUT_OPTIONS = {
  treeshake: true
};

const ROLLDOWN_OUTPUT_OPTIONS = {
  format: 'es'
  // Note: no target/platform — Rolldown uses its defaults unless configured.
};

const args = process.argv.slice(2);
const wantJson = args.includes('--json');
const wantWrite = args.includes('--write');
const writePathArg = (() => {
  const idx = args.indexOf('--write-to');
  return idx >= 0 && args[idx + 1] ? resolve(args[idx + 1]) : null;
})();
const packageArgs = [];
const tarballArgs = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--package' && args[i + 1]) {
    packageArgs.push(args[i + 1]);
    i += 1;
  } else if (args[i] === '--tarball' && args[i + 1]) {
    tarballArgs.push(args[i + 1]);
    i += 1;
  }
}
if (packageArgs.length === 0 && tarballArgs.length === 0) {
  packageArgs.push('current');
}

/** Workloads that are unsupported only when the export is absent from the package. */
const EXPORT_REQUIRED = {
  constraint: 'constraint'
};

const ensureTooling = async () => {
  const esbuildEntry = join(TOOLING, 'node_modules/esbuild/lib/main.js');
  const rolldownEntry = join(TOOLING, 'node_modules/rolldown/dist/index.mjs');
  if (!existsSync(esbuildEntry) || !existsSync(rolldownEntry)) {
    throw new Error(
      'Missing bundlers. Run: pnpm --dir tests/tree-shaking install --frozen-lockfile'
    );
  }
  const esbuild = await import(pathToFileURL(esbuildEntry).href);
  const rolldown = await import(pathToFileURL(rolldownEntry).href);
  return { esbuild, rolldown };
};

const run = (command, argsList, cwd, env = process.env) =>
  execFileSync(command, argsList, {
    cwd,
    env,
    stdio: 'pipe',
    encoding: 'utf8'
  });

const sha256File = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const packPublished = (version, destDir) => {
  const out = run(
    'npm',
    ['pack', `is-kit@${version}`, '--pack-destination', destDir],
    destDir
  );
  const name = out.trim().split('\n').filter(Boolean).at(-1);
  return join(destDir, name);
};

const packCurrent = (destDir) => {
  run('npm', ['pack', '--pack-destination', destDir], REPO);
  const [name] = readdirSync(destDir).filter((n) => n.endsWith('.tgz'));
  if (!name) throw new Error('npm pack produced no tarball');
  return join(destDir, name);
};

const packGitCommit = (sha, destDir) => {
  const work = mkdtempSync(join(tmpdir(), `is-kit-pack-${sha.slice(0, 7)}-`));
  try {
    execFileSync('bash', ['-lc', `git archive ${sha} | tar -x -C "${work}"`], {
      cwd: REPO,
      stdio: 'pipe'
    });
    run('pnpm', ['install', '--frozen-lockfile'], work);
    run('pnpm', ['build'], work);
    run('npm', ['pack', '--pack-destination', destDir], work);
    const [name] = readdirSync(destDir).filter((n) => n.endsWith('.tgz'));
    return join(destDir, name);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
};

const resolvePackage = (spec, destDir) => {
  if (spec === 'current') {
    const commit = run('git', ['rev-parse', 'HEAD'], REPO).trim();
    return {
      id: `candidate-${commit.slice(0, 7)}`,
      tarball: packCurrent(destDir),
      note: 'local working tree build (candidate)',
      candidateCommit: commit
    };
  }
  if (
    spec === 'main-before' ||
    spec === PRE_CHANGE_MAIN ||
    spec.startsWith('f899ece')
  ) {
    const dir = mkdtempSync(join(destDir, 'main-'));
    mkdirSync(dir, { recursive: true });
    return {
      id: `main-${PRE_CHANGE_MAIN.slice(0, 7)}`,
      tarball: packGitCommit(PRE_CHANGE_MAIN, dir),
      note: `exact pre-change main ${PRE_CHANGE_MAIN}`,
      sourceCommit: PRE_CHANGE_MAIN
    };
  }
  if (/^\d+\.\d+\.\d+$/.test(spec)) {
    return {
      id: `v${spec}`,
      tarball: packPublished(spec, destDir),
      note: `published is-kit@${spec}`
    };
  }
  throw new Error(`Unknown --package ${spec}`);
};

const resolveTarball = (tarballPath) => {
  const abs = resolve(tarballPath);
  if (!existsSync(abs)) throw new Error(`Missing tarball ${abs}`);
  return {
    id: basename(abs).replace(/\.tgz$/, ''),
    tarball: abs,
    note: `local tarball ${abs}`
  };
};

const packageHasExport = (installedRoot, exportName) => {
  const requireInstalled = createRequire(join(installedRoot, 'package.json'));
  try {
    const mod = requireInstalled('./dist/index.js');
    return Object.hasOwn(mod, exportName);
  } catch {
    const dts = readFileSync(join(installedRoot, 'dist/index.d.ts'), 'utf8');
    return new RegExp(
      `\\b(?:declare\\s+)?(?:const|function|class|type|interface)\\s+${exportName}\\b|\\bexport\\s*\\{[^}]*\\b${exportName}\\b`
    ).test(dts);
  }
};

async function bundleEsbuild(esbuild, entry, minify) {
  const result = await esbuild.build({
    entryPoints: [entry],
    minify,
    ...ESBUILD_OPTIONS
  });
  return result.outputFiles[0].text;
}

async function bundleRolldown(rolldown, entry, minify) {
  const bundle = await rolldown.rolldown({
    input: entry,
    ...ROLLDOWN_INPUT_OPTIONS
  });
  try {
    const { output } = await bundle.generate({
      ...ROLLDOWN_OUTPUT_OPTIONS,
      minify: Boolean(minify)
    });
    return output[0].code;
  } finally {
    await bundle.close();
  }
}

const { esbuild, rolldown } = await ensureTooling();
const fixtures = readdirSync(FIXTURES)
  .filter((f) => f.endsWith('.mjs'))
  .sort();

const candidateCommit = run('git', ['rev-parse', 'HEAD'], REPO).trim();
const packRoot = mkdtempSync(join(tmpdir(), 'is-kit-measure-packs-'));
const results = {
  meta: {
    measuredAt: new Date().toISOString(),
    candidateCommit,
    preChangeMain: PRE_CHANGE_MAIN,
    fixturesDir: 'bench/tree-shaking/fixtures',
    gzipLevel: GZIP_LEVEL,
    bundlers: {
      esbuild: {
        version: esbuild.version,
        effectiveOptions: {
          ...ESBUILD_OPTIONS,
          minify: '(varied: false | true)'
        }
      },
      rolldown: {
        version: rolldown.VERSION ?? 'unknown',
        effectiveOptions: {
          input: ROLLDOWN_INPUT_OPTIONS,
          output: {
            ...ROLLDOWN_OUTPUT_OPTIONS,
            minify: '(varied: false | true)'
          },
          note: 'No target or platform configured; Rolldown defaults apply.'
        }
      }
    },
    reproduction: [
      'pnpm --dir tests/tree-shaking install --frozen-lockfile',
      'pnpm build',
      'node bench/tree-shaking/measure.mjs --package 1.17.2 --package 1.18.0 --package main-before --package current --json'
    ]
  },
  packages: []
};

const resolved = [
  ...packageArgs.map((spec) => {
    const dest = mkdtempSync(join(packRoot, 'pkg-'));
    return resolvePackage(spec, dest);
  }),
  ...tarballArgs.map((path) => resolveTarball(path))
];

try {
  for (const pkg of resolved) {
    const tarballSha256 = sha256File(pkg.tarball);
    const consumer = mkdtempSync(join(tmpdir(), `is-kit-measure-${pkg.id}-`));
    writeFileSync(
      join(consumer, 'package.json'),
      JSON.stringify({ private: true, type: 'module' })
    );
    run(
      'npm',
      [
        'install',
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--package-lock=false',
        pkg.tarball
      ],
      consumer
    );

    const installedRoot = join(consumer, 'node_modules/is-kit');
    const installedPkg = JSON.parse(
      readFileSync(join(installedRoot, 'package.json'), 'utf8')
    );

    const workloads = {};
    for (const file of fixtures) {
      const name = basename(file, '.mjs');
      const requiredExport = EXPORT_REQUIRED[name];
      if (requiredExport && !packageHasExport(installedRoot, requiredExport)) {
        workloads[name] = {
          skipped: true,
          reason: `N/A: package does not export \`${requiredExport}\` (verified)`
        };
        continue;
      }

      const entry = join(consumer, file);
      copyFileSync(join(FIXTURES, file), entry);

      let esbUnmin;
      let esbMin;
      let rollUnmin;
      let rollMin;
      try {
        esbUnmin = await bundleEsbuild(esbuild, entry, false);
        esbMin = await bundleEsbuild(esbuild, entry, true);
        rollUnmin = await bundleRolldown(rolldown, entry, false);
        rollMin = await bundleRolldown(rolldown, entry, true);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`Bundler failure for ${pkg.id} / ${name}: ${message}`, {
          cause: error
        });
      }

      workloads[name] = {
        sourceFile: `bench/tree-shaking/fixtures/${file}`,
        esbuild: {
          unminified: Buffer.byteLength(esbUnmin),
          minified: Buffer.byteLength(esbMin),
          gzipUnmin: gzipSync(esbUnmin, { level: GZIP_LEVEL }).length,
          gzipMin: gzipSync(esbMin, { level: GZIP_LEVEL }).length
        },
        rolldown: {
          unminified: Buffer.byteLength(rollUnmin),
          minified: Buffer.byteLength(rollMin),
          gzipUnmin: gzipSync(rollUnmin, { level: GZIP_LEVEL }).length,
          gzipMin: gzipSync(rollMin, { level: GZIP_LEVEL }).length
        }
      };
    }

    results.packages.push({
      id: pkg.id,
      note: pkg.note,
      installedVersion: installedPkg.version,
      tarball: basename(pkg.tarball),
      tarballSha256,
      candidateCommit: pkg.candidateCommit,
      sourceCommit: pkg.sourceCommit,
      packageExports: installedPkg.exports,
      dependencies: installedPkg.dependencies ?? {},
      sideEffects: installedPkg.sideEffects,
      workloads
    });
    rmSync(consumer, { recursive: true, force: true });
  }
} finally {
  rmSync(packRoot, { recursive: true, force: true });
}

const outPath = writePathArg ?? (wantWrite ? DEFAULT_RESULTS_PATH : null);
if (outPath) {
  writeFileSync(outPath, `${JSON.stringify(results, null, 2)}\n`);
  console.error(`wrote ${outPath}`);
}

if (wantJson || outPath) {
  console.log(JSON.stringify(results, null, 2));
} else {
  console.log(JSON.stringify(results.meta, null, 2));
  for (const bundler of ['esbuild', 'rolldown']) {
    console.log(`\n## ${bundler} (unmin / min / gzip-min)`);
    const header =
      'workload'.padEnd(20) +
      results.packages.map((p) => p.id.padStart(28)).join('');
    console.log(header);
    for (const file of fixtures) {
      const name = basename(file, '.mjs');
      const cells = results.packages.map((p) => {
        const w = p.workloads[name];
        if (!w || w.skipped) return 'N/A'.padStart(28);
        const s = w[bundler];
        return `${s.unminified}/${s.minified}/${s.gzipMin}`.padStart(28);
      });
      console.log(name.padEnd(20) + cells.join(''));
    }
  }
}
