/**
 * Measure fixture bundles and compare the first and last selected packages.
 */
import { gzipSync } from 'node:zlib';
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundleEsbuild, bundleRollup } from './bundlers.mjs';
import {
  installTarball,
  readInstalledPackage,
  sha256File,
  validateInstalledPackage,
  withTempDir
} from './packages.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FIXTURES = join(ROOT, 'fixtures/versions');
export const GZIP_LEVEL = 9;

export const sizeOf = (code) => ({
  bytes: Buffer.byteLength(code),
  gzip: gzipSync(code, { level: GZIP_LEVEL }).length
});

/**
 * Percentage change from `before` to `after`.
 * @param {number} before Baseline size in bytes.
 * @param {number} after Candidate size in bytes.
 * @returns One-decimal percentage, or `null` when the baseline is 0 bytes.
 */
export const percentDelta = (before, after) =>
  before === 0 ? null : Number((((after - before) / before) * 100).toFixed(1));

export function listFixtures(fixturesDir = FIXTURES) {
  const fixtures = readdirSync(fixturesDir)
    .filter((file) => file.endsWith('.mjs'))
    .sort();
  if (fixtures.length === 0) {
    throw new Error(`No fixtures found in ${fixturesDir}`);
  }
  return fixtures;
}

function maybeDump(dumpRoot, pkgId, fixture, files) {
  if (!dumpRoot) return;
  const dir = join(dumpRoot, pkgId, fixture);
  mkdirSync(dir, { recursive: true });
  for (const [name, code] of Object.entries(files)) {
    writeFileSync(join(dir, name), code);
  }
}

async function bundleFixture(pkg, name, entry, deps) {
  try {
    return {
      esbUnmin: await deps.bundleEsbuild(entry, false),
      esbMin: await deps.bundleEsbuild(entry, true),
      rollUnmin: await deps.bundleRollup(entry, false),
      rollMin: await deps.bundleRollup(entry, true)
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Bundler failure for ${pkg.id} / ${name}: ${message}`, {
      cause: error
    });
  }
}

function workloadResult(fixturesDir, file, built) {
  return {
    sourceFile: `bench/bundle-size/fixtures/versions/${file}`,
    entrySource: readFileSync(join(fixturesDir, file), 'utf8'),
    esbuild: {
      unminified: sizeOf(built.esbUnmin).bytes,
      minified: sizeOf(built.esbMin).bytes,
      gzipMin: sizeOf(built.esbMin).gzip
    },
    rollup: {
      unminified: sizeOf(built.rollUnmin).bytes,
      minified: sizeOf(built.rollMin).bytes,
      gzipMin: sizeOf(built.rollMin).gzip
    }
  };
}

/**
 * Install one package into a temporary consumer and measure every fixture.
 * @param {object} tooling Loaded bundler APIs.
 * @param {object} pkg Resolved package record.
 * @param {string[]} fixtures Fixture file names.
 * @param {string | null} dumpRoot Optional bundle dump directory.
 * @param {object} [deps] Injectable install/bundle helpers for tests.
 * @returns Measurement record for the package.
 */
export async function measurePackage(
  tooling,
  pkg,
  fixtures,
  dumpRoot,
  deps = {}
) {
  const fixturesDir = deps.fixturesDir ?? FIXTURES;
  const install = deps.installTarball ?? installTarball;
  const bundleEsbuildFn =
    deps.bundleEsbuild ??
    ((entry, minify) => bundleEsbuild(tooling, entry, minify));
  const bundleRollupFn =
    deps.bundleRollup ??
    ((entry, minify) => bundleRollup(tooling, entry, minify));

  return withTempDir(`is-kit-bundle-${pkg.id}-`, async (consumer) => {
    install(pkg.tarball, consumer);
    const installedPkg = readInstalledPackage(consumer);
    validateInstalledPackage(installedPkg, pkg);
    const workloads = {};

    for (const file of fixtures) {
      const name = basename(file, '.mjs');
      const entry = join(consumer, file);
      copyFileSync(join(fixturesDir, file), entry);
      const built = await bundleFixture(pkg, name, entry, {
        bundleEsbuild: bundleEsbuildFn,
        bundleRollup: bundleRollupFn
      });

      maybeDump(dumpRoot, pkg.id, name, {
        'entry.mjs': readFileSync(entry, 'utf8'),
        'esbuild.unmin.js': built.esbUnmin,
        'esbuild.min.js': built.esbMin,
        'rollup.unmin.js': built.rollUnmin,
        'rollup.min.js': built.rollMin
      });

      workloads[name] = workloadResult(fixturesDir, file, built);
    }

    return {
      id: pkg.id,
      source: pkg.source,
      note: pkg.note,
      requestedVersion: pkg.requestedVersion,
      requestedTarball: pkg.requestedTarball,
      installedName: installedPkg.name,
      installedVersion: installedPkg.version,
      tarball: basename(pkg.tarball),
      tarballSha256: sha256File(pkg.tarball),
      digestNote:
        'SHA-256 identifies the measured tarball bytes; it does not independently authenticate the artifact.',
      packageExports: installedPkg.exports,
      dependencies: installedPkg.dependencies ?? {},
      sideEffects: installedPkg.sideEffects,
      workloads
    };
  });
}

export async function measurePackages(
  tooling,
  resolved,
  fixtures,
  dumpRoot,
  deps
) {
  const packages = [];
  for (const pkg of resolved) {
    packages.push(await measurePackage(tooling, pkg, fixtures, dumpRoot, deps));
  }
  return packages;
}

/**
 * Compare the first measured package with the last. Intermediate packages are
 * measured and reported, but they are not dropped from the run.
 * @param {object[]} packages Measured package records.
 * @returns Comparison rows for minified and gzip sizes.
 */
export function comparePackages(packages) {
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
        baselineArtifact: baseline.id,
        candidateArtifact: candidate.id,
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

export function fingerprint(packages) {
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

/**
 * Fail when repeated matrix runs disagree on minified or gzip sizes.
 * @param {string[]} fingerprints Fingerprints from each repeat.
 */
export function assertConsistentRepeats(fingerprints) {
  if (new Set(fingerprints).size !== 1) {
    throw new Error('Repeated runs produced inconsistent bundle sizes');
  }
}

/**
 * Run the measurement matrix `repeatCount` times and require stable sizes.
 * @param {number} repeatCount Number of full-matrix repeats.
 * @param {() => Promise<object[]>} measureOnce Measure every selected package once.
 * @returns Packages from the last consistent run.
 */
export async function runRepeats(repeatCount, measureOnce) {
  const fingerprints = [];
  let packages = [];
  for (let runIndex = 0; runIndex < repeatCount; runIndex += 1) {
    packages = await measureOnce();
    fingerprints.push(fingerprint(packages));
  }
  assertConsistentRepeats(fingerprints);
  return packages;
}
