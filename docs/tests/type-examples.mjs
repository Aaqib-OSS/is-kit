import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { supportsTypeScript71Ast } from './typescript-version.mjs';

const docsRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = resolve(docsRoot, '..');
const require = createRequire(import.meta.url);
const ts = require(resolve(repositoryRoot, 'node_modules/typescript'));
const configPath = resolve(docsRoot, 'tsconfig.json');
const compilerPath =
  process.argv[2] ?? resolve(repositoryRoot, 'node_modules/typescript/bin/tsc');
const selectedSources = [
  [
    'app/(en)/api-reference/predicate/page.tsx',
    [
      'primitiveNarrowingSample',
      'legacyNarrowingSample',
      'checkNarrowingSample'
    ]
  ],
  ['app/(en)/guides/filter-null-and-undefined/page.tsx', ['quickAnswer']],
  [
    'app/(en)/api-reference/logic/page.tsx',
    ['troubleshootingInput', 'troubleshootingOrder', 'troubleshootingCheck']
  ],
  [
    'app/(en)/api-reference/combinators/record-of/page.tsx',
    ['inheritedAccessSample']
  ]
];
const standardSchemaGuide =
  'app/(en)/guides/use-standard-schema-validators/page.tsx';
const negativesPath = resolve(docsRoot, 'tests/standard-schema-negatives.ts');

const parseSource = (path) =>
  ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

const templateDeclarations = (source) =>
  source.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .filter(
      (item) =>
        ts.isIdentifier(item.name) &&
        item.initializer !== undefined &&
        ts.isNoSubstitutionTemplateLiteral(item.initializer)
    );

const extractNamedExamples = (relativePath, names) => {
  const sourcePath = resolve(docsRoot, relativePath);
  const declarations = templateDeclarations(parseSource(sourcePath));
  return names.map((name) => {
    const declaration = declarations.find((item) => item.name.text === name);
    assert.ok(declaration, `Could not find example ${name} in ${relativePath}`);
    return [name, declaration.initializer.text];
  });
};

const extractGuideExamples = (relativePath) =>
  templateDeclarations(parseSource(resolve(docsRoot, relativePath))).map(
    (declaration) => [declaration.name.text, declaration.initializer.text]
  );

const guideExamples = extractGuideExamples(standardSchemaGuide);
assert.ok(
  guideExamples.length > 0,
  `No Standard Schema guide examples found in ${standardSchemaGuide}`
);
const examples = [
  ...selectedSources.flatMap(([path, names]) =>
    extractNamedExamples(path, names)
  ),
  ...guideExamples
];
const compilerVersion = process.argv[2]
  ? execFileSync(process.execPath, [compilerPath, '--version'], {
      encoding: 'utf8'
    })
  : ts.version;
const typescript71Examples = [];
if (supportsTypeScript71Ast(compilerVersion)) {
  typescript71Examples.push(
    ...extractNamedExamples(
      'app/(en)/guides/typescript-compiler-api/page.tsx',
      ['typescript71Ast']
    )
  );
  examples.push(...typescript71Examples);
}

let temporaryDirectory;

const runPublishedExamples = () => {
  for (const [name, example] of guideExamples) {
    const path = join(temporaryDirectory, `run-${name}.mts`);
    writeFileSync(path, example);
    execFileSync(process.execPath, [path], {
      cwd: docsRoot,
      stdio: 'inherit'
    });
  }
};

const runTypescript71Examples = () => {
  for (const [name, example] of typescript71Examples) {
    const path = join(temporaryDirectory, `run-${name}.ts`);
    writeFileSync(path, example);
    execFileSync(process.execPath, [path], {
      cwd: temporaryDirectory,
      stdio: 'inherit'
    });
  }
};

const assertInteropGuarantees = async () => {
  const [z, kit] = await Promise.all([import('zod'), import('is-kit')]);
  const { and, constraint, isNumberPrimitive, isString, safeParse } = kit;
  const coercedInput = '42';
  const coerced = await z.coerce.number()['~standard'].validate(coercedInput);
  assert.equal(coerced.issues, undefined);
  assert.equal(coerced.value, 42);
  assert.equal(typeof coercedInput, 'string');
  assert.equal(isNumberPrimitive(coerced.value), true);

  const subset = await z.number().positive()['~standard'].validate(-1);
  assert.notEqual(subset.issues, undefined);
  assert.equal(typeof -1, 'number');

  const mutating = z.unknown().transform((value) => {
    if (typeof value === 'object' && value !== null) {
      Object.assign(value, { mutated: true });
    }
    return value;
  });
  const mutatedInput = { name: 'Ada' };
  const mutated = await mutating['~standard'].validate(mutatedInput);
  assert.equal(mutated.value, mutatedInput);
  assert.deepEqual(mutatedInput, { name: 'Ada', mutated: true });

  const pending = z
    .string()
    .refine(async (value) => value.length > 0)
    ['~standard'].validate('hi');
  assert.equal(pending instanceof Promise, true);
  assert.equal(pending.issues, undefined);
  const asyncResult = await pending;
  assert.equal(asyncResult.issues, undefined);

  const nonemptySchema = z.string().min(1);
  const isNonempty = and(
    isString,
    constraint((value) => {
      const result = nonemptySchema['~standard'].validate(value);
      if (result instanceof Promise) {
        return false;
      }
      return result.issues === undefined;
    })
  );
  assert.deepEqual(safeParse(isNonempty, 'Ada'), { valid: true, value: 'Ada' });

  const acceptsCoercedNumber = constraint((value) => {
    const result = z.coerce.number()['~standard'].validate(value);
    if (result instanceof Promise) {
      return false;
    }
    return result.issues === undefined;
  });
  assert.deepEqual(safeParse(acceptsCoercedNumber, '42'), {
    valid: true,
    value: '42'
  });
};

const assertPinnedValidatorVersions = () => {
  const docsPackage = JSON.parse(
    readFileSync(resolve(docsRoot, 'package.json'), 'utf8')
  );
  const versions = {
    ArkType: docsPackage.devDependencies.arktype,
    Valibot: docsPackage.devDependencies.valibot,
    Zod: docsPackage.devDependencies.zod
  };
  const guideSource = readFileSync(
    resolve(
      docsRoot,
      'app/(en)/guides/use-standard-schema-validators/page.tsx'
    ),
    'utf8'
  );
  for (const [name, version] of Object.entries(versions)) {
    assert.match(
      version,
      /^\d+\.\d+\.\d+$/,
      `${name} must stay pinned to an exact version for reproducible examples`
    );
    const matches = [
      ...guideSource.matchAll(new RegExp(`${name} (\\d+\\.\\d+\\.\\d+)`, 'g'))
    ];
    assert.ok(matches.length > 0, `Guide must document the ${name} version`);
    for (const match of matches) {
      assert.equal(
        match[1],
        version,
        `Guide must show ${name} ${version}; update the page with any validator upgrade`
      );
    }
  }
};

const assertNestedValidationResults = async () => {
  assertPinnedValidatorVersions();
  const [kit, arktype, z, v] = await Promise.all([
    import('is-kit'),
    import('arktype'),
    import('zod'),
    import('valibot')
  ]);
  const arktypeUser = arktype.type({ profile: { name: 'string' } });
  const valid = { profile: { name: 'Ada' } };
  const invalid = { profile: { name: 42 } };
  const arktypeSuccess = await arktypeUser['~standard'].validate(valid);
  const arktypeFailure = await arktypeUser['~standard'].validate(invalid);
  assert.deepEqual(arktypeSuccess.value, valid);
  assert.equal(arktypeSuccess.value === valid, true);
  assert.equal(arktypeSuccess.typed, undefined);
  assert.equal(arktypeFailure.issues?.length, 1);
  assert.equal(arktypeFailure.issues[0].message, 'must be a string');
  assert.deepEqual(arktypeFailure.issues[0].path, ['profile', 'name']);
  assert.equal(arktypeFailure.typed, undefined);

  const cases = [
    {
      schema: kit.toStandardSchema(
        kit.struct({ profile: kit.struct({ name: kit.isString }) })
      ),
      message: 'Invalid value',
      path: undefined,
      pathTypes: undefined,
      sameReference: true,
      successTyped: undefined,
      failureTyped: undefined
    },
    {
      schema: z.object({ profile: z.object({ name: z.string() }) }),
      message: 'Invalid input: expected string, received number',
      path: ['profile', 'name'],
      pathTypes: ['string', 'string'],
      sameReference: false,
      successTyped: undefined,
      failureTyped: undefined
    },
    {
      schema: v.object({ profile: v.object({ name: v.string() }) }),
      message: 'Invalid type: Expected string but received 42',
      path: ['profile', 'name'],
      pathTypes: ['object', 'object'],
      sameReference: false,
      successTyped: true,
      failureTyped: false
    }
  ];

  for (const item of cases) {
    const success = await item.schema['~standard'].validate(valid);
    const failure = await item.schema['~standard'].validate(invalid);
    assert.deepEqual(success.value, valid);
    assert.equal(success.value === valid, item.sameReference);
    assert.equal(success.typed, item.successTyped);
    assert.equal(failure.issues?.length, 1);
    assert.equal(failure.issues[0].message, item.message);
    assert.deepEqual(
      failure.issues[0].path?.map((segment) =>
        typeof segment === 'object' ? segment.key : segment
      ),
      item.path
    );
    assert.deepEqual(
      failure.issues[0].path?.map((segment) => typeof segment),
      item.pathTypes
    );
    assert.equal(failure.typed, item.failureTyped);
  }
};

const assertUnhandledPromiseRejection = async () => {
  const rejecting = {
    '~standard': {
      version: 1,
      vendor: 'custom',
      validate: () => Promise.reject(new Error('async reject'))
    }
  };
  let unhandled = false;
  const onUnhandled = () => {
    unhandled = true;
  };
  process.on('unhandledRejection', onUnhandled);
  const pending = rejecting['~standard'].validate('x');
  try {
    try {
      assert.equal(pending instanceof Promise, true);
      throw new TypeError('Detected a Promise');
    } catch (error) {
      assert.equal(error instanceof TypeError, true);
    }
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
    await pending.catch(() => undefined);
    assert.equal(unhandled, true);
  } finally {
    process.off('unhandledRejection', onUnhandled);
  }
};

try {
  // WHY: Keep extracted examples under docs/ so zod and valibot resolve from the
  // docs package instead of an unrelated temporary directory.
  const temporaryRoot = join(docsRoot, '.tmp');
  mkdirSync(temporaryRoot, { recursive: true });
  temporaryDirectory = mkdtempSync(join(temporaryRoot, 'doc-example-'));
  if (typescript71Examples.length > 0) {
    const temporaryNodeModules = join(temporaryDirectory, 'node_modules');
    mkdirSync(temporaryNodeModules);
    symlinkSync(
      resolve(dirname(compilerPath), '..'),
      join(temporaryNodeModules, 'typescript'),
      'junction'
    );
  }
  const examplePaths = examples.map(([name, example]) => {
    const path = join(temporaryDirectory, `${name}.ts`);
    writeFileSync(path, example);
    return path;
  });
  for (const [variant, extraCompilerOptions] of [
    ['default', {}],
    ['noUncheckedIndexedAccess', { noUncheckedIndexedAccess: true }]
  ]) {
    const temporaryConfigPath = join(
      temporaryDirectory,
      `tsconfig.${variant}.json`
    );
    writeFileSync(
      temporaryConfigPath,
      JSON.stringify(
        {
          extends: configPath,
          compilerOptions: { noEmit: true, ...extraCompilerOptions },
          files: [...examplePaths, negativesPath],
          include: []
        },
        null,
        2
      )
    );
    execFileSync(
      process.execPath,
      [compilerPath, '--project', temporaryConfigPath],
      { cwd: repositoryRoot, stdio: 'inherit' }
    );
  }
  console.log(
    'The documentation examples type-check with and without noUncheckedIndexedAccess.'
  );
  if (typescript71Examples.length > 0) runTypescript71Examples();
  // WHY: Packed TypeScript compatibility passes a custom compiler and only
  // needs the type-check. Runtime interoperability checks stay on the default
  // documentation verification entry point.
  if (process.argv[2] === undefined) {
    runPublishedExamples();
    await assertInteropGuarantees();
    await assertNestedValidationResults();
    await assertUnhandledPromiseRejection();
    console.log(
      'Standard Schema documentation examples behaved as documented.'
    );
  }
} finally {
  if (temporaryDirectory !== undefined) {
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}
