#!/usr/bin/env node
/**
 * Tree-shaking regression checks against the packed is-kit package (#569).
 *
 * Uses pinned esbuild and Rolldown from tests/tree-shaking/. Asserts that
 * unused guard initializers are dropped, required code remains, bundled
 * programs execute correctly, factory construction exceptions stay observable,
 * and `@__PURE__` annotations survive package compilation.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const toolingRoot = join(repositoryRoot, 'tests/tree-shaking');
const temporaryRoot = mkdtempSync(join(tmpdir(), 'is-kit-treeshake-'));
const packageDirectory = join(temporaryRoot, 'package');
const consumerDirectory = join(temporaryRoot, 'consumer');
const npmCacheDirectory = join(temporaryRoot, 'npm-cache');
const TARGET = 'es2020';
const GZIP_LEVEL = 9;

const npmEnvironment = {
  ...process.env,
  npm_config_cache: npmCacheDirectory,
  npm_config_update_notifier: 'false'
};

const run = (command, args, cwd) =>
  execFileSync(command, args, {
    cwd,
    env: npmEnvironment,
    stdio: 'pipe',
    encoding: 'utf8'
  });

const UNUSED_IS_STRING_MARKERS = [
  'defineIntrinsicBrandGuard',
  'isWeakMap',
  'isWeakSet',
  'isBlob',
  'isFile',
  'isURL',
  'isPrimitive',
  'isPositive',
  'isNegative',
  'isInfiniteNumber',
  'isSafeInteger',
  'isTypedArray',
  'isArrayBuffer',
  'isDataView',
  'isRegExp',
  'Map.prototype',
  'Set.prototype',
  'WeakMap.prototype',
  'BUILTIN_BRAND_SENTINEL',
  'OBJECT_CONSTRUCTOR_SOURCE'
];

const SIZE_BUDGETS = {
  'is-string': { minified: 200, gzip: 180 },
  'is-number': { minified: 350, gzip: 250 }
};

const assertNoMarkers = (code, markers, label) => {
  for (const marker of markers) {
    assert.equal(
      code.includes(marker),
      false,
      `${label} unexpectedly retained ${marker}`
    );
  }
};

const sizeOf = (code) => ({
  minified: Buffer.byteLength(code),
  gzip: gzipSync(code, { level: GZIP_LEVEL }).length
});

const importBundled = async (code, exportName = 'run') => {
  const file = join(
    consumerDirectory,
    `bundle-${exportName}-${Math.random().toString(16).slice(2)}.mjs`
  );
  writeFileSync(file, code);
  return import(`${pathToFileURL(file).href}?t=${Date.now()}`);
};

const ensureTooling = async () => {
  const esbuildEntry = join(toolingRoot, 'node_modules/esbuild/lib/main.js');
  const rolldownEntry = join(
    toolingRoot,
    'node_modules/rolldown/dist/index.mjs'
  );
  if (!existsSync(esbuildEntry) || !existsSync(rolldownEntry)) {
    throw new Error(
      'Tree-shaking tooling is missing. Run: pnpm --dir tests/tree-shaking install --ignore-workspace --frozen-lockfile'
    );
  }
  const esbuild = await import(pathToFileURL(esbuildEntry).href);
  const rolldown = await import(pathToFileURL(rolldownEntry).href);
  return { esbuild, rolldown };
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
  const bundle = await rolldown.rolldown({
    input: entry,
    treeshake: true
  });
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

try {
  const { esbuild, rolldown } = await ensureTooling();
  mkdirSync(packageDirectory, { recursive: true });
  mkdirSync(consumerDirectory, { recursive: true });

  run('npm', ['pack', '--pack-destination', packageDirectory], repositoryRoot);
  const [filename] = readdirSync(packageDirectory).filter((name) =>
    name.endsWith('.tgz')
  );
  if (!filename) throw new Error('npm pack did not create a tarball');
  const tarballPath = join(packageDirectory, filename);

  writeFileSync(
    join(consumerDirectory, 'package.json'),
    `${JSON.stringify({ private: true, type: 'module' }, null, 2)}\n`
  );
  run(
    'npm',
    [
      'install',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      '--package-lock=false',
      tarballPath
    ],
    consumerDirectory
  );

  const installed = join(consumerDirectory, 'node_modules/is-kit');
  const distMjs = readFileSync(join(installed, 'dist/index.mjs'), 'utf8');
  const packageJson = JSON.parse(
    readFileSync(join(installed, 'package.json'), 'utf8')
  );

  assert.equal(packageJson.sideEffects, false);
  assert.deepEqual(packageJson.dependencies ?? {}, {});
  assert.match(
    distMjs,
    /\/\* @__PURE__ \*\//,
    'packed ESM must preserve @__PURE__ annotations'
  );
  assert.equal(
    /\/\* @__PURE__ \*\/\s*(?:async\s+)?function struct\b/.test(distMjs),
    false,
    'struct must not be marked @__PURE__ (construction can throw)'
  );

  const bundlers = [
    {
      name: 'esbuild',
      version: esbuild.version,
      bundle: (entry, minify) => bundleEsbuild(esbuild, entry, minify)
    },
    {
      name: 'rolldown',
      version: rolldown.VERSION ?? 'unknown',
      bundle: (entry, minify) => bundleRolldown(rolldown, entry, minify)
    }
  ];

  console.log(
    `tree-shaking regressions | esbuild ${bundlers[0].version} | rolldown ${bundlers[1].version} | target ${TARGET}`
  );

  // --- is-string: unused initializers dropped, guard still works ---
  {
    const entry = join(consumerDirectory, 'is-string.mjs');
    writeFileSync(
      entry,
      `import { isString } from 'is-kit';
export const run = (input) => isString(input);
`
    );
    for (const bundler of bundlers) {
      const minified = await bundler.bundle(entry, true);
      assertNoMarkers(
        minified,
        UNUSED_IS_STRING_MARKERS,
        `${bundler.name} is-string`
      );
      assert.match(minified, /typeof/);
      assert.match(minified, /string/);
      const sizes = sizeOf(minified);
      assert.ok(
        sizes.minified <= SIZE_BUDGETS['is-string'].minified,
        `${bundler.name} is-string minified ${sizes.minified}B exceeds budget`
      );
      assert.ok(
        sizes.gzip <= SIZE_BUDGETS['is-string'].gzip,
        `${bundler.name} is-string gzip ${sizes.gzip}B exceeds budget`
      );
      const mod = await importBundled(minified);
      assert.equal(mod.run('hello'), true);
      assert.equal(mod.run(1), false);
      console.log(
        `ok ${bundler.name.padEnd(8)} is-string        min=${sizes.minified} gzip=${sizes.gzip}`
      );
    }
  }

  // --- is-number: composed guard works; object brand helpers stay out ---
  {
    const entry = join(consumerDirectory, 'is-number.mjs');
    writeFileSync(
      entry,
      `import { isNumber } from 'is-kit';
export const run = (input) => isNumber(input);
`
    );
    for (const bundler of bundlers) {
      const minified = await bundler.bundle(entry, true);
      assertNoMarkers(
        minified,
        ['defineIntrinsicBrandGuard', 'isWeakMap', 'Map.prototype'],
        `${bundler.name} is-number`
      );
      const sizes = sizeOf(minified);
      assert.ok(
        sizes.minified <= SIZE_BUDGETS['is-number'].minified,
        `${bundler.name} is-number minified ${sizes.minified}B exceeds budget`
      );
      const mod = await importBundled(minified);
      assert.equal(mod.run(1), true);
      assert.equal(mod.run(Number.NaN), false);
      assert.equal(mod.run(Infinity), false);
      console.log(
        `ok ${bundler.name.padEnd(8)} is-number        min=${sizes.minified} gzip=${sizes.gzip}`
      );
    }
  }

  // --- struct: validates objects; unused brand guards stay out ---
  {
    const entry = join(consumerDirectory, 'struct.mjs');
    writeFileSync(
      entry,
      `import { struct, isString, isNumber } from 'is-kit';
const guard = struct({ name: isString, age: isNumber });
export const run = (input) => guard(input);
`
    );
    for (const bundler of bundlers) {
      const minified = await bundler.bundle(entry, true);
      assert.equal(
        minified.includes('isWeakMap'),
        false,
        `${bundler.name} struct retained isWeakMap`
      );
      const mod = await importBundled(minified);
      assert.equal(mod.run({ name: 'a', age: 1 }), true);
      assert.equal(mod.run({ name: 'a', age: 'x' }), false);
      console.log(`ok ${bundler.name.padEnd(8)} struct`);
    }
  }

  // --- struct construction exceptions remain observable when unused ---
  {
    const entry = join(consumerDirectory, 'struct-throws.mjs');
    writeFileSync(
      entry,
      `import { struct } from 'is-kit';
struct({ [Symbol('x')]: (value) => typeof value === 'string' });
export const ran = true;
`
    );
    for (const bundler of bundlers) {
      const minified = await bundler.bundle(entry, true);
      await assert.rejects(
        async () => importBundled(minified, 'struct-throws'),
        (error) => {
          assert.match(String(error?.message ?? error), /symbol/i);
          return true;
        }
      );
      console.log(`ok ${bundler.name.padEnd(8)} struct-throws`);
    }
  }

  // --- user argument side effects are not dropped for unmarked define() ---
  {
    const entry = join(consumerDirectory, 'side-effect-arg.mjs');
    writeFileSync(
      entry,
      `import { define } from 'is-kit';
let calls = 0;
const probe = () => {
  calls += 1;
  return (value) => typeof value === 'string';
};
define(probe());
export const getCalls = () => calls;
`
    );
    for (const bundler of bundlers) {
      const minified = await bundler.bundle(entry, true);
      const mod = await importBundled(minified, 'side-effect');
      assert.equal(
        mod.getCalls(),
        1,
        `${bundler.name} must evaluate define(probe()) argument side effects`
      );
      console.log(`ok ${bundler.name.padEnd(8)} side-effect-arg`);
    }
  }

  // --- brand check / spoofing resistance for a used intrinsic guard ---
  {
    const entry = join(consumerDirectory, 'is-map.mjs');
    writeFileSync(
      entry,
      `import { isMap } from 'is-kit';
export const run = (input) => isMap(input);
`
    );
    for (const bundler of bundlers) {
      const minified = await bundler.bundle(entry, true);
      const mod = await importBundled(minified, 'is-map');
      assert.equal(mod.run(new Map()), true);
      assert.equal(mod.run({}), false);
      assert.equal(
        mod.run({
          [Symbol.toStringTag]: 'Map',
          has() {
            return false;
          }
        }),
        false,
        `${bundler.name} isMap must reject spoofed Map tag`
      );
      console.log(`ok ${bundler.name.padEnd(8)} is-map brand-check`);
    }
  }

  console.log('tree-shaking regressions passed');
} catch (error) {
  console.error(
    error instanceof Error ? (error.stack ?? error.message) : error
  );
  process.exitCode = 1;
} finally {
  rmSync(temporaryRoot, { recursive: true, force: true });
}
