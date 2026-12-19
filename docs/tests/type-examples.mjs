import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const docsRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = resolve(docsRoot, '..');
const require = createRequire(import.meta.url);
const ts = require(resolve(repositoryRoot, 'node_modules/typescript'));
const configPath = resolve(docsRoot, 'tsconfig.json');
const compilerPath =
  process.argv[2] ?? resolve(repositoryRoot, 'node_modules/typescript/bin/tsc');
const sources = [
  ['app/(en)/guides/filter-null-and-undefined/page.tsx', ['quickAnswer']],
  [
    'app/(en)/api-reference/logic/page.tsx',
    ['troubleshootingInput', 'troubleshootingOrder', 'troubleshootingCheck']
  ],
  [
    'app/(en)/guides/use-standard-schema-validators/page.tsx',
    [
      'outputFirstZod',
      'outputFirstValibot',
      'asyncZod',
      'asyncValibot',
      'coercedZod',
      'transformedValibot',
      'failureExample',
      'furtherNarrow',
      'coercionCounterexample',
      'transformCounterexample',
      'subsetCounterexample',
      'mutationCounterexample',
      'asyncPromiseCounterexample',
      'conditionalAcceptance',
      'acceptanceOnly',
      'discardedTransform',
      'filterBoolean',
      'filterGuard',
      'filterCheck',
      'parseCheck'
    ]
  ]
];
const examples = [];
for (const [path, names] of sources) {
  const sourcePath = resolve(docsRoot, path);
  const source = ts.createSourceFile(
    sourcePath,
    readFileSync(sourcePath, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  for (const name of names) {
    const declaration = source.statements
      .filter(ts.isVariableStatement)
      .flatMap((statement) => [...statement.declarationList.declarations])
      .find((item) => ts.isIdentifier(item.name) && item.name.text === name);
    assert.ok(
      declaration &&
        ts.isNoSubstitutionTemplateLiteral(declaration.initializer),
      `Could not find example ${name} in ${path}`
    );
    examples.push([name, declaration.initializer.text]);
  }
}
// WHY: Keep extracted examples under docs/ so zod and valibot resolve from the
// docs package instead of an unrelated temporary directory.
const temporaryRoot = join(docsRoot, '.tmp');
mkdirSync(temporaryRoot, { recursive: true });
const temporaryDirectory = mkdtempSync(join(temporaryRoot, 'doc-example-'));
const examplePaths = examples.map(([name, example]) => {
  const path = join(temporaryDirectory, `${name}.ts`);
  writeFileSync(path, example);
  return path;
});
const temporaryConfigPath = join(temporaryDirectory, 'tsconfig.json');

writeFileSync(
  temporaryConfigPath,
  JSON.stringify(
    {
      extends: configPath,
      compilerOptions: { noEmit: true },
      files: examplePaths,
      include: []
    },
    null,
    2
  )
);

try {
  execFileSync(
    process.execPath,
    [compilerPath, '--project', temporaryConfigPath],
    { cwd: repositoryRoot, stdio: 'inherit' }
  );
  console.log('The documentation examples type-check.');
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
