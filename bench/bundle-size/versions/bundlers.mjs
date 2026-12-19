/**
 * Load the pinned bundlers and run the version-comparison bundle builds.
 */
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = 'es2020';

export const ESBUILD_OPTIONS = {
  bundle: true,
  format: 'esm',
  target: TARGET,
  platform: 'browser',
  write: false,
  logLevel: 'silent',
  treeShaking: true,
  minify: true
};

export const ROLLUP_OUTPUT_OPTIONS = {
  format: 'esm'
};

export const TERSER_OPTIONS = {
  ecma: 2020,
  module: true
};

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/**
 * Read the package version from the real path of a loaded module file.
 * @param {string} filePath Resolved module file.
 * @returns Package name and version actually loaded from disk.
 */
export function readPackageIdentityFromFile(filePath) {
  let dir = dirname(realpathSync(filePath));
  while (true) {
    const candidate = join(dir, 'package.json');
    if (existsSync(candidate)) {
      const pkg = readJson(candidate);
      if (typeof pkg.name === 'string' && typeof pkg.version === 'string') {
        return { name: pkg.name, version: pkg.version };
      }
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`Unable to resolve package identity from ${filePath}`);
}

function resolveDependencyFile(fromFile, specifier) {
  const requireFrom = createRequire(realpathSync(fromFile));
  try {
    return requireFrom.resolve(`${specifier}/package.json`);
  } catch {
    return requireFrom.resolve(specifier);
  }
}

function requireEntry(relativePath, label) {
  const entry = join(ROOT, relativePath);
  if (!existsSync(entry)) {
    throw new Error(
      `Missing ${label}. Run: pnpm --dir bench/bundle-size install --frozen-lockfile`
    );
  }
  return entry;
}

/**
 * Import the workspace bundlers and record the versions of the modules loaded.
 * @returns Bundler APIs and the versions of the tooling actually used.
 */
export async function loadTooling() {
  const esbuildEntry = requireEntry(
    'node_modules/esbuild/lib/main.js',
    'esbuild'
  );
  const rollupEntry = requireEntry(
    'node_modules/rollup/dist/es/rollup.js',
    'rollup'
  );
  const nodeResolveEntry = requireEntry(
    'node_modules/@rollup/plugin-node-resolve/dist/es/index.js',
    '@rollup/plugin-node-resolve'
  );
  const pluginTerserEntry = requireEntry(
    'node_modules/@rollup/plugin-terser/dist/es/index.js',
    '@rollup/plugin-terser'
  );

  const esbuild = await import(pathToFileURL(esbuildEntry).href);
  const { rollup } = await import(pathToFileURL(rollupEntry).href);
  const nodeResolve = (await import(pathToFileURL(nodeResolveEntry).href))
    .default;
  const terserPlugin = (await import(pathToFileURL(pluginTerserEntry).href))
    .default;
  const terserFile = resolveDependencyFile(pluginTerserEntry, 'terser');

  const identities = {
    esbuild: readPackageIdentityFromFile(esbuildEntry),
    rollup: readPackageIdentityFromFile(rollupEntry),
    pluginNodeResolve: readPackageIdentityFromFile(nodeResolveEntry),
    pluginTerser: readPackageIdentityFromFile(pluginTerserEntry),
    terser: readPackageIdentityFromFile(terserFile)
  };

  if (esbuild.version !== identities.esbuild.version) {
    throw new Error(
      `Loaded esbuild ${esbuild.version} does not match ${identities.esbuild.version}`
    );
  }

  return {
    esbuild,
    rollup,
    nodeResolve,
    terser: terserPlugin,
    versions: {
      esbuild: identities.esbuild.version,
      rollup: identities.rollup.version,
      pluginNodeResolve: identities.pluginNodeResolve.version,
      pluginTerser: identities.pluginTerser.version,
      terser: identities.terser.version
    }
  };
}

export async function bundleEsbuild(tooling, entry, minify) {
  const result = await tooling.esbuild.build({
    entryPoints: [entry],
    ...ESBUILD_OPTIONS,
    minify
  });
  return result.outputFiles[0].text;
}

export async function bundleRollup(tooling, entry, minify) {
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
