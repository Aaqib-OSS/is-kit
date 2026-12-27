import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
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

const typescriptVersionSpec = process.argv[2];

if (
  !typescriptVersionSpec ||
  !/^\d+\.\d+(?:\.\d+)?$/.test(typescriptVersionSpec)
) {
  throw new Error(
    'Pass a TypeScript minor or exact version, for example: pnpm test:typescript-compat 5.7'
  );
}

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const typescriptMajor = Number.parseInt(
  typescriptVersionSpec.split('.')[0],
  10
);
// WHY: TypeScript 7 ships a native type checker without the legacy
// JavaScript Compiler API. Its official compatibility package keeps API-based
// tools on the TypeScript 6 surface while the TypeScript 7 checker runs.
const compilerApiPackage =
  typescriptMajor >= 7
    ? '@typescript/typescript6@6.0'
    : `typescript@${typescriptVersionSpec}`;
const fixtureDirectory = join(
  repositoryRoot,
  'tests',
  'typescript-compatibility'
);
const temporaryRoot = mkdtempSync(
  join(tmpdir(), `is-kit-typescript-${typescriptVersionSpec}-`)
);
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

const declarationProjects = () => {
  const producer = join(consumerDirectory, 'producer');
  const downstream = join(consumerDirectory, 'downstream');
  mkdirSync(producer);
  mkdirSync(downstream);

  const producerSource = readFileSync(
    join(fixtureDirectory, 'declaration-producer.ts'),
    'utf8'
  );
  const downstreamSource = readFileSync(
    join(fixtureDirectory, 'declaration-downstream.ts'),
    'utf8'
  );

  // Public ESM and CJS consumers exercise their respective conditional
  // declaration exports. The separately named bundle also tests .d.mts
  // declarations through package resolution.
  const esmBundle = join(
    consumerDirectory,
    'node_modules',
    'is-kit-esm-bundle'
  );
  mkdirSync(esmBundle);
  copyFileSync(
    join(consumerDirectory, 'node_modules', 'is-kit', 'dist', 'index.d.mts'),
    join(esmBundle, 'index.d.mts')
  );
  writeFileSync(
    join(esmBundle, 'package.json'),
    JSON.stringify({ name: 'is-kit-esm-bundle', types: './index.d.mts' })
  );
  const variants = [
    ['public-esm.mts', 'is-kit'],
    ['public-cjs.cts', 'is-kit'],
    ['bundled-esm.mts', 'is-kit-esm-bundle']
  ];
  for (const [file, packageImport] of variants) {
    const module = file.replace(/ts$/, 'js');
    writeFileSync(
      join(producer, file),
      producerSource.replaceAll("'is-kit'", `'${packageImport}'`)
    );
    writeFileSync(
      join(downstream, file),
      downstreamSource
        .replaceAll("'is-kit'", `'${packageImport}'`)
        .replace('../declarations/checks.js', `../declarations/${module}`)
    );
  }

  const files = variants.map(([file]) => file);
  writeFileSync(
    join(producer, 'tsconfig.json'),
    JSON.stringify({
      extends: '../tsconfig.json',
      compilerOptions: {
        noEmit: false,
        declaration: true,
        emitDeclarationOnly: true,
        outDir: '../declarations'
      },
      files
    })
  );
  writeFileSync(
    join(downstream, 'tsconfig.json'),
    JSON.stringify({ extends: '../tsconfig.json', files })
  );
  return [
    'tsconfig.json',
    'producer/tsconfig.json',
    'downstream/tsconfig.json'
  ];
};

try {
  mkdirSync(packageDirectory, { recursive: true });
  mkdirSync(consumerDirectory, { recursive: true });

  run('npm', ['pack', '--pack-destination', packageDirectory], repositoryRoot);
  const [filename] = readdirSync(packageDirectory).filter((name) =>
    name.endsWith('.tgz')
  );
  if (!filename) throw new Error('npm pack did not create a tarball');

  for (const fixture of [
    'consumer.ts',
    'check-unions.ts',
    'public-contracts.ts',
    'legacy-callable.ts',
    'tsconfig.json'
  ]) {
    copyFileSync(
      join(fixtureDirectory, fixture),
      join(consumerDirectory, fixture)
    );
  }

  run('npm', [
    'install',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--package-lock=false',
    join(packageDirectory, filename),
    `typescript@${typescriptVersionSpec}`,
    `typescript-api@npm:${compilerApiPackage}`
  ]);

  const installedTypescriptVersion = JSON.parse(
    readFileSync(
      join(consumerDirectory, 'node_modules', 'typescript', 'package.json'),
      'utf8'
    )
  ).version;

  const projects = declarationProjects();
  const compiler = join(
    consumerDirectory,
    'node_modules',
    'typescript',
    'bin',
    'tsc'
  );
  run(process.execPath, [
    join(repositoryRoot, 'docs/tests/type-examples.mjs'),
    compiler
  ]);
  for (const exactOptionalPropertyTypes of ['true', 'false']) {
    for (const project of projects) {
      run(process.execPath, [
        compiler,
        '--project',
        project,
        '--pretty',
        'false',
        '--exactOptionalPropertyTypes',
        exactOptionalPropertyTypes
      ]);
    }

    console.log(
      `Packed declarations and ESM/CJS declaration round-trips passed with TypeScript ${installedTypescriptVersion} (requested ${typescriptVersionSpec}, exactOptionalPropertyTypes=${exactOptionalPropertyTypes}).`
    );
  }
} finally {
  rmSync(temporaryRoot, { recursive: true, force: true });
}
