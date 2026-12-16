#!/usr/bin/env node
/**
 * Reproduces mutable-getter and validation-time mutation cases against dist/.
 * @see ./report.md
 * @see https://github.com/necoz-oss/is-kit/issues/535
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);

/** @type {typeof import('is-kit')} */
const { arrayOf, isString, recordOf, struct, tupleOf, typedStruct } =
  await import(join(root, 'dist/index.mjs'));

const cases = [];

const record = (name, details) => {
  cases.push({ name, ...details });
};

{
  let count = 0;
  const input = {
    get id() {
      return count++ === 0 ? 'valid' : 42;
    }
  };
  const ok = struct({ id: isString })(input);
  record('struct: unstable getter', {
    accepted: ok,
    later: input.id,
    expectedAccepted: true,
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
  const ok = struct({ id: isString, name: isString })(payload);
  record('struct: delete earlier field from getter', {
    accepted: ok,
    laterHasId: Object.hasOwn(payload, 'id'),
    expectedAccepted: true,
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
  const ok = struct({ name: isString, id: isString })(payload);
  record('struct: delete upcoming field from earlier getter', {
    accepted: ok,
    expectedAccepted: false
  });
}

{
  let count = 0;
  const input = {
    get id() {
      return count++ === 0 ? 'valid' : 42;
    }
  };
  const ok = typedStruct()({ id: isString })(input);
  record('typedStruct: unstable getter', {
    accepted: ok,
    later: input.id,
    expectedAccepted: true,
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
  const ok = recordOf(isString, isString)(input);
  record('recordOf: unstable getter', {
    accepted: ok,
    later: input.id,
    expectedAccepted: true,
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
  const ok = arrayOf(isString)(input);
  record('arrayOf: unstable index getter', {
    accepted: ok,
    later: input[0],
    expectedAccepted: true,
    expectedLater: 42
  });
}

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
  const ok = arrayOf(isString)(input);
  record('arrayOf: mutate earlier index during later read', {
    accepted: ok,
    later0: input[0],
    expectedAccepted: true,
    expectedLater0: 99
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
  const ok = tupleOf(isString)(input);
  record('tupleOf: unstable index getter', {
    accepted: ok,
    later: input[0],
    expectedAccepted: true,
    expectedLater: 42
  });
}

{
  const input = { id: 'valid' };
  const ok = struct({ id: isString })(input);
  input.id = 42;
  record('struct: post-validation plain mutation', {
    accepted: ok,
    later: input.id,
    expectedAccepted: true,
    expectedLater: 42
  });
}

let failed = 0;
for (const entry of cases) {
  const checks = [];
  if ('expectedAccepted' in entry) {
    checks.push(entry.accepted === entry.expectedAccepted);
  }
  if ('expectedLater' in entry) {
    checks.push(Object.is(entry.later, entry.expectedLater));
  }
  if ('expectedLaterHasId' in entry) {
    checks.push(entry.laterHasId === entry.expectedLaterHasId);
  }
  if ('expectedLater0' in entry) {
    checks.push(Object.is(entry.later0, entry.expectedLater0));
  }
  const pass = checks.every(Boolean);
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
