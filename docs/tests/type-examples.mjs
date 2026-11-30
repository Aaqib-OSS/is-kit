import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const docsRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = resolve(docsRoot, '..');
const require = createRequire(import.meta.url);
const ts = require(resolve(repositoryRoot, 'node_modules/typescript'));
const guidePath = resolve(
  docsRoot,
  'app/(en)/guides/filter-null-and-undefined/page.tsx'
);
const configPath = resolve(docsRoot, 'tsconfig.json');
const compilerPath = resolve(repositoryRoot, 'node_modules/typescript/bin/tsc');
const guide = ts.createSourceFile(
  guidePath,
  readFileSync(guidePath, 'utf8'),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);

let example;
for (const statement of guide.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  const declaration = statement.declarationList.declarations.find(
    (item) => ts.isIdentifier(item.name) && item.name.text === 'quickAnswer'
  );
  if (declaration && ts.isNoSubstitutionTemplateLiteral(declaration.initializer)) {
    example = declaration.initializer.text;
    break;
  }
}

assert.ok(example, 'Could not find the quickAnswer example in the guide');

const temporaryDirectory = mkdtempSync(join(tmpdir(), 'is-kit-doc-example-'));
const examplePath = join(temporaryDirectory, 'example.ts');
const temporaryConfigPath = join(temporaryDirectory, 'tsconfig.json');

writeFileSync(examplePath, example);
writeFileSync(
  temporaryConfigPath,
  JSON.stringify(
    {
      extends: configPath,
      compilerOptions: { noEmit: true },
      files: [examplePath],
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
  console.log('The nullish-filtering guide example type-checks.');
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
