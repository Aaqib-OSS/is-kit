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
 *   node bench/tree-shaking/measure.mjs --package current --json
 */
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
import { tmpdir } from 'node:os';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(ROOT, '../..');
const TOOLING = join(REPO, 'tests/tree-shaking');
const FIXTURES = join(ROOT, 'fixtures');
const TARGET = 'es2020';
const GZIP_LEVEL = 9;
const PRE_CHANGE_MAIN = 'f899ece6e606095361ee4baf63e2d4e22a1b4186';

const args = process.argv.slice(2);
const wantJson = args.includes('--json');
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

const WORKLOAD_MIN = {
  constraint: '1.18.0'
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

const packPublished = (version, destDir) => {
  const out = run(
    'npm',
    [
      'pack',
      `is-kit@${version}`,
      '--pack-destination',
      destDir,
      '--safe-chain-skip-minimum-package-age'
    ],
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
    run('git', ['archive', '--format=tar', sha], REPO, process.env);
    // Extract via git archive piped to tar in workdir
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
    return {
      id: `current-${run('git', ['rev-parse', '--short', 'HEAD'], REPO).trim()}`,
      tarball: packCurrent(destDir),
      note: 'local working tree build'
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
      note: `exact pre-change main ${PRE_CHANGE_MAIN}`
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

async function bundleEsbuild(esbuild, entry, minify) {
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    minify,
    format: 'esm',
    target: TARGET,
    platform: 'browser',
    write: false,
    logLevel: 'silent',
    treeShaking: true
  });
  return result.outputFiles[0].text;
}

async function bundleRolldown(rolldown, entry, minify) {
  const bundle = await rolldown.rolldown({ input: entry, treeshake: true });
  try {
    const { output } = await bundle.generate({
      format: 'es',
      minify: Boolean(minify)
    });
    return output[0].code;
  } finally {
    await bundle.close();
  }
}

const versionSatisfiesMin = (pkgId, minVersion) => {
  if (!minVersion) return true;
  if (pkgId.startsWith('v1.17.')) return false;
  return true;
};

const { esbuild, rolldown } = await ensureTooling();
const fixtures = readdirSync(FIXTURES)
  .filter((f) => f.endsWith('.mjs'))
  .sort();

const packRoot = mkdtempSync(join(tmpdir(), 'is-kit-measure-packs-'));
const results = {
  meta: {
    esbuild: esbuild.version,
    rolldown: rolldown.VERSION ?? 'unknown',
    target: TARGET,
    gzipLevel: GZIP_LEVEL,
    measuredAt: new Date().toISOString(),
    preChangeMain: PRE_CHANGE_MAIN,
    fixturesDir: FIXTURES,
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
        '--safe-chain-skip-minimum-package-age',
        pkg.tarball
      ],
      consumer
    );

    const installedVersion = JSON.parse(
      readFileSync(join(consumer, 'node_modules/is-kit/package.json'), 'utf8')
    ).version;

    const workloads = {};
    for (const file of fixtures) {
      const name = basename(file, '.mjs');
      const min = WORKLOAD_MIN[name];
      if (
        min &&
        !versionSatisfiesMin(pkg.id, min) &&
        pkg.id.startsWith('v1.17')
      ) {
        workloads[name] = {
          skipped: true,
          reason: `N/A: requires is-kit>=${min}`
        };
        continue;
      }
      // Also skip constraint for packs that lack the export
      const entry = join(consumer, file);
      copyFileSync(join(FIXTURES, file), entry);

      try {
        const esbUnmin = await bundleEsbuild(esbuild, entry, false);
        const esbMin = await bundleEsbuild(esbuild, entry, true);
        const rollUnmin = await bundleRolldown(rolldown, entry, false);
        const rollMin = await bundleRolldown(rolldown, entry, true);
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
      } catch (error) {
        workloads[name] = {
          skipped: true,
          reason: `N/A: ${error instanceof Error ? error.message : String(error)}`
        };
      }
    }

    results.packages.push({
      id: pkg.id,
      note: pkg.note,
      installedVersion,
      workloads
    });
    rmSync(consumer, { recursive: true, force: true });
  }
} finally {
  rmSync(packRoot, { recursive: true, force: true });
}

if (wantJson) {
  console.log(JSON.stringify(results, null, 2));
} else {
  console.log(JSON.stringify(results.meta, null, 2));
  for (const bundler of ['esbuild', 'rolldown']) {
    console.log(`\n## ${bundler} (unmin / min / gzip-min)`);
    const header =
      'workload'.padEnd(20) +
      results.packages.map((p) => p.id.padStart(22)).join('');
    console.log(header);
    for (const file of fixtures) {
      const name = basename(file, '.mjs');
      const cells = results.packages.map((p) => {
        const w = p.workloads[name];
        if (!w || w.skipped) return 'N/A'.padStart(22);
        const s = w[bundler];
        return `${s.unminified}/${s.minified}/${s.gzipMin}`.padStart(22);
      });
      console.log(name.padEnd(20) + cells.join(''));
    }
  }
}
