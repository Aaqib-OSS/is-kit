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
import * as v from 'valibot';
import * as z from 'zod';
import {
  and,
  constraint,
  isNumberPrimitive,
  isString,
  safeParse
} from '../../dist/index.mjs';

const docsRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = resolve(docsRoot, '..');
const require = createRequire(join(docsRoot, 'package.json'));
const ts = require(resolve(repositoryRoot, 'node_modules/typescript'));
const compilerPath = resolve(repositoryRoot, 'node_modules/typescript/bin/tsc');
const guidePath = resolve(
  docsRoot,
  'app/(en)/guides/use-standard-schema-validators/page.tsx'
);
const exampleNames = [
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
];
const negativeCases = [
  {
    file: 'negative-issues-without-await.ts',
    diagnostic: "Property 'issues' does not exist"
  },
  {
    file: 'negative-boolean-as-guard.ts',
    diagnostic: 'must be a type predicate'
  },
  {
    file: 'negative-check-guard-apis.ts',
    diagnostic: 'is not assignable'
  },
  {
    file: 'negative-output-before-narrow.ts',
    diagnostic: "Property 'value' does not exist"
  },
  {
    file: 'negative-check-filter.ts',
    diagnostic: "Object is of type 'unknown'"
  }
];

const extractExamples = () => {
  const source = ts.createSourceFile(
    guidePath,
    readFileSync(guidePath, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  return exampleNames.map((name) => {
    const declaration = source.statements
      .filter(ts.isVariableStatement)
      .flatMap((statement) => [...statement.declarationList.declarations])
      .find((item) => ts.isIdentifier(item.name) && item.name.text === name);
    assert.ok(
      declaration &&
        ts.isNoSubstitutionTemplateLiteral(declaration.initializer),
      `Could not find example ${name}`
    );
    return [name, declaration.initializer.text];
  });
};

const compileProject = (projectPath, extraArgs = [], stdio = 'pipe') => {
  execFileSync(
    process.execPath,
    [compilerPath, '--project', projectPath, '--pretty', 'false', ...extraArgs],
    { cwd: docsRoot, stdio, encoding: 'utf8' }
  );
};

const compilePositiveExamples = () => {
  const temporaryRoot = join(docsRoot, '.tmp');
  mkdirSync(temporaryRoot, { recursive: true });
  const temporaryDirectory = mkdtempSync(join(temporaryRoot, 'ss-examples-'));
  const examples = extractExamples();
  const examplePaths = examples.map(([name, example]) => {
    const path = join(temporaryDirectory, `${name}.ts`);
    writeFileSync(path, example);
    return path;
  });
  const configPath = join(temporaryDirectory, 'tsconfig.json');
  writeFileSync(
    configPath,
    JSON.stringify(
      {
        compilerOptions: {
          strict: true,
          noEmit: true,
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          skipLibCheck: false,
          paths: { 'is-kit': ['../../../dist'] }
        },
        files: examplePaths
      },
      null,
      2
    )
  );

  try {
    compileProject(configPath, [], 'inherit');
    compileProject(
      configPath,
      ['--exactOptionalPropertyTypes', 'true'],
      'inherit'
    );
    console.log('Positive Standard Schema examples type-check.');
  } finally {
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
};

const compileNegativeExamples = () => {
  const fixtureRoot = resolve(docsRoot, 'tests/reverse-standard-schema');
  for (const { file, diagnostic } of negativeCases) {
    const temporaryRoot = join(docsRoot, '.tmp');
    mkdirSync(temporaryRoot, { recursive: true });
    const temporaryDirectory = mkdtempSync(join(temporaryRoot, 'ss-negative-'));
    const configPath = join(temporaryDirectory, 'tsconfig.json');
    writeFileSync(
      configPath,
      JSON.stringify(
        {
          compilerOptions: {
            strict: true,
            noEmit: true,
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'Bundler',
            skipLibCheck: false,
            paths: { 'is-kit': ['../../../dist'] }
          },
          files: [resolve(fixtureRoot, file)]
        },
        null,
        2
      )
    );

    try {
      compileProject(configPath);
      assert.fail(`${file} compiled, but it should fail`);
    } catch (error) {
      const output = `${error.stdout ?? ''}${error.stderr ?? ''}`;
      assert.match(
        output,
        new RegExp(diagnostic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
        `${file} failed for an unexpected reason:\n${output}`
      );
    } finally {
      rmSync(temporaryDirectory, { recursive: true, force: true });
    }
  }
  console.log('Negative Standard Schema examples fail as intended.');
};

const assertOutputFirstResults = async () => {
  const objectInput = { name: 'Ada', extra: true };
  const zodObject = await z
    .object({ name: z.string() })
    ['~standard'].validate(objectInput);
  assert.equal(zodObject.issues, undefined);
  assert.deepEqual(zodObject.value, { name: 'Ada' });
  assert.notEqual(zodObject.value, objectInput);
  assert.equal(isString(zodObject.value.name), true);

  const valibotObject = await v
    .object({ name: v.string() })
    ['~standard'].validate(objectInput);
  assert.equal(valibotObject.issues, undefined);
  assert.deepEqual(valibotObject.value, { name: 'Ada' });
  assert.notEqual(valibotObject.value, objectInput);

  const zodFailure = await z.string()['~standard'].validate(1);
  assert.notEqual(zodFailure.issues, undefined);
  const valibotFailure = await v.string()['~standard'].validate(1);
  assert.notEqual(valibotFailure.issues, undefined);

  const asyncZodPending = z
    .string()
    .refine(async (value) => value.length > 0)
    ['~standard'].validate('hi');
  assert.equal(asyncZodPending instanceof Promise, true);
  assert.equal(asyncZodPending.issues, undefined);
  const asyncZodResult = await asyncZodPending;
  assert.equal(asyncZodResult.issues, undefined);
  assert.equal(asyncZodResult.value, 'hi');

  const asyncValibotPending = v
    .pipeAsync(
      v.string(),
      v.checkAsync(async (value) => value.length > 0)
    )
    ['~standard'].validate('hi');
  assert.equal(asyncValibotPending instanceof Promise, true);
  assert.equal(asyncValibotPending.issues, undefined);
  const asyncValibotResult = await asyncValibotPending;
  assert.equal(asyncValibotResult.issues, undefined);
};

const assertTransformationAndMutation = async () => {
  const coercedInput = '42';
  const coerced = await z.coerce.number()['~standard'].validate(coercedInput);
  assert.equal(coerced.issues, undefined);
  assert.equal(coerced.value, 42);
  assert.equal(typeof coercedInput, 'string');
  assert.equal(isNumberPrimitive(coerced.value), true);

  const valibotCount = v.pipe(
    v.unknown(),
    v.transform((value) => Number(value))
  );
  const valibotCoercedInput = '42';
  const valibotCoerced =
    await valibotCount['~standard'].validate(valibotCoercedInput);
  assert.equal(valibotCoerced.value, 42);
  assert.equal(typeof valibotCoercedInput, 'string');

  const trimmedInput = '  Ada  ';
  const trimmed = await z.string().trim()['~standard'].validate(trimmedInput);
  assert.equal(trimmed.value, 'Ada');
  assert.equal(trimmedInput, '  Ada  ');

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
};

const assertCompositionAndFiltering = async () => {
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
  const accepted = safeParse(isNonempty, 'Ada');
  assert.deepEqual(accepted, { valid: true, value: 'Ada' });
  assert.deepEqual(safeParse(isNonempty, ''), { valid: false });
  assert.equal(isNonempty('Ada'), true);

  const acceptsCoercedNumber = constraint((value) => {
    const result = z.coerce.number()['~standard'].validate(value);
    if (result instanceof Promise) {
      return false;
    }
    return result.issues === undefined;
  });
  const coercedParse = safeParse(acceptsCoercedNumber, '42');
  assert.deepEqual(coercedParse, { valid: true, value: '42' });

  const discardedInput = '  Ada  ';
  assert.equal(isString(discardedInput), true);
  const discarded = await z
    .string()
    .trim()
    ['~standard'].validate(discardedInput);
  assert.equal(discarded.value, 'Ada');
  assert.equal(discardedInput.toUpperCase(), '  ADA  ');

  const further = await z.coerce.number()['~standard'].validate('42');
  const positive = and(
    isNumberPrimitive,
    constraint((value) => value > 0)
  );
  assert.deepEqual(safeParse(positive, further.value), {
    valid: true,
    value: 42
  });

  const values = ['Ada', '', 1];
  const acceptedValues = values.filter((value) => {
    const result = nonemptySchema['~standard'].validate(value);
    return !(result instanceof Promise) && result.issues === undefined;
  });
  assert.deepEqual(acceptedValues, ['Ada']);
  assert.deepEqual(['Ada', '', 1].filter(isString), ['Ada', '']);
  assert.deepEqual(['Ada', ''].filter(isNonempty), ['Ada']);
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
    assert.equal(pending instanceof Promise, true);
    throw new TypeError('Detected a Promise');
  } catch (error) {
    assert.equal(error instanceof TypeError, true);
  }
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
  process.off('unhandledRejection', onUnhandled);
  await pending.catch(() => undefined);
  assert.equal(unhandled, true);
};

compilePositiveExamples();
compileNegativeExamples();
await assertOutputFirstResults();
await assertTransformationAndMutation();
await assertCompositionAndFiltering();
await assertUnhandledPromiseRejection();
console.log('Runtime Standard Schema examples behaved as documented.');
