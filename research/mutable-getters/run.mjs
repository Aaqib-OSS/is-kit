#!/usr/bin/env node
/**
 * Characterization matrix for #535 against dist/.
 * Records current behavior. Does not define SemVer guarantees for hostile inputs.
 * @see ./report.md
 * @see https://github.com/necoz-oss/is-kit/issues/535
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);

/** @type {typeof import('is-kit')} */
const {
  arrayOf,
  isNumber,
  isString,
  optionalKey,
  recordOf,
  struct,
  tupleOf,
  typedStruct
} = await import(join(root, 'dist/index.mjs'));

/** @type {Array<Record<string, unknown>>} */
const cases = [];

/**
 * @param {string} name
 * @param {Record<string, unknown>} details
 */
const record = (name, details) => {
  cases.push({ name, ...details });
};

/**
 * @param {() => unknown} fn
 * @returns {{ ok?: unknown, threw?: string }}
 */
const invoke = (fn) => {
  try {
    return { ok: fn() };
  } catch (error) {
    return {
      threw: error instanceof Error ? error.message : String(error)
    };
  }
};

/**
 * Mirrors everyBrandedArrayValue with an abort budget so CI cannot hang.
 * @param {unknown[]} values
 * @param {(value: unknown) => boolean} predicate
 * @param {number} maxLengthReads
 */
const observeArrayLoop = (values, predicate, maxLengthReads) => {
  let lengthReads = 0;
  let index = 0;
  /** @type {'pass' | 'fail' | 'aborted'} */
  let outcome = 'pass';

  const readLength = () => {
    lengthReads += 1;
    return values.length;
  };

  while (index < readLength()) {
    if (lengthReads > maxLengthReads) {
      outcome = 'aborted';
      break;
    }
    if (!predicate(values[index])) {
      outcome = 'fail';
      break;
    }
    index += 1;
  }

  return { outcome, lengthReads, index, length: values.length };
};

// ---------------------------------------------------------------------------
// Issue reproductions
// ---------------------------------------------------------------------------

{
  let count = 0;
  const input = {
    get id() {
      return count++ === 0 ? 'valid' : 42;
    }
  };
  const result = invoke(() => struct({ id: isString })(input));
  record('struct: unstable getter (#535-1)', {
    ...result,
    later: input.id,
    expectedOk: true,
    expectedLater: 42
  });
}

{
  const payload = {
    id: 'valid',
    get name() {
      Reflect.deleteProperty(this, 'id');
      return 'Alice';
    }
  };
  const result = invoke(() =>
    struct({ id: isString, name: isString })(payload)
  );
  record('struct: getter deletes earlier field (#535-2, current)', {
    ...result,
    laterHasId: Object.hasOwn(payload, 'id'),
    expectedOk: true,
    expectedLaterHasId: false
  });
}

{
  let count = 0;
  const input = {
    get id() {
      return count++ === 0 ? 'valid' : 42;
    }
  };
  record('typedStruct: unstable getter', {
    ...invoke(() => typedStruct()({ id: isString })(input)),
    later: input.id,
    expectedOk: true,
    expectedLater: 42
  });
}

{
  let count = 0;
  const input = {
    get id() {
      return count++ === 0 ? 'valid' : 42;
    }
  };
  record('recordOf: unstable getter', {
    ...invoke(() => recordOf(isString, isString)(input)),
    later: input.id,
    expectedOk: true,
    expectedLater: 42
  });
}

{
  let count = 0;
  const input = ['x'];
  Object.defineProperty(input, '0', {
    configurable: true,
    enumerable: true,
    get() {
      return count++ === 0 ? 'valid' : 42;
    }
  });
  record('arrayOf: unstable index getter', {
    ...invoke(() => arrayOf(isString)(input)),
    later: input[0],
    expectedOk: true,
    expectedLater: 42
  });
}

{
  let count = 0;
  const input = ['x'];
  Object.defineProperty(input, '0', {
    configurable: true,
    enumerable: true,
    get() {
      return count++ === 0 ? 'valid' : 42;
    }
  });
  record('tupleOf: unstable index getter', {
    ...invoke(() => tupleOf(isString)(input)),
    later: input[0],
    expectedOk: true,
    expectedLater: 42
  });
}

// ---------------------------------------------------------------------------
// Evaluation-order characterization (not a public contract)
// ---------------------------------------------------------------------------

{
  const calls = [];
  const guard = struct({
    2: (value) => {
      calls.push('2');
      return typeof value === 'string';
    },
    name: (value) => {
      calls.push('name');
      return typeof value === 'string';
    },
    1: (value) => {
      calls.push('1');
      return typeof value === 'string';
    }
  });
  guard({ 1: 'a', 2: 'b', name: 'c' });
  record('struct: integer-like schema keys use JS enumeration order', {
    ok: true,
    calls: calls.join(','),
    expectedCalls: '1,2,name'
  });
}

{
  const calls = [];
  const guard = struct({
    opt: optionalKey((value) => {
      calls.push('opt');
      return typeof value === 'string';
    }),
    req: (value) => {
      calls.push('req');
      return typeof value === 'string';
    }
  });
  guard({ req: 'a', opt: 'b' });
  record('struct: required fields are checked before optional fields', {
    ok: true,
    calls: calls.join(','),
    expectedCalls: 'req,opt'
  });
}

// ---------------------------------------------------------------------------
// Mutation / nested / throw / Proxy characterization
// ---------------------------------------------------------------------------

{
  const input = ['a', 'b', 'c'];
  Object.defineProperty(input, '0', {
    configurable: true,
    enumerable: true,
    get() {
      input.length = 1;
      return 'a';
    }
  });
  record('arrayOf: shrink length during iteration (current)', {
    ...invoke(() => arrayOf(isString)(input)),
    laterLength: input.length,
    expectedOk: true,
    expectedLaterLength: 1
  });
}

{
  const input = ['a', 'b'];
  Object.defineProperty(input, '0', {
    configurable: true,
    enumerable: true,
    get() {
      input.push('c');
      return 'a';
    }
  });
  record('arrayOf: grow length during iteration (current)', {
    ...invoke(() => arrayOf(isString)(input)),
    laterLength: input.length,
    expectedOk: true,
    expectedLaterLength: 3
  });
}

{
  const parent = {
    id: 'ok',
    nested: {
      get label() {
        parent.id = 42;
        return 'x';
      }
    }
  };
  record('struct nested: child getter mutates validated sibling (current)', {
    ...invoke(() =>
      struct({
        id: isString,
        nested: struct({ label: isString })
      })(parent)
    ),
    laterId: parent.id,
    expectedOk: true,
    expectedLaterId: 42
  });
}

{
  const input = {
    id: 'ok',
    get name() {
      throw new Error('boom');
    }
  };
  record('struct: throwing getter propagates', {
    ...invoke(() => struct({ id: isString, name: isString })(input)),
    expectedThrew: 'boom'
  });
}

{
  let count = 0;
  const input = new Proxy(
    { id: 'seed' },
    {
      get(target, property, receiver) {
        if (property === 'id') return count++ === 0 ? 'valid' : 42;
        return Reflect.get(target, property, receiver);
      }
    }
  );
  record('struct Proxy: unstable get trap (current)', {
    ...invoke(() => struct({ id: isString })(input)),
    later: input.id,
    expectedOk: true,
    expectedLater: 42
  });
}

{
  const input = { id: 'valid' };
  const result = invoke(() => struct({ id: isString })(input));
  input.id = 42;
  record('struct: post-validation plain mutation', {
    ...result,
    later: input.id,
    expectedOk: true,
    expectedLater: 42
  });
}

{
  record('struct exact: getter replaces keys before enumeration (current)', {
    ...invoke(() => {
      const target = { id: 'abc', age: 20 };
      Object.defineProperty(target, 'id', {
        configurable: true,
        enumerable: true,
        get() {
          Reflect.deleteProperty(target, 'age');
          target.extra = true;
          return 'abc';
        }
      });
      return struct({ id: isString, age: isNumber }, { exact: true })(target);
    }),
    expectedOk: false
  });
}

// ---------------------------------------------------------------------------
// arrayOf termination / availability (bounded only)
// ---------------------------------------------------------------------------

{
  const MAX_PUSHES = 32;
  let pushes = 0;
  const target = ['seed'];
  const input = new Proxy(target, {
    get(object, property, receiver) {
      if (property === 'length') return Reflect.get(object, property, receiver);
      if (
        typeof property === 'string' &&
        property === String(Number.parseInt(property, 10))
      ) {
        if (pushes < MAX_PUSHES) {
          pushes += 1;
          object.push('x');
        }
        return 'ok';
      }
      return Reflect.get(object, property, receiver);
    }
  });
  const result = invoke(() => arrayOf(isString)(input));
  record('arrayOf: bounded element-get growth terminates', {
    ...result,
    pushes,
    laterLength: target.length,
    expectedOk: true,
    expectedPushes: MAX_PUSHES
  });
}

{
  const MAX_LENGTH_READS = 48;
  const target = ['a'];
  const input = new Proxy(target, {
    get(object, property, receiver) {
      if (property === 'length') {
        // Unbounded append on every length read: would hang real arrayOf.
        object.push('z');
        return Reflect.get(object, property, receiver);
      }
      return Reflect.get(object, property, receiver);
    }
  });
  const observed = observeArrayLoop(input, isString, MAX_LENGTH_READS);
  record('arrayOf loop: unbounded length trap aborts under read budget', {
    ok: true,
    outcome: observed.outcome,
    lengthReads: observed.lengthReads,
    expectedOutcome: 'aborted'
  });
}

// ---------------------------------------------------------------------------
// Predicate vs result-carrying adapters
// ---------------------------------------------------------------------------

{
  const input = { id: 'valid' };
  const passed = struct({ id: isString })(input);
  record('predicate returns boolean without cloning input', {
    ok: true,
    passed,
    expectedPassed: true
  });
  void input;
}

// ---------------------------------------------------------------------------
// Evaluate expectations
// ---------------------------------------------------------------------------

let failed = 0;
for (const entry of cases) {
  /** @type {boolean[]} */
  const checks = [];
  if ('expectedOk' in entry) {
    checks.push(entry.ok === entry.expectedOk && entry.threw === undefined);
  }
  if ('expectedThrew' in entry) {
    checks.push(entry.threw === entry.expectedThrew);
  }
  if ('expectedLater' in entry) {
    checks.push(Object.is(entry.later, entry.expectedLater));
  }
  if ('expectedLaterHasId' in entry) {
    checks.push(entry.laterHasId === entry.expectedLaterHasId);
  }
  if ('expectedLaterId' in entry) {
    checks.push(Object.is(entry.laterId, entry.expectedLaterId));
  }
  if ('expectedLaterLength' in entry) {
    checks.push(entry.laterLength === entry.expectedLaterLength);
  }
  if ('expectedCalls' in entry) {
    checks.push(entry.calls === entry.expectedCalls);
  }
  if ('expectedPushes' in entry) {
    checks.push(entry.pushes === entry.expectedPushes);
  }
  if ('expectedOutcome' in entry) {
    checks.push(entry.outcome === entry.expectedOutcome);
  }
  if ('expectedPassed' in entry) {
    checks.push(entry.passed === entry.expectedPassed);
  }

  const pass = checks.length > 0 && checks.every(Boolean);
  if (!pass) failed += 1;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${entry.name}`);
  console.log(`  ${JSON.stringify(entry)}`);
}

console.log(
  `\n${cases.length - failed}/${cases.length} characterization scenarios matched.`
);
console.log(`package: ${require(join(root, 'package.json')).version}`);
console.log(`node: ${process.version}`);

if (failed > 0) process.exitCode = 1;
