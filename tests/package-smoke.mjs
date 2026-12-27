import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temporaryRoot = mkdtempSync(join(tmpdir(), 'is-kit-package-smoke-'));
const packageDirectory = join(temporaryRoot, 'package');
const consumerDirectory = join(temporaryRoot, 'consumer');
const npmCacheDirectory = join(temporaryRoot, 'npm-cache');
const npmEnvironment = {
  ...process.env,
  npm_config_cache: npmCacheDirectory,
  npm_config_update_notifier: 'false'
};

const run = (command, args, cwd = consumerDirectory) =>
  execFileSync(command, args, {
    cwd,
    env: npmEnvironment,
    stdio: 'inherit'
  });

const capture = (command, args, cwd = consumerDirectory) => {
  try {
    return execFileSync(command, args, {
      cwd,
      env: npmEnvironment,
      encoding: 'utf8'
    });
  } catch (error) {
    process.stderr.write(error.stdout ?? '');
    process.stderr.write(error.stderr ?? '');
    throw error;
  }
};

const writeConsumerFile = (name, contents) =>
  writeFileSync(join(consumerDirectory, name), contents);

const typescriptCli = resolve(
  repositoryRoot,
  'node_modules/typescript/bin/tsc'
);
// WHY: `types: []` keeps parent `node_modules/@types` packages, such as Jest,
// out of this compile. The consumer has to type-check from the packed package
// alone, including when the temp directory is created inside the workspace.
// @see https://github.com/necoz-oss/is-kit/issues/322
const compilerOptions = {
  noEmit: true,
  strict: true,
  target: 'ES2022',
  types: []
};

const esmTypeSmoke = `import { arrayOf, isString, safeParse } from 'is-kit';
import type { ParseResult, Predicate } from 'is-kit';

const isStringArray: Predicate<readonly string[]> = arrayOf(isString);
const result: ParseResult<string> = safeParse(isString, 'value');
const moduleMeta: ImportMeta = import.meta;

void isStringArray;
void result;
void moduleMeta;
`;

const cjsTypeSmoke = `import { arrayOf, isString, safeParse } from 'is-kit';
import type { ParseResult, Predicate } from 'is-kit';
import isKit = require('is-kit');

const isStringArray: Predicate<readonly string[]> = arrayOf(isString);
const result: ParseResult<string> = safeParse(isString, 'value');
const requiredStringArray: Predicate<readonly string[]> = isKit.arrayOf(
  isKit.isString
);
const requiredResult: isKit.ParseResult<string> = isKit.safeParse(
  isKit.isString,
  'value'
);

void isStringArray;
void result;
void requiredStringArray;
void requiredResult;
`;

const writeTypeScriptProject = (
  fileName,
  projectName,
  source,
  options
) => {
  writeConsumerFile(fileName, source);
  writeConsumerFile(
    projectName,
    `${JSON.stringify(
      {
        compilerOptions: {
          ...compilerOptions,
          ...options
        },
        files: [fileName]
      },
      null,
      2
    )}\n`
  );
};

const compileAndCheckResolution = (
  projectName,
  expectedDeclaration,
  moduleKind
) => {
  const trace = capture(process.execPath, [
    typescriptCli,
    '--project',
    projectName,
    '--pretty',
    'false',
    '--traceResolution'
  ]);

  assert.match(
    trace,
    new RegExp(
      `Module name 'is-kit' was successfully resolved to '.*\\/dist\\/${expectedDeclaration.replaceAll('.', '\\.')}'`
    ),
    `${moduleKind} should resolve is-kit to ${expectedDeclaration}`
  );
};

try {
  mkdirSync(packageDirectory, { recursive: true });
  mkdirSync(consumerDirectory, { recursive: true });

  run('npm', ['pack', '--pack-destination', packageDirectory], repositoryRoot);
  const [filename] = readdirSync(packageDirectory).filter((name) =>
    name.endsWith('.tgz')
  );
  if (!filename) throw new Error('npm pack did not create a tarball');
  const tarballPath = join(packageDirectory, filename);

  writeConsumerFile(
    'package.json',
    `${JSON.stringify({ private: true, type: 'module' }, null, 2)}\n`
  );

  run('npm', [
    'install',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--package-lock=false',
    tarballPath
  ]);

  const installedPackageDirectory = join(
    consumerDirectory,
    'node_modules',
    'is-kit'
  );
  const installedPackageJson = JSON.parse(
    readFileSync(join(installedPackageDirectory, 'package.json'), 'utf8')
  );
  const rootExport = installedPackageJson.exports['.'];

  assert.deepEqual(installedPackageJson.dependencies ?? {}, {});
  assert.deepEqual(installedPackageJson.engines, { node: '>=22' });
  assert.equal(installedPackageJson.types, './dist/index.d.ts');
  assert.deepEqual(rootExport, {
    import: {
      types: './dist/index.d.mts',
      default: './dist/index.mjs'
    },
    require: {
      types: './dist/index.d.ts',
      default: './dist/index.js'
    }
  });

  assert.match(
    readFileSync(join(installedPackageDirectory, 'dist', 'index.d.ts'), 'utf8'),
    /^\/\*\*\n \* is-kit guard authoring guide:/
  );
  assert.match(
    readFileSync(join(installedPackageDirectory, 'dist', 'index.d.mts'), 'utf8'),
    /^\/\*\*\n \* is-kit guard authoring guide:/
  );

  writeConsumerFile(
    'esm-smoke.mjs',
    `import assert from 'node:assert/strict';
import { arrayOf, isString } from 'is-kit';

assert.equal(isString('value'), true);
assert.equal(arrayOf(isString)(['a', 'b']), true);
assert.equal(arrayOf(isString)(['a', 1]), false);
`
  );

  writeConsumerFile(
    'cjs-smoke.cjs',
    `const assert = require('node:assert/strict');
const { arrayOf, isString } = require('is-kit');

assert.equal(isString('value'), true);
assert.equal(arrayOf(isString)(['a', 'b']), true);
assert.equal(arrayOf(isString)(['a', 1]), false);
`
  );

  // NodeNext and Node16 use the importing file extension to select the
  // corresponding conditional export and declaration format.
  writeTypeScriptProject(
    'types-nodenext-esm.mts',
    'tsconfig.nodenext-esm.json',
    esmTypeSmoke,
    { module: 'NodeNext', moduleResolution: 'NodeNext' }
  );
  writeTypeScriptProject(
    'types-nodenext-cjs.cts',
    'tsconfig.nodenext-cjs.json',
    cjsTypeSmoke,
    { module: 'NodeNext', moduleResolution: 'NodeNext' }
  );
  writeTypeScriptProject(
    'types-node16-esm.mts',
    'tsconfig.node16-esm.json',
    esmTypeSmoke,
    { module: 'Node16', moduleResolution: 'Node16' }
  );
  writeTypeScriptProject(
    'types-node16-cjs.cts',
    'tsconfig.node16-cjs.json',
    cjsTypeSmoke,
    { module: 'Node16', moduleResolution: 'Node16' }
  );

  // Bundler resolution exercises the ESM import condition.
  writeTypeScriptProject(
    'types-bundler-esm.mts',
    'tsconfig.bundler-esm.json',
    esmTypeSmoke,
    { module: 'ESNext', moduleResolution: 'Bundler' }
  );

  run(process.execPath, ['esm-smoke.mjs']);
  run(process.execPath, ['cjs-smoke.cjs']);

  compileAndCheckResolution(
    'tsconfig.nodenext-esm.json',
    'index.d.mts',
    'NodeNext ESM'
  );
  compileAndCheckResolution(
    'tsconfig.nodenext-cjs.json',
    'index.d.ts',
    'NodeNext CJS'
  );
  compileAndCheckResolution(
    'tsconfig.node16-esm.json',
    'index.d.mts',
    'Node16 ESM'
  );
  compileAndCheckResolution(
    'tsconfig.node16-cjs.json',
    'index.d.ts',
    'Node16 CJS'
  );
  compileAndCheckResolution(
    'tsconfig.bundler-esm.json',
    'index.d.mts',
    'Bundler ESM'
  );

  console.log(
    'Package smoke test passed for ESM, CJS, and TypeScript NodeNext, Node16, and Bundler resolution.'
  );
} finally {
  rmSync(temporaryRoot, { recursive: true, force: true });
}
