import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, win32 } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseCli } from '../bench/bundle-size/versions/cli.mjs';
import {
  comparePackages,
  percentDelta,
  runRepeats
} from '../bench/bundle-size/versions/measure.mjs';
import {
  installTarball,
  packLocalDirectory,
  resolveInputs,
  resolveNpmCliPath,
  validateInstalledPackage,
  withTempDir
} from '../bench/bundle-size/versions/packages.mjs';
import { measurePackage } from '../bench/bundle-size/versions/measure.mjs';
import { loadTooling } from '../bench/bundle-size/versions/bundlers.mjs';
import { buildReproductionCommand } from '../bench/bundle-size/versions/report.mjs';

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const harness = join(repositoryRoot, 'bench/bundle-size/measure-versions.mjs');

function leftoverTempDirs(prefix, before) {
  return readdirSync(tmpdir()).filter(
    (name) => name.startsWith(prefix) && !before.has(name)
  );
}

function snapshotTempDirs(prefix) {
  return new Set(
    readdirSync(tmpdir()).filter((name) => name.startsWith(prefix))
  );
}

function runHarness(args) {
  try {
    execFileSync(process.execPath, [harness, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
    return { status: 0, stderr: '' };
  } catch (error) {
    return {
      status: error.status ?? 1,
      stderr: String(error.stderr ?? error.message)
    };
  }
}

describe('measure-versions CLI', () => {
  it('defaults to published 1.18.0 then 1.18.1', () => {
    assert.deepEqual(parseCli([]), {
      help: false,
      inputs: [
        { kind: 'package', version: '1.18.0' },
        { kind: 'package', version: '1.18.1' }
      ],
      repeat: 1,
      json: false,
      write: false,
      writeTo: null,
      dumpDir: null
    });
  });

  it('keeps mixed --package and --tarball order', () => {
    const parsed = parseCli([
      '--package',
      '1.18.0',
      '--tarball',
      './local.tgz',
      '--package',
      '1.18.1',
      '--repeat',
      '2',
      '--json',
      '--write-to',
      '/tmp/out.json',
      '--dump-dir',
      '/tmp/bundles'
    ]);
    assert.deepEqual(parsed.inputs, [
      { kind: 'package', version: '1.18.0' },
      { kind: 'tarball', path: './local.tgz' },
      { kind: 'package', version: '1.18.1' }
    ]);
    assert.equal(parsed.repeat, 2);
    assert.equal(parsed.json, true);
    assert.equal(parsed.writeTo, '/tmp/out.json');
    assert.equal(parsed.dumpDir, '/tmp/bundles');
  });

  it('returns help without requiring other options', () => {
    assert.deepEqual(parseCli(['--help']), { help: true });
    assert.deepEqual(parseCli(['-h', '--unknown']), { help: true });
  });

  it('rejects unknown options and missing values', () => {
    assert.throws(() => parseCli(['--nope']), /Unknown option: --nope/);
    assert.throws(() => parseCli(['--package']), /Missing value for --package/);
    assert.throws(
      () => parseCli(['--package', '--repeat', '2']),
      /Missing value for --package; found option --repeat/
    );
    assert.throws(
      () => parseCli(['--write-to']),
      /Missing value for --write-to/
    );
  });

  it('rejects invalid versions, repeats, positionals, and output conflicts', () => {
    assert.throws(
      () => parseCli(['--package', '1.18']),
      /expected a published x.y.z version/
    );
    assert.throws(() => parseCli(['--repeat', '0']), /integer >= 1/);
    assert.throws(() => parseCli(['--repeat', '1.5']), /integer >= 1/);
    assert.throws(() => parseCli(['--repeat', 'two']), /integer >= 1/);
    assert.throws(
      () => parseCli(['results.json']),
      /Unexpected argument: results.json/
    );
    assert.throws(
      () => parseCli(['--write', 'out.json']),
      /Unexpected argument: out.json/
    );
    assert.throws(
      () => parseCli(['--write', '--write-to', 'out.json']),
      /cannot be used together/
    );
  });
});

describe('package selection and comparison', () => {
  it('resolves standard Windows npm.cmd and npm.exe layouts', () => {
    for (const commandName of ['npm.cmd', 'npm.exe']) {
      const commandPath = win32.join('C:\\Program Files\\nodejs', commandName);
      const cliPath = win32.join(
        'C:\\Program Files\\nodejs',
        'node_modules/npm/bin/npm-cli.js'
      );
      const existing = new Set([commandPath, cliPath]);
      assert.equal(
        resolveNpmCliPath({
          pathEntries: ['C:\\Program Files\\nodejs'],
          platform: 'win32',
          fileExists: (path) => existing.has(path),
          realpath() {
            throw new Error('npm shim has no real path');
          }
        }),
        cliPath
      );
    }
  });

  it('resolves a POSIX npm symlink to npm-cli.js', () => {
    const commandPath = '/usr/bin/npm';
    const cliPath = '/usr/lib/node_modules/npm/bin/npm-cli.js';
    assert.equal(
      resolveNpmCliPath({
        pathEntries: ['/usr/bin'],
        platform: 'linux',
        fileExists: (path) => path === commandPath || path === cliPath,
        realpath: () => cliPath
      }),
      cliPath
    );
  });

  it('explains unsupported npm layouts', () => {
    assert.throws(
      () =>
        resolveNpmCliPath({
          pathEntries: ['C:\\custom\\npm'],
          platform: 'win32',
          fileExists: (path) => path.endsWith('npm.cmd'),
          realpath() {
            throw new Error('not a file');
          }
        }),
      /Could not locate npm-cli\.js.*standard npm\.cmd\/npm\.exe layout/
    );
  });

  it('compares the first and last measured packages', () => {
    const packages = [
      fakePackage('1.18.0', 100, 40),
      fakePackage('1.18.1', 80, 30),
      fakePackage('1.18.2', 50, 20)
    ];
    const rows = comparePackages(packages);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].baseline, '1.18.0');
    assert.equal(rows[0].candidate, '1.18.2');
    assert.equal(rows[0].minDelta, -50);
    assert.equal(rows[0].minPercent, -50);
  });

  it('distinguishes tarballs with matching basenames by content hash', async () => {
    const root = mkdtempSync(join(tmpdir(), 'is-kit-bundle-ids-'));
    try {
      const first = join(root, 'a', 'same.tgz');
      const second = join(root, 'b', 'same.tgz');
      mkdirSync(join(root, 'a'));
      mkdirSync(join(root, 'b'));
      writeFileSync(first, 'one');
      writeFileSync(second, 'two');
      await withTempDir('is-kit-bundle-packs-test-', async (packRoot) => {
        const packages = resolveInputs(
          [
            { kind: 'tarball', path: first },
            { kind: 'tarball', path: second }
          ],
          packRoot
        );
        assert.notEqual(packages[0].id, packages[1].id);
        assert.match(packages[0].id, /#sha256:[a-f0-9]{12}$/);
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('uses neutral wording for duplicate artifact identifiers', async () => {
    await withTempDir('is-kit-bundle-duplicate-id-', (packRoot) => {
      assert.throws(
        () =>
          resolveInputs(
            [
              { kind: 'package', version: '1.0.0' },
              { kind: 'package', version: '1.0.0' }
            ],
            packRoot,
            {
              packPublished(_version, destination) {
                const tarball = join(destination, 'same.tgz');
                writeFileSync(tarball, 'one artifact');
                return tarball;
              }
            }
          ),
        /Duplicate artifact identifier .*selected inputs cannot be distinguished/
      );
    });
  });

  it('installs, bundles, and compares same-version local tarballs in paths with spaces', async () => {
    const root = mkdtempSync(join(tmpdir(), 'is-kit bundle integration '));
    const fixturesDir = join(root, 'fixture files');
    const packDir = join(root, 'packed artifacts');
    mkdirSync(fixturesDir);
    mkdirSync(packDir);
    writeFileSync(
      join(fixturesDir, 'demo.mjs'),
      "import { isString } from 'is-kit';\nglobalThis.__sink = isString('ok');\n"
    );

    try {
      const tarballs = [];
      for (const [label, implementation] of [
        [
          'baseline',
          "export const isString = (value) => typeof value === 'string';\n"
        ],
        [
          'candidate',
          "export const isString = (value) => value !== null && typeof value === 'string';\n"
        ]
      ]) {
        const source = join(root, `${label} package`);
        mkdirSync(join(source, 'dist'), { recursive: true });
        writeFileSync(
          join(source, 'package.json'),
          JSON.stringify({
            name: 'is-kit',
            version: '1.0.0',
            type: 'module',
            exports: { '.': './dist/index.mjs' }
          })
        );
        writeFileSync(join(source, 'dist/index.mjs'), implementation);
        const packed = packLocalDirectory(source, packDir);
        const namedTarball = join(packDir, `${label}.tgz`);
        renameSync(packed, namedTarball);
        tarballs.push(namedTarball);
      }

      const resolved = await withTempDir(
        'is-kit-bundle-integration-packs-',
        (packRoot) =>
          resolveInputs(
            tarballs.map((path) => ({ kind: 'tarball', path })),
            packRoot
          )
      );
      assert.notEqual(resolved[0].id, resolved[1].id);
      assert.match(resolved[0].id, /#sha256:[a-f0-9]{12}$/);
      assert.match(resolved[1].id, /#sha256:[a-f0-9]{12}$/);

      const tooling = await loadTooling();
      const measured = [];
      for (const pkg of resolved) {
        measured.push(
          await measurePackage(tooling, pkg, ['demo.mjs'], null, {
            fixturesDir,
            installTarball: (tarball, consumer) =>
              installTarball(tarball, consumer, { offline: true })
          })
        );
      }
      const [row] = comparePackages(measured);
      assert.equal(row.baseline, '1.0.0');
      assert.equal(row.candidate, '1.0.0');
      assert.equal(row.baselineArtifact, resolved[0].id);
      assert.equal(row.candidateArtifact, resolved[1].id);
      assert.equal(row.fixture, 'demo');
      assert.equal(row.bundler, 'esbuild');

      const invalidTarball = join(root, 'broken package.tgz');
      writeFileSync(invalidTarball, 'not a tarball');
      const failurePrefix = 'is-kit-bundle-invalid-tarball-';
      const before = snapshotTempDirs(failurePrefix);
      await assert.rejects(() =>
        withTempDir(failurePrefix, (consumer) =>
          installTarball(invalidTarball, consumer, { offline: true })
        )
      );
      assert.deepEqual(leftoverTempDirs(failurePrefix, before), []);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('delta calculations', () => {
  it('computes absolute and percentage deltas', () => {
    assert.equal(percentDelta(200, 50), -75);
    assert.equal(percentDelta(80, 100), 25);
  });

  it('returns null for a zero-byte baseline', () => {
    assert.equal(percentDelta(0, 10), null);
    assert.equal(percentDelta(0, 0), null);
    const rows = comparePackages([
      fakePackage('1.0.0', 0, 0),
      fakePackage('1.0.1', 10, 4)
    ]);
    assert.equal(rows[0].minDelta, 10);
    assert.equal(rows[0].minPercent, null);
    assert.equal(rows[0].gzipDelta, 4);
    assert.equal(rows[0].gzipPercent, null);
  });
});

describe('reproduction commands', () => {
  it('records the effective package, tarball, and repeat selection', () => {
    const command = buildReproductionCommand(
      parseCli([
        '--tarball',
        './packs/is-kit-1.18.0.tgz',
        '--package',
        '1.18.1',
        '--repeat',
        '2'
      ])
    );
    assert.equal(
      command,
      'node bench/bundle-size/measure-versions.mjs --tarball ./packs/is-kit-1.18.0.tgz --package 1.18.1 --repeat 2'
    );
  });

  it('uses the default published versions when none are supplied', () => {
    assert.equal(
      buildReproductionCommand(parseCli(['--repeat', '2'])),
      'node bench/bundle-size/measure-versions.mjs --package 1.18.0 --package 1.18.1 --repeat 2'
    );
  });
});

describe('temporary-directory cleanup', () => {
  it('removes the directory when the callback throws', async () => {
    const prefix = 'is-kit-bundle-cleanup-';
    const before = snapshotTempDirs(prefix);
    await assert.rejects(
      () =>
        withTempDir(prefix, async () => {
          throw new Error('injected failure');
        }),
      /injected failure/
    );
    assert.deepEqual(leftoverTempDirs(prefix, before), []);
  });

  it('cleans pack output after an injected npm pack failure', async () => {
    const prefix = 'is-kit-bundle-packs-fail-';
    const before = snapshotTempDirs(prefix);
    await assert.rejects(
      () =>
        withTempDir(prefix, async (packRoot) => {
          resolveInputs([{ kind: 'package', version: '1.18.0' }], packRoot, {
            packPublished() {
              throw new Error('npm pack is-kit@1.18.0 failed');
            }
          });
        }),
      /npm pack is-kit@1.18.0 failed/
    );
    assert.deepEqual(leftoverTempDirs(prefix, before), []);
  });

  it('cleans the pack root when a supplied tarball is missing', async () => {
    const prefix = 'is-kit-bundle-packs-missing-';
    const before = snapshotTempDirs(prefix);
    await assert.rejects(
      () =>
        withTempDir(prefix, async (packRoot) => {
          resolveInputs(
            [{ kind: 'tarball', path: join(packRoot, 'missing.tgz') }],
            packRoot
          );
        }),
      /Missing tarball/
    );
    assert.deepEqual(leftoverTempDirs(prefix, before), []);
  });

  it('cleans the consumer after install or bundler failure', async () => {
    const fixturesDir = mkdtempSync(join(tmpdir(), 'is-kit-bundle-fixtures-'));
    writeFileSync(join(fixturesDir, 'demo.mjs'), 'export {};\n');
    const tarball = join(fixturesDir, 'pkg.tgz');
    writeFileSync(tarball, 'tarball');
    const pkg = {
      id: 'local',
      source: 'local-tarball',
      note: 'local tarball',
      requestedVersion: null,
      requestedTarball: tarball,
      tarball
    };

    try {
      const installPrefix = 'is-kit-bundle-local-';
      const beforeInstall = snapshotTempDirs(installPrefix);
      await assert.rejects(
        () =>
          measurePackage(null, pkg, ['demo.mjs'], null, {
            fixturesDir,
            installTarball() {
              throw new Error('package installation failed');
            }
          }),
        /package installation failed/
      );
      assert.deepEqual(leftoverTempDirs(installPrefix, beforeInstall), []);

      const beforeBundle = snapshotTempDirs(installPrefix);
      await assert.rejects(
        () =>
          measurePackage(null, pkg, ['demo.mjs'], null, {
            fixturesDir,
            installTarball(_tarball, consumer) {
              mkdirSync(join(consumer, 'node_modules/is-kit'), {
                recursive: true
              });
              writeFileSync(
                join(consumer, 'node_modules/is-kit/package.json'),
                JSON.stringify({ name: 'is-kit', version: '9.9.9' })
              );
            },
            bundleEsbuild() {
              throw new Error('esbuild exploded');
            },
            bundleRollup() {
              return 'unused';
            }
          }),
        /Bundler failure for local \/ demo: esbuild exploded/
      );
      assert.deepEqual(leftoverTempDirs(installPrefix, beforeBundle), []);
    } finally {
      rmSync(fixturesDir, { recursive: true, force: true });
    }
  });
});

describe('repeat consistency and installed identity', () => {
  it('detects inconsistent repeated measurements', async () => {
    let calls = 0;
    await assert.rejects(
      () =>
        runRepeats(2, async () => {
          calls += 1;
          return [fakePackage('1.18.0', calls === 1 ? 10 : 11, 4)];
        }),
      /inconsistent bundle sizes/
    );
  });

  it('cleans temporary resources after inconsistent repeats', async () => {
    const prefix = 'is-kit-bundle-packs-repeat-';
    const before = snapshotTempDirs(prefix);
    let calls = 0;
    await assert.rejects(
      () =>
        withTempDir(prefix, async () =>
          runRepeats(2, async () => {
            calls += 1;
            return [fakePackage('1.18.0', calls === 1 ? 10 : 11, 4)];
          })
        ),
      /inconsistent bundle sizes/
    );
    assert.deepEqual(leftoverTempDirs(prefix, before), []);
  });

  it('rejects an installed package that does not match the request', () => {
    assert.throws(
      () =>
        validateInstalledPackage(
          { name: 'other', version: '1.18.0' },
          {
            id: 'v1.18.0',
            source: 'published-registry',
            requestedVersion: '1.18.0'
          }
        ),
      /expected is-kit/
    );
    assert.throws(
      () =>
        validateInstalledPackage(
          { name: 'is-kit', version: '1.18.1' },
          {
            id: 'v1.18.0',
            source: 'published-registry',
            requestedVersion: '1.18.0'
          }
        ),
      /expected 1.18.0/
    );
  });
});

describe('harness process errors', () => {
  it('exits non-zero for unknown options before loading bundlers', () => {
    const result = runHarness(['--definitely-unknown']);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Unknown option: --definitely-unknown/);
  });

  it('prints help and exits successfully', () => {
    const output = execFileSync(process.execPath, [harness, '--help'], {
      encoding: 'utf8'
    });
    assert.match(output, /--package <x.y.z>/);
    assert.match(output, /first and last measured packages/);
  });
});

function fakePackage(version, minified, gzipMin) {
  return {
    id: `v${version}`,
    installedVersion: version,
    tarballSha256: version,
    workloads: {
      demo: {
        esbuild: { unminified: minified + 10, minified, gzipMin },
        rollup: { unminified: minified + 5, minified, gzipMin }
      }
    }
  };
}
