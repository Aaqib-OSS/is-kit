/**
 * Parse and validate measure-versions CLI arguments.
 *
 * Mixed `--package` and `--tarball` inputs keep the order they appear on the
 * command line. Every selected input is measured. Comparison later uses the
 * first and last measured packages.
 */

export const DEFAULT_PACKAGES = ['1.18.0', '1.18.1'];

export const HELP = `Compare published is-kit consumer bundles across versions.

Usage:
  node bench/bundle-size/measure-versions.mjs [options]

Options:
  --package <x.y.z>     Published is-kit version to pack and measure. Repeatable.
  --tarball <path>      User-supplied package tarball to measure. Repeatable.
  --repeat <n>          Repeat the full matrix n times (default: 1).
  --json                Print JSON instead of the table.
  --write               Write results to bench/bundle-size/results.json.
  --write-to <path>     Write results to the given path.
  --dump-dir <path>     Write generated bundles under this directory.
  --help, -h            Show this help.

If neither --package nor --tarball is given, the default comparison is
1.18.0 then 1.18.1. Mixed inputs keep CLI order. Every selected input is
measured. The comparison uses the first and last measured packages.

--write and --write-to cannot be combined.`;

const BOOLEAN_FLAGS = new Set(['--json', '--write', '--help', '-h']);
const VALUE_FLAGS = new Set([
  '--package',
  '--tarball',
  '--repeat',
  '--write-to',
  '--dump-dir'
]);
const PACKAGE_VERSION = /^\d+\.\d+\.\d+$/;

function emptyState() {
  return {
    help: false,
    inputs: [],
    repeat: 1,
    repeatSeen: false,
    json: false,
    write: false,
    writeTo: null,
    dumpDir: null
  };
}

function requireValue(argv, index, flag) {
  const value = argv[index + 1];
  if (value === undefined) {
    throw new Error(`Missing value for ${flag}`);
  }
  if (value.startsWith('-')) {
    throw new Error(`Missing value for ${flag}; found option ${value}`);
  }
  return value;
}

function parseRepeat(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new Error('--repeat must be an integer >= 1');
  }
  return Number(value);
}

function addPackage(state, version) {
  if (!PACKAGE_VERSION.test(version)) {
    throw new Error(
      `Unknown --package ${version}; expected a published x.y.z version`
    );
  }
  if (
    state.inputs.some(
      (input) => input.kind === 'package' && input.version === version
    )
  ) {
    throw new Error(`Duplicate --package ${version}`);
  }
  state.inputs.push({ kind: 'package', version });
}

function addTarball(state, path) {
  if (
    state.inputs.some(
      (input) => input.kind === 'tarball' && input.path === path
    )
  ) {
    throw new Error(`Duplicate --tarball ${path}`);
  }
  state.inputs.push({ kind: 'tarball', path });
}

function setOnce(state, key, flag, value) {
  if (state[key]) {
    throw new Error(`${flag} can be specified only once`);
  }
  state[key] = value;
}

function applyValueFlag(state, flag, value) {
  if (flag === '--package') {
    addPackage(state, value);
    return;
  }
  if (flag === '--tarball') {
    addTarball(state, value);
    return;
  }
  if (flag === '--repeat') {
    if (state.repeatSeen) {
      throw new Error('--repeat can be specified only once');
    }
    state.repeat = parseRepeat(value);
    state.repeatSeen = true;
    return;
  }
  if (flag === '--write-to') {
    setOnce(state, 'writeTo', flag, value);
    return;
  }
  setOnce(state, 'dumpDir', flag, value);
}

function applyBooleanFlag(state, flag) {
  if (flag === '--json') state.json = true;
  if (flag === '--write') state.write = true;
}

function finalize(state) {
  if (state.write && state.writeTo) {
    throw new Error('--write and --write-to cannot be used together');
  }
  const inputs =
    state.inputs.length === 0
      ? DEFAULT_PACKAGES.map((version) => ({ kind: 'package', version }))
      : state.inputs;
  return {
    help: false,
    inputs,
    repeat: state.repeat,
    json: state.json,
    write: state.write,
    writeTo: state.writeTo,
    dumpDir: state.dumpDir
  };
}

/**
 * Parse argv for the version-comparison harness.
 * @param {string[]} argv Arguments after the script path.
 * @returns Parsed CLI options, or `{ help: true }` when help was requested.
 */
export function parseCli(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    return { help: true };
  }

  const state = emptyState();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('-')) {
      throw new Error(`Unexpected argument: ${arg}`);
    }
    if (BOOLEAN_FLAGS.has(arg)) {
      applyBooleanFlag(state, arg);
      continue;
    }
    if (!VALUE_FLAGS.has(arg)) {
      throw new Error(`Unknown option: ${arg}`);
    }
    const value = requireValue(argv, index, arg);
    applyValueFlag(state, arg, value);
    index += 1;
  }
  return finalize(state);
}
