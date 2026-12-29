/**
 * Acquire published or local package tarballs and manage temporary consumers.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdtempSync,
  realpathSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, join, posix, resolve, win32 } from 'node:path';

function cliPathForCommand(commandPath, pathApi, fileExists, realpath) {
  let resolved = pathApi.resolve(commandPath);
  try {
    resolved = realpath(commandPath);
  } catch {
    // Windows command shims are text files; inspect their adjacent npm install.
  }
  const commandDir = pathApi.dirname(resolved);
  const installDir = pathApi.dirname(commandDir);
  const possibleCliPaths = [
    resolved,
    pathApi.join(commandDir, 'node_modules/npm/bin/npm-cli.js'),
    pathApi.join(installDir, 'lib/node_modules/npm/bin/npm-cli.js'),
    pathApi.join(installDir, 'share/nodejs/npm/bin/npm-cli.js')
  ];
  return possibleCliPaths.find(
    (candidate) => fileExists(candidate) && candidate.endsWith('.js')
  );
}

function cliPathInEntry(entry, platform, pathApi, fileExists, realpath) {
  const commandNames =
    platform === 'win32' ? ['npm.cmd', 'npm.exe', 'npm'] : ['npm'];
  for (const name of commandNames) {
    const commandPath = pathApi.join(entry, name);
    if (!fileExists(commandPath)) continue;
    const cliPath = cliPathForCommand(
      commandPath,
      pathApi,
      fileExists,
      realpath
    );
    if (cliPath) return cliPath;
  }
}

/**
 * Resolve npm's JavaScript CLI from POSIX binaries or Windows command shims.
 * @param {object} options PATH entries and platform-specific path/file helpers.
 * @returns Absolute path to npm-cli.js.
 */
export function resolveNpmCliPath({
  pathEntries,
  platform,
  pathApi = platform === 'win32' ? win32 : posix,
  fileExists = existsSync,
  realpath = realpathSync
}) {
  for (const entry of pathEntries) {
    const cliPath = cliPathInEntry(
      entry,
      platform,
      pathApi,
      fileExists,
      realpath
    );
    if (cliPath) return cliPath;
  }
  throw new Error(
    'Could not locate npm-cli.js from npm on PATH. Expected an npm executable that resolves to npm-cli.js or a standard npm.cmd/npm.exe layout with node_modules/npm/bin/npm-cli.js beside it.'
  );
}

function npmCliPath() {
  return resolveNpmCliPath({
    pathEntries: (process.env.PATH ?? '').split(delimiter),
    platform: process.platform
  });
}

const runNpm = (argsList, cwd, env = process.env) => {
  try {
    return execFileSync(process.execPath, [npmCliPath(), ...argsList], {
      cwd,
      env,
      stdio: 'pipe',
      encoding: 'utf8'
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `npm ${argsList.map((arg) => JSON.stringify(arg)).join(' ')} failed: ${message}`,
      { cause: error }
    );
  }
};

/**
 * Create a temporary directory, run `fn`, and always remove the directory.
 * Cleanup failures are reported only when `fn` succeeded, so they cannot mask
 * the original error.
 * @param {string} prefix Directory name prefix under the OS temp directory.
 * @param {(dir: string) => unknown} fn Work to run with the temporary path.
 * @returns The value returned by `fn`.
 */
export async function withTempDir(prefix, fn) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  let result;
  let error;
  let failed = false;
  try {
    result = await fn(dir);
  } catch (caught) {
    failed = true;
    error = caught;
  }
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch (cleanupError) {
    if (!failed) {
      failed = true;
      error = cleanupError;
    }
  }
  if (failed) throw error;
  return result;
}

export const sha256File = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

export function packPublished(version, destDir) {
  try {
    const out = runNpm(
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

/** Pack a local package directory without passing arguments through a shell. */
export function packLocalDirectory(sourceDir, destDir) {
  const out = runNpm(
    ['pack', sourceDir, '--pack-destination', destDir],
    sourceDir
  );
  const name = out.trim().split(/\r?\n/).filter(Boolean).at(-1);
  if (!name) throw new Error(`npm pack produced no tarball for ${sourceDir}`);
  return join(destDir, name);
}

export function installTarball(tarball, consumer, { offline = false } = {}) {
  writeFileSync(
    join(consumer, 'package.json'),
    JSON.stringify({ private: true, type: 'module' })
  );
  const args = [
    'install',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    ...(offline ? ['--offline'] : []),
    '--package-lock=false',
    tarball
  ];
  runNpm(args, consumer);
}

function resolvePublished(version, packRoot, pack) {
  const dest = mkdtempSync(join(packRoot, 'pkg-'));
  return {
    id: `v${version}`,
    source: 'published-registry',
    requestedVersion: version,
    requestedTarball: null,
    tarball: pack(version, dest),
    note: `published is-kit@${version}`
  };
}

function resolveLocalTarball(tarballPath) {
  const abs = resolve(tarballPath);
  if (!existsSync(abs)) throw new Error(`Missing tarball ${abs}`);
  return {
    id: basename(abs).replace(/\.tgz$/, ''),
    source: 'local-tarball',
    requestedVersion: null,
    requestedTarball: tarballPath,
    tarball: abs,
    note: `local tarball ${abs}`
  };
}

function rememberId(ids, pkg) {
  if (ids.has(pkg.id)) {
    throw new Error(
      `Duplicate artifact identifier ${pkg.id}; selected inputs cannot be distinguished`
    );
  }
  ids.add(pkg.id);
}

function addContentIdentity(pkg) {
  const digest = sha256File(pkg.tarball);
  return {
    ...pkg,
    id: `${pkg.id}#sha256:${digest.slice(0, 12)}`
  };
}

function rememberTarballPath(tarballPaths, pkg) {
  if (pkg.source !== 'local-tarball') return;
  if (tarballPaths.has(pkg.tarball)) {
    throw new Error(`Duplicate tarball path ${pkg.tarball}`);
  }
  tarballPaths.add(pkg.tarball);
}

/**
 * Resolve CLI inputs to tarball records in selection order.
 * @param {Array<{kind: string, version?: string, path?: string}>} inputs Parsed inputs.
 * @param {string} packRoot Temporary directory for `npm pack` output.
 * @param {{ packPublished?: typeof packPublished }} [deps] Optional pack override.
 * @returns Resolved package records.
 */
export function resolveInputs(inputs, packRoot, deps = {}) {
  const pack = deps.packPublished ?? packPublished;
  const resolved = [];
  const ids = new Set();
  const tarballPaths = new Set();

  for (const input of inputs) {
    const pkg = addContentIdentity(
      input.kind === 'package'
        ? resolvePublished(input.version, packRoot, pack)
        : resolveLocalTarball(input.path)
    );
    rememberTarballPath(tarballPaths, pkg);
    rememberId(ids, pkg);
    resolved.push(pkg);
  }

  if (resolved.length === 0) {
    throw new Error('Provide at least one --package or --tarball');
  }
  return resolved;
}

export function readInstalledPackage(consumer) {
  return JSON.parse(
    readFileSync(join(consumer, 'node_modules/is-kit/package.json'), 'utf8')
  );
}

/**
 * Confirm the installed package matches the requested identity.
 * @param {object} installed Installed package.json fields.
 * @param {{ source: string, requestedVersion: string | null, id: string }} pkg Resolved input.
 */
export function validateInstalledPackage(installed, pkg) {
  if (installed.name !== 'is-kit') {
    throw new Error(
      `Installed package for ${pkg.id} is ${installed.name}, expected is-kit`
    );
  }
  if (
    pkg.source === 'published-registry' &&
    installed.version !== pkg.requestedVersion
  ) {
    throw new Error(
      `Installed is-kit@${installed.version}, expected ${pkg.requestedVersion}`
    );
  }
}
