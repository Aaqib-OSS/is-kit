#!/usr/bin/env node
// Measures minified + gzip size of common is-kit import patterns, built from
// the PUBLISHED ESM entry (node_modules/is-kit/dist/index.mjs), never from src.

import { build, version as esbuildVersion } from 'esbuild';
import { rollup } from 'rollup';
import nodeResolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import { gzipSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const TARGET = 'es2020';
const GZIP_LEVEL = 9;
const fixturesDir = fileURLToPath(new URL('./fixtures/', import.meta.url));
const readPkg = (name) =>
  JSON.parse(readFileSync(new URL(`./node_modules/${name}/package.json`, import.meta.url), 'utf8'));
const kitVersion = readPkg('is-kit').version;
const rollupVersion = readPkg('rollup').version;

const size = (code) => ({
  minified: Buffer.byteLength(code),
  gzip: gzipSync(code, { level: GZIP_LEVEL }).length,
});

async function withEsbuild(file) {
  const result = await build({
    entryPoints: [join(fixturesDir, file)],
    bundle: true, minify: true, format: 'esm', target: TARGET,
    platform: 'browser', write: false, logLevel: 'silent',
  });
  return size(result.outputFiles[0].text);
}

async function withRollup(file) {
  const bundle = await rollup({
    input: join(fixturesDir, file),
    plugins: [nodeResolve(), terser({ ecma: 2020, module: true })],
    onwarn(warning, defaultHandler) {
      if (warning.code === 'UNRESOLVED_IMPORT') {
        throw new Error(warning.message);
      }
      defaultHandler(warning);
    },
  });
  const { output } = await bundle.generate({ format: 'esm' });
  return size(output[0].code);
}

const files = readdirSync(fixturesDir).filter((f) => f.endsWith('.mjs')).sort();
const results = [];
for (const f of files) {
  results.push({
    name: basename(f, '.mjs'),
    esbuild: await withEsbuild(f),
    rollup: await withRollup(f),
  });
}

const floor = results.find((r) => r.name === 'baseline-empty');
const pad = (v, n = 9) => String(v).padStart(n);

console.log(`is-kit ${kitVersion} | esbuild ${esbuildVersion} | rollup ${rollupVersion} + terser | target ${TARGET} | gzip level ${GZIP_LEVEL}`);
console.log('"+" columns = total minus the empty-fixture floor (incremental cost)\n');
for (const bundler of ['esbuild', 'rollup']) {
  console.log(`[${bundler}]`);
  console.log('fixture'.padEnd(24) + pad('min') + pad('gzip') + pad('+min') + pad('+gzip'));
  for (const r of results) {
    const s = r[bundler];
    console.log(
      r.name.padEnd(24) + pad(s.minified) + pad(s.gzip) +
      pad(s.minified - floor[bundler].minified) + pad(s.gzip - floor[bundler].gzip),
    );
  }
  console.log();
}
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ isKit: kitVersion, esbuild: esbuildVersion, rollup: rollupVersion, target: TARGET, gzipLevel: GZIP_LEVEL, results }, null, 2));
}