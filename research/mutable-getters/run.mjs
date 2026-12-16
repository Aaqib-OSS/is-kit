#!/usr/bin/env node
/**
 * Reproducible matrix for #535 against dist/.
 * Investigation only: records current behavior; does not change runtime.
 * @see ./report.md
 * @see https://github.com/necoz-oss/is-kit/issues/535
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);

/** @type {typeof import('is-kit')} */
const { arrayOf, isNumber, isString, recordOf, struct, tupleOf, typedStruct } =
  await import(join(root, 'dist/index.mjs'));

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
 * @param {() => void} fn
 * @returns {{ ok?: boolean, threw?: string }}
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

// ---------------------------------------------------------------------------
// Issue #535 originals + cross-API unstable accessors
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
  record('struct: getter deletes earlier field (#535-2)', {
    ...result,
    laterHasId: Object.hasOwn(payload, 'id'),
    expectedOk: true,
    expectedLaterHasId: false
  });
}

{
  const payload = {
    get name() {
      Reflect.deleteProperty(this, 'id');
      return 'Alice';
    },
    id: 'valid'
  };
  const result = invoke(() =>
    struct({ name: isString, id: isString })(payload)
  );
  record('struct: getter deletes upcoming field', {
    ...result,
    expectedOk: false
  });
}

{
  let count = 0;
  const input = {
    get id() {
      return count++ === 0 ? 'valid' : 42;
    }
  };
  const result = invoke(() => typedStruct()({ id: isString })(input));
  record('typedStruct: unstable getter', {
    ...result,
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
  const result = invoke(() => recordOf(isString, isString)(input));
  record('recordOf: unstable getter', {
    ...result,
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
  const result = invoke(() => arrayOf(isString)(input));
  record('arrayOf: unstable index getter', {
    ...result,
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
  const result = invoke(() => tupleOf(isString)(input));
  record('tupleOf: unstable index getter', {
    ...result,
    later: input[0],
    expectedOk: true,
    expectedLater: 42
  });
}

// ---------------------------------------------------------------------------
// Mutation during validation
// ---------------------------------------------------------------------------

{
  const input = ['a', 'b'];
  Object.defineProperty(input, '1', {
    configurable: true,
    enumerable: true,
    get() {
      input[0] = 99;
      return 'b';
    }
  });
  const result = invoke(() => arrayOf(isString)(input));
  record('arrayOf: mutate earlier index during later read', {
    ...result,
    later0: input[0],
    expectedOk: true,
    expectedLater0: 99
  });
}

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
  const result = invoke(() => arrayOf(isString)(input));
  record('arrayOf: shrink length during first index read', {
    ...result,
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
  const result = invoke(() => arrayOf(isString)(input));
  record('arrayOf: grow length during first index read', {
    ...result,
    laterLength: input.length,
    expectedOk: true,
    expectedLaterLength: 3
  });
}

{
  const input = ['a', 'b', 'c'];
  Object.defineProperty(input, '0', {
    configurable: true,
    enumerable: true,
    get() {
      delete input[2];
      return 'a';
    }
  });
  const result = invoke(() => arrayOf(isString)(input));
  record('arrayOf: delete later element during first index read', {
    ...result,
    has2: Object.hasOwn(input, '2'),
    expectedOk: false,
    expectedHas2: false
  });
}

{
  const input = ['a', 'b'];
  Object.defineProperty(input, '0', {
    configurable: true,
    enumerable: true,
    get() {
      input.length = 0;
      return 'a';
    }
  });
  const result = invoke(() => tupleOf(isString, isString)(input));
  record('tupleOf: shrink length after length check', {
    ...result,
    laterLength: input.length,
    expectedOk: false,
    expectedLaterLength: 0
  });
}

{
  const obj = {
    a: 'x',
    get b() {
      Reflect.deleteProperty(this, 'a');
      return 'y';
    }
  };
  const result = invoke(() => recordOf(isString, isString)(obj));
  record('recordOf: getter deletes earlier key mid-pass', {
    ...result,
    laterHasA: Object.hasOwn(obj, 'a'),
    expectedOk: true,
    expectedLaterHasA: false
  });
}

// ---------------------------------------------------------------------------
// Nested getters mutating parent / sibling
// ---------------------------------------------------------------------------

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
  const result = invoke(() =>
    struct({
      id: isString,
      nested: struct({ label: isString })
    })(parent)
  );
  record('struct nested: child getter mutates validated sibling', {
    ...result,
    laterId: parent.id,
    expectedOk: true,
    expectedLaterId: 42
  });
}

{
  const parent = {
    nested: {
      get label() {
        Reflect.deleteProperty(parent, 'id');
        return 'x';
      }
    },
    id: 'ok'
  };
  const result = invoke(() =>
    struct({
      nested: struct({ label: isString }),
      id: isString
    })(parent)
  );
  record('struct nested: child getter deletes upcoming parent field', {
    ...result,
    laterHasId: Object.hasOwn(parent, 'id'),
    expectedOk: false,
    expectedLaterHasId: false
  });
}

// ---------------------------------------------------------------------------
// Throwing getters
// ---------------------------------------------------------------------------

{
  const input = {
    get id() {
      throw new Error('boom');
    }
  };
  const result = invoke(() => struct({ id: isString })(input));
  record('struct: throwing getter', {
    ...result,
    expectedThrew: 'boom'
  });
}

{
  const input = {
    id: 'ok',
    get name() {
      throw new Error('boom');
    }
  };
  const result = invoke(() => struct({ id: isString, name: isString })(input));
  record('struct: throwing getter after earlier field passes', {
    ...result,
    expectedThrew: 'boom'
  });
}

{
  const input = ['a', 'b'];
  Object.defineProperty(input, '1', {
    configurable: true,
    enumerable: true,
    get() {
      throw new Error('idx boom');
    }
  });
  const result = invoke(() => arrayOf(isString)(input));
  record('arrayOf: throwing index getter', {
    ...result,
    expectedThrew: 'idx boom'
  });
}

// ---------------------------------------------------------------------------
// Proxy traps
// ---------------------------------------------------------------------------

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
  const result = invoke(() => struct({ id: isString })(input));
  record('struct Proxy: unstable get trap', {
    ...result,
    later: input.id,
    expectedOk: true,
    expectedLater: 42
  });
}

{
  const target = { id: 'valid', name: 'Alice' };
  const input = new Proxy(target, {
    get(object, property, receiver) {
      if (property === 'name') Reflect.deleteProperty(object, 'id');
      return Reflect.get(object, property, receiver);
    }
  });
  const result = invoke(() => struct({ id: isString, name: isString })(input));
  record('struct Proxy: get trap deletes earlier key', {
    ...result,
    laterHasId: Object.hasOwn(target, 'id'),
    expectedOk: true,
    expectedLaterHasId: false
  });
}

// ---------------------------------------------------------------------------
// After validation (ordinary mutability)
// ---------------------------------------------------------------------------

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
  const input = ['a', 'b'];
  const result = invoke(() => arrayOf(isString)(input));
  input[0] = 99;
  record('arrayOf: post-validation index assignment', {
    ...result,
    later0: input[0],
    expectedOk: true,
    expectedLater0: 99
  });
}

{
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
  const result = invoke(() =>
    struct({ id: isString, age: isNumber }, { exact: true })(target)
  );
  record('struct exact: getter replaces keys before enumeration', {
    ...result,
    expectedOk: false
  });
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
  if ('expectedLaterHasA' in entry) {
    checks.push(entry.laterHasA === entry.expectedLaterHasA);
  }
  if ('expectedLater0' in entry) {
    checks.push(Object.is(entry.later0, entry.expectedLater0));
  }
  if ('expectedLaterId' in entry) {
    checks.push(Object.is(entry.laterId, entry.expectedLaterId));
  }
  if ('expectedLaterLength' in entry) {
    checks.push(entry.laterLength === entry.expectedLaterLength);
  }
  if ('expectedHas2' in entry) {
    checks.push(entry.has2 === entry.expectedHas2);
  }

  const pass = checks.length > 0 && checks.every(Boolean);
  if (!pass) failed += 1;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${entry.name}`);
  console.log(`  ${JSON.stringify(entry)}`);
}

console.log(
  `\n${cases.length - failed}/${cases.length} scenarios matched the documented snapshot contract.`
);
console.log(`package: ${require(join(root, 'package.json')).version}`);
console.log(`node: ${process.version}`);

if (failed > 0) process.exitCode = 1;
