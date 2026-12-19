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
 *   node bench/bundle-size/measure-versions.mjs --help
 */
import { resolve } from 'node:path';
import { HELP, parseCli } from './versions/cli.mjs';
import { loadTooling } from './versions/bundlers.mjs';
import {
  comparePackages,
  listFixtures,
  measurePackages,
  runRepeats
} from './versions/measure.mjs';
import { resolveInputs, withTempDir } from './versions/packages.mjs';
import { buildResults, emitResults } from './versions/report.mjs';

async function main() {
  const cli = parseCli(process.argv.slice(2));
  if (cli.help) {
    console.log(HELP);
    return;
  }

  const tooling = await loadTooling();
  const fixtures = listFixtures();
  const dumpRoot = cli.dumpDir ? resolve(cli.dumpDir) : null;

  const packages = await withTempDir(
    'is-kit-bundle-packs-',
    async (packRoot) => {
      const resolved = resolveInputs(cli.inputs, packRoot);
      return runRepeats(cli.repeat, () =>
        measurePackages(tooling, resolved, fixtures, dumpRoot)
      );
    }
  );

  emitResults(
    buildResults({
      cli,
      tooling,
      packages,
      comparison: comparePackages(packages)
    }),
    cli
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
