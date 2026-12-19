#!/usr/bin/env node
/**
 * Compare published is-kit consumer bundles across versions (#605).
 *
 * Reuses the pinned esbuild and Rollup + Terser toolchain already used by
 * `measure-bundle-size.mjs`. Historical 1.17.0 fixtures stay in `./fixtures/`;
 * this harness reads the identical version-comparison fixtures in
 * `./fixtures/versions/`.
 *
 * Examples:
 *   node bench/bundle-size/measure-versions.mjs
 *   node bench/bundle-size/measure-versions.mjs --repeat 2 --json --write
 *   node bench/bundle-size/measure-versions.mjs --tarball ./is-kit-1.18.0.tgz --tarball ./is-kit-1.18.1.tgz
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
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(ROOT, 'fixtures/versions');
const DEFAULT_RESULTS_PATH = join(ROOT, 'results.json');
const TARGET = 'es2020';
const GZIP_LEVEL = 9;
const DEFAULT_PACKAGES = ['1.18.0', '1.18.1'];

const ESBUILD_OPTIONS = {
  bundle: true,
  format: 'esm',
  target: TARGET,
  platform: 'browser',
  write: false,
  logLevel: 'silent',
  treeShaking: true,
  minify: true
};

const ROLLUP_OUTPUT_OPTIONS = {
  format: 'esm'
};

const TERSER_OPTIONS = {
  ecma: 2020,
  module: true
};

const args = process.argv.slice(2);
const wantJson = args.includes('--json');
const wantWrite = args.includes('--write');
const writePathArg = (() => {
  const explicit = readFlagValue('--write-to');
  if (explicit) return explicit;
  const idx = args.indexOf('--write');
  if (idx >= 0 && args[idx + 1] && !args[idx + 1].startsWith('-')) {
    return args[idx + 1];
  }
  return null;
})();
const dumpDirArg = readFlagValue('--dump-dir');
const repeatCount = Number(readFlagValue('--repeat') ?? '1');
const packageArgs = collectFlagValues('--package');
const tarballArgs = collectFlagValues('--tarball');

if (!Number.isInteger(repeatCount) || repeatCount < 1) {
  throw new Error('--repeat must be an integer >= 1');
}

function readFlagValue(flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : null;
}

function collectFlagValues(flag) {
  const values = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === flag && args[i + 1]) {
      values.push(args[i + 1]);
      i += 1;
    }
  }
  return values;
}

const run = (command, argsList, cwd, env = process.env) =>
  execFileSync(command, argsList, {
    cwd,
    env,
    stdio: 'pipe',
    encoding: 'utf8'
  });

const sha256File = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

function readInstalledPackageVersion(name) {
  const direct = join(ROOT, 'node_modules', name, 'package.json');
  if (existsSync(direct)) return readJson(direct).version;

  const pnpmDir = join(ROOT, 'node_modules/.pnpm');
  if (existsSync(pnpmDir)) {
    const match = readdirSync(pnpmDir).find((entry) =>
      entry.startsWith(`${name}@`)
    );
    if (match) {
      return readJson(
        join(pnpmDir, match, 'node_modules', name, 'package.json')
      ).version;
    }
  }
  throw new Error(`Unable to resolve installed version for ${name}`);
}

const sizeOf = (code) => ({
  bytes: Buffer.byteLength(code),
  gzip: gzipSync(code, { level: GZIP_LEVEL }).length
});

const percentDelta = (before, after) =>
  before === 0 ? null : Number((((after - before) / before) * 100).toFixed(1));

async function loadTooling() {
  const esbuildEntry = join(ROOT, 'node_modules/esbuild/lib/main.js');
  const rollupEntry = join(ROOT, 'node_modules/rollup/dist/es/rollup.js');
  if (!existsSync(esbuildEntry) || !existsSync(rollupEntry)) {
    throw new Error(
      'Missing bundlers. Run: pnpm --dir bench/bundle-size install --frozen-lockfile'
    );
  }

  const esbuild = await import(pathToFileURL(esbuildEntry).href);
  const { rollup } = await import(pathToFileURL(rollupEntry).href);
  const nodeResolve = (
    await import(
      pathToFileURL(
        join(ROOT, 'node_modules/@rollup/plugin-node-resolve/dist/es/index.js')
      ).href
    )
  ).default;
  const terser = (
    await import(
      pathToFileURL(
        join(ROOT, 'node_modules/@rollup/plugin-terser/dist/es/index.js')
      ).href
    )
  ).default;

  return {
    esbuild,
    rollup,
    nodeResolve,
    terser,
    versions: {
      esbuild: esbuild.version,
      rollup: readInstalledPackageVersion('rollup'),
      pluginNodeResolve: readInstalledPackageVersion(
        '@rollup/plugin-node-resolve'
      ),
      pluginTerser: readInstalledPackageVersion('@rollup/plugin-terser'),
      terser: readInstalledPackageVersion('terser')
    }
  };
}

function packPublished(version, destDir) {
  try {
    const out = run(
      'npm',
      ['pack', `is-kit@${version}`, '--pack-destination', destDir],
      destDir
    );
    const name = out.trim().split('\n').filter(Boolean).at(-1);
    return join(destDir, name);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `npm pack is-kit@${version} failed. If a local age gate blocks the tarball, download the published artifact and pass --tarball. ${message}`,
      { cause: error }
    );
  }
}

function resolvePackage(spec, destDir) {
  if (/^\d+\.\d+\.\d+$/.test(spec)) {
    return {
      id: `v${spec}`,
      tarball: packPublished(spec, destDir),
      note: `published is-kit@${spec}`
    };
  }
  throw new Error(
    `Unknown --package ${spec}; expected a published x.y.z version`
  );
}

function resolveTarball(tarballPath) {
  const abs = resolve(tarballPath);
  if (!existsSync(abs)) throw new Error(`Missing tarball ${abs}`);
  return {
    id: basename(abs).replace(/\.tgz$/, ''),
    tarball: abs,
    note: `published or local tarball ${abs}`
  };
}

async function bundleEsbuild(tooling, entry, minify) {
  const result = await tooling.esbuild.build({
    entryPoints: [entry],
    ...ESBUILD_OPTIONS,
    minify
  });
  return result.outputFiles[0].text;
}

async function bundleRollup(tooling, entry, minify) {
  const plugins = [tooling.nodeResolve()];
  if (minify) plugins.push(tooling.terser(TERSER_OPTIONS));
  const bundle = await tooling.rollup({
    input: entry,
    plugins,
    onwarn(warning, defaultHandler) {
      if (warning.code === 'UNRESOLVED_IMPORT') {
        throw new Error(warning.message);
      }
      defaultHandler(warning);
    }
  });
  try {
    const { output } = await bundle.generate(ROLLUP_OUTPUT_OPTIONS);
    return output[0].code;
  } finally {
    await bundle.close();
  }
}

function installTarball(tarball, consumer) {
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
      tarball
    ],
    consumer
  );
}

function maybeDump(dumpRoot, pkgId, fixture, files) {
  if (!dumpRoot) return;
  const dir = join(dumpRoot, pkgId, fixture);
  mkdirSync(dir, { recursive: true });
  for (const [name, code] of Object.entries(files)) {
    writeFileSync(join(dir, name), code);
  }
}

async function measurePackage(tooling, pkg, fixtures, dumpRoot) {
  const consumer = mkdtempSync(join(tmpdir(), `is-kit-bundle-${pkg.id}-`));
  try {
    installTarball(pkg.tarball, consumer);
    const installedRoot = join(consumer, 'node_modules/is-kit');
    const installedPkg = JSON.parse(
      readFileSync(join(installedRoot, 'package.json'), 'utf8')
    );
    const workloads = {};

    for (const file of fixtures) {
      const name = basename(file, '.mjs');
      const entry = join(consumer, file);
      copyFileSync(join(FIXTURES, file), entry);

      let esbUnmin;
      let esbMin;
      let rollUnmin;
      let rollMin;
      try {
        esbUnmin = await bundleEsbuild(tooling, entry, false);
        esbMin = await bundleEsbuild(tooling, entry, true);
        rollUnmin = await bundleRollup(tooling, entry, false);
        rollMin = await bundleRollup(tooling, entry, true);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`Bundler failure for ${pkg.id} / ${name}: ${message}`, {
          cause: error
        });
      }

      maybeDump(dumpRoot, pkg.id, name, {
        'entry.mjs': readFileSync(entry, 'utf8'),
        'esbuild.unmin.js': esbUnmin,
        'esbuild.min.js': esbMin,
        'rollup.unmin.js': rollUnmin,
        'rollup.min.js': rollMin
      });

      workloads[name] = {
        sourceFile: `bench/bundle-size/fixtures/versions/${file}`,
        entrySource: readFileSync(join(FIXTURES, file), 'utf8'),
        esbuild: {
          unminified: sizeOf(esbUnmin).bytes,
          minified: sizeOf(esbMin).bytes,
          gzipMin: sizeOf(esbMin).gzip
        },
        rollup: {
          unminified: sizeOf(rollUnmin).bytes,
          minified: sizeOf(rollMin).bytes,
          gzipMin: sizeOf(rollMin).gzip
        }
      };
    }

    return {
      id: pkg.id,
      note: pkg.note,
      installedVersion: installedPkg.version,
      tarball: basename(pkg.tarball),
      tarballSha256: sha256File(pkg.tarball),
      packageExports: installedPkg.exports,
      dependencies: installedPkg.dependencies ?? {},
      sideEffects: installedPkg.sideEffects,
      workloads
    };
  } finally {
    rmSync(consumer, { recursive: true, force: true });
  }
}

function comparePackages(packages) {
  if (packages.length < 2) return [];
  const baseline = packages[0];
  const candidate = packages[packages.length - 1];
  const rows = [];
  for (const name of Object.keys(baseline.workloads)) {
    for (const bundler of ['esbuild', 'rollup']) {
      const before = baseline.workloads[name][bundler];
      const after = candidate.workloads[name][bundler];
      rows.push({
        fixture: name,
        bundler,
        baseline: baseline.installedVersion,
        candidate: candidate.installedVersion,
        minBefore: before.minified,
        minAfter: after.minified,
        minDelta: after.minified - before.minified,
        minPercent: percentDelta(before.minified, after.minified),
        gzipBefore: before.gzipMin,
        gzipAfter: after.gzipMin,
        gzipDelta: after.gzipMin - before.gzipMin,
        gzipPercent: percentDelta(before.gzipMin, after.gzipMin),
        unminBefore: before.unminified,
        unminAfter: after.unminified
      });
    }
  }
  return rows;
}

function fingerprint(packages) {
  return JSON.stringify(
    packages.map((pkg) => ({
      id: pkg.id,
      sha: pkg.tarballSha256,
      workloads: Object.fromEntries(
        Object.entries(pkg.workloads).map(([name, workload]) => [
          name,
          {
            esbuild: {
              minified: workload.esbuild.minified,
              gzipMin: workload.esbuild.gzipMin
            },
            rollup: {
              minified: workload.rollup.minified,
              gzipMin: workload.rollup.gzipMin
            }
          }
        ])
      )
    }))
  );
}

function printTable(results) {
  console.log(JSON.stringify(results.meta, null, 2));
  for (const bundler of ['esbuild', 'rollup']) {
    const label = bundler === 'rollup' ? 'rollup+terser' : bundler;
    console.log(`\n## ${label} (unmin / min / gzip-min)`);
    const header =
      'workload'.padEnd(22) +
      results.packages.map((pkg) => pkg.id.padStart(28)).join('');
    console.log(header);
    for (const name of Object.keys(results.packages[0].workloads)) {
      const cells = results.packages.map((pkg) => {
        const size = pkg.workloads[name][bundler];
        return `${size.unminified}/${size.minified}/${size.gzipMin}`.padStart(
          28
        );
      });
      console.log(name.padEnd(22) + cells.join(''));
    }
  }

  if (results.comparison.length > 0) {
    console.log('\n## comparison (min bytes, gzip-min bytes)');
    for (const row of results.comparison) {
      console.log(
        `${row.bundler.padEnd(8)} ${row.fixture.padEnd(22)} ` +
          `${row.minBefore} -> ${row.minAfter} (${row.minDelta}, ${row.minPercent}%)  ` +
          `gzip ${row.gzipBefore} -> ${row.gzipAfter} (${row.gzipDelta}, ${row.gzipPercent}%)`
      );
    }
  }
}

const tooling = await loadTooling();
const fixtures = readdirSync(FIXTURES)
  .filter((file) => file.endsWith('.mjs'))
  .sort();
if (fixtures.length === 0) {
  throw new Error(`No fixtures found in ${FIXTURES}`);
}

const selectedPackages =
  packageArgs.length === 0 && tarballArgs.length === 0
    ? DEFAULT_PACKAGES
    : packageArgs;

const packRoot = mkdtempSync(join(tmpdir(), 'is-kit-bundle-packs-'));
const resolved = [
  ...selectedPackages.map((spec) => {
    const dest = mkdtempSync(join(packRoot, 'pkg-'));
    return resolvePackage(spec, dest);
  }),
  ...tarballArgs.map((path) => resolveTarball(path))
];

if (resolved.length === 0) {
  throw new Error('Provide at least one --package or --tarball');
}

const dumpRoot = dumpDirArg ? resolve(dumpDirArg) : null;
const fingerprints = [];
let packages = [];

try {
  for (let runIndex = 0; runIndex < repeatCount; runIndex += 1) {
    packages = [];
    for (const pkg of resolved) {
      packages.push(await measurePackage(tooling, pkg, fixtures, dumpRoot));
    }
    fingerprints.push(fingerprint(packages));
  }
} finally {
  rmSync(packRoot, { recursive: true, force: true });
}

if (new Set(fingerprints).size !== 1) {
  throw new Error('Repeated runs produced inconsistent bundle sizes');
}

const results = {
  meta: {
    measuredAt: new Date().toISOString(),
    node: process.version,
    fixturesDir: 'bench/bundle-size/fixtures/versions',
    gzipLevel: GZIP_LEVEL,
    repeatCount,
    repeatsConsistent: true,
    bundlers: {
      esbuild: {
        version: tooling.versions.esbuild,
        effectiveOptions: ESBUILD_OPTIONS
      },
      rollup: {
        version: tooling.versions.rollup,
        pluginNodeResolve: tooling.versions.pluginNodeResolve,
        pluginTerser: tooling.versions.pluginTerser,
        terser: tooling.versions.terser,
        effectiveOptions: {
          plugins: ['@rollup/plugin-node-resolve', '@rollup/plugin-terser'],
          terser: TERSER_OPTIONS,
          output: ROLLUP_OUTPUT_OPTIONS
        }
      }
    },
    reproduction: [
      'pnpm --dir bench/bundle-size install --frozen-lockfile',
      'node bench/bundle-size/measure-versions.mjs --package 1.18.0 --package 1.18.1 --repeat 2'
    ]
  },
  packages,
  comparison: comparePackages(packages)
};

const outPath = writePathArg
  ? resolve(writePathArg)
  : wantWrite
    ? DEFAULT_RESULTS_PATH
    : null;
if (outPath) {
  writeFileSync(outPath, `${JSON.stringify(results, null, 2)}\n`);
  console.error(`wrote ${outPath}`);
}

if (wantJson || outPath) {
  console.log(JSON.stringify(results, null, 2));
} else {
  printTable(results);
}
