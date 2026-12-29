/**
 * Build reproduction metadata and write harness output.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ESBUILD_OPTIONS,
  ROLLUP_OUTPUT_OPTIONS,
  TERSER_OPTIONS
} from './bundlers.mjs';
import { GZIP_LEVEL } from './measure.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_RESULTS_PATH = join(ROOT, 'results.json');

function shellQuote(value) {
  if (/^[\w./:@%+=,-]+$/.test(value)) return value;
  return `'${String(value).replaceAll("'", `'\\''`)}'`;
}

/**
 * Rebuild the harness command from the effective CLI selection.
 * @param {object} cli Parsed CLI options.
 * @returns Shell command that repeats the same package inputs and repeat count.
 */
export function buildReproductionCommand(cli) {
  const parts = ['node', 'bench/bundle-size/measure-versions.mjs'];
  for (const input of cli.inputs) {
    if (input.kind === 'package') {
      parts.push('--package', input.version);
    } else {
      parts.push('--tarball', input.path);
    }
  }
  parts.push('--repeat', String(cli.repeat));
  if (cli.json) parts.push('--json');
  if (cli.write) parts.push('--write');
  if (cli.writeTo) parts.push('--write-to', cli.writeTo);
  if (cli.dumpDir) parts.push('--dump-dir', cli.dumpDir);
  return parts.map(shellQuote).join(' ');
}

export function buildResults({ cli, tooling, packages, comparison }) {
  return {
    meta: {
      measuredAt: new Date().toISOString(),
      node: process.version,
      fixturesDir: 'bench/bundle-size/fixtures/versions',
      gzipLevel: GZIP_LEVEL,
      repeatCount: cli.repeat,
      repeatsConsistent: true,
      selectedInputs: cli.inputs,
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
        buildReproductionCommand(cli)
      ]
    },
    packages,
    comparison
  };
}

export function printTable(results) {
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
          `${row.baselineArtifact} -> ${row.candidateArtifact}  ` +
          `${row.minBefore} -> ${row.minAfter} (${row.minDelta}, ${row.minPercent}%)  ` +
          `gzip ${row.gzipBefore} -> ${row.gzipAfter} (${row.gzipDelta}, ${row.gzipPercent}%)`
      );
    }
  }
}

export function emitResults(results, cli) {
  const outPath = cli.writeTo
    ? resolve(cli.writeTo)
    : cli.write
      ? DEFAULT_RESULTS_PATH
      : null;
  if (outPath) {
    writeFileSync(outPath, `${JSON.stringify(results, null, 2)}\n`);
    console.error(`wrote ${outPath}`);
  }

  if (cli.json || outPath) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    printTable(results);
  }
}
