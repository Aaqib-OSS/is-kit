import { runInNewContext } from 'node:vm';
import { optionalKey, struct } from '@/core/combinators';
import { isString, isNumber } from '@/core/primitive';
import { optional } from '@/core/nullish';
import type { Schema } from '@/types';

describe('struct', () => {
  const schema = { id: isString, age: isNumber } as const;

  it('accepts a matching plain object', () => {
    const guard = struct(schema);

    expect(guard({ id: 'abc', age: 20 })).toBe(true);
  });

  it('rejects when a required key is missing', () => {
    const guard = struct(schema);

    expect(guard({ id: 'abc' })).toBe(false);
  });

  it('rejects when a value type is wrong', () => {
    const guard = struct(schema);

    expect(guard({ id: 'abc', age: '20' })).toBe(false);
  });

  it('allows extra keys by default', () => {
    const guard = struct(schema);

    expect(guard({ id: 'abc', age: 20, extra: true })).toBe(true);
  });

  it('rejects extra keys when exact: true', () => {
    const guard = struct(schema, { exact: true });

    expect(guard({ id: 'abc', age: 20, extra: true })).toBe(false);
  });

  it('rejects non-plain objects (Array/Date/Map/Set) when using isPlainObject', () => {
    const guard = struct(schema);
    const mixed: Array<[string, string] | [string, number]> = [
      ['id', 'abc'],
      ['age', 20]
    ];
    const entries = mixed.map(([k, v]) => [k, v] as [string, string | number]);

    expect(guard(['abc', 20] as unknown)).toBe(false);
    expect(guard(new Date() as unknown)).toBe(false);

    expect(guard(new Map(entries) as unknown)).toBe(false);
    expect(guard(new Set(['abc', 20]) as unknown)).toBe(false);
  });

  it('rejects class instances', () => {
    class User {
      constructor(
        readonly id: string,
        readonly age: number
      ) {}
    }

    const guard = struct(schema);

    expect(guard(new User('abc', 20))).toBe(false);
  });

  it('accepts null-prototype objects as plain', () => {
    const guard = struct(schema);
    const o = Object.create(null) as Record<string, unknown>;
    o.id = 'abc';
    o.age = 20;

    expect(guard(o)).toBe(true);
  });

  it('does not use inherited properties to satisfy required keys', () => {
    const base = Object.create(null) as Record<string, unknown>;
    base.id = 'abc';
    const input = Object.create(base) as Record<string, unknown>;
    input.age = 20;

    const guard = struct(schema);

    expect(guard(input)).toBe(false);
  });

  it('ignores symbol keys in exact mode', () => {
    const extra = Symbol('extra');
    const input = { id: 'abc', age: 20, [extra]: true };
    const guard = struct(schema, { exact: true });

    expect(guard(input)).toBe(true);
  });

  it('rejects symbol-keyed schemas whose type has been widened', () => {
    const symbolKey = Symbol('symbol-key');
    const schema: Schema = { [symbolKey]: isString };

    expect(() => struct(schema)).toThrow(
      'struct schema fields cannot use symbol keys'
    );
  });

  it('rejects schemas with inherited symbol-keyed fields', () => {
    const symbolKey = Symbol('symbol-key');
    const schema = Object.create({ [symbolKey]: isString }) as Schema;

    expect(() => struct(schema)).toThrow(
      'struct schema fields cannot use symbol keys'
    );
  });

  it('rejects inherited fields on null-prototype schemas', () => {
    const inheritedFields = Object.create(null) as {
      id: typeof isString;
    };
    inheritedFields.id = isString;
    const schema = Object.create(inheritedFields) as typeof inheritedFields;

    expect(() => struct(schema)).toThrow(
      'struct schema fields must be own enumerable string keys'
    );
  });

  it('rejects non-enumerable own schema fields', () => {
    const hiddenSchema = { id: isString };
    Object.defineProperty(hiddenSchema, 'id', { enumerable: false });

    expect(() => struct(hiddenSchema)).toThrow(
      'struct schema fields must be own enumerable string keys'
    );
  });

  it('rejects inherited schema fields', () => {
    const inheritedFields = { id: isString };
    const inheritedSchema = Object.create(
      inheritedFields
    ) as typeof inheritedFields;

    expect(() => struct(inheritedSchema)).toThrow(
      'struct schema fields must be own enumerable string keys'
    );
  });

  it('rejects non-enumerable inherited schema fields', () => {
    class UserSchema {
      get id() {
        return isString;
      }
    }

    expect(() => struct(new UserSchema())).toThrow(
      'struct schema fields must be own enumerable string keys'
    );
  });

  it('accepts class schemas with own enumerable fields', () => {
    class UserSchema {
      id = isString;
    }

    const guard = struct(new UserSchema());

    expect(guard({ id: 'abc' })).toBe(true);
    expect(guard({ id: 123 })).toBe(false);
  });

  it('accepts schemas created in another realm', () => {
    const crossRealmSchema = runInNewContext('({ id: isString })', {
      isString
    }) as { id: typeof isString };
    const guard = struct(crossRealmSchema);

    expect(guard({ id: 'abc' })).toBe(true);
    expect(guard({ id: 123 })).toBe(false);
  });

  it('ignores non-enumerable keys in exact mode', () => {
    const input = { id: 'abc', age: 20 };
    Object.defineProperty(input, 'extra', {
      value: true,
      enumerable: false
    });
    const guard = struct(schema, { exact: true });

    expect(guard(input)).toBe(true);
  });

  describe('required-only exact schemas', () => {
    const guard = struct(schema, { exact: true });

    it.each([
      [true, true],
      [true, false],
      [false, true],
      [false, false]
    ])(
      'preserves exactness with id enumerable=%s and age enumerable=%s',
      (idEnumerable, ageEnumerable) => {
        const input = Object.defineProperties(
          {},
          {
            id: { value: 'abc', enumerable: idEnumerable },
            age: { value: 20, enumerable: ageEnumerable }
          }
        );

        expect(guard(input)).toBe(true);
        // WHY: Extra keys can leave the enumerable count equal to, or even
        // smaller than, the schema count when required fields are hidden.
        Object.defineProperty(input, 'extra', {
          value: true,
          enumerable: true
        });
        expect(guard(input)).toBe(false);
      }
    );

    it('accepts required keys in a different enumeration order', () => {
      expect(guard({ age: 20, id: 'abc' })).toBe(true);
      expect(guard({ extra: true, age: 20, id: 'abc' })).toBe(false);
    });

    it('handles numeric keys in JavaScript enumeration order', () => {
      const numericGuard = struct(
        { label: isString, 2: isNumber, 1: isString },
        { exact: true }
      );

      expect(numericGuard({ 1: 'one', 2: 2, label: 'numbers' })).toBe(true);
      expect(numericGuard({ 1: 'one', 2: 2, label: 'numbers', 3: 3 })).toBe(
        false
      );
    });

    it('checks own required fields on null-prototype objects', () => {
      const input = Object.assign(Object.create(null), { age: 20, id: 'abc' });
      expect(guard(input)).toBe(true);
      delete input.id;
      expect(guard(input)).toBe(false);

      const prototype = Object.assign(Object.create(null), { id: 'abc' });
      const inherited = Object.assign(Object.create(prototype), { age: 20 });
      expect(guard(inherited)).toBe(false);
    });

    it('preserves empty-schema exactness', () => {
      const emptyGuard = struct({}, { exact: true });
      const hidden = Object.defineProperty({}, 'hidden', { value: true });

      expect(emptyGuard({})).toBe(true);
      expect(emptyGuard({ [Symbol('extra')]: true })).toBe(true);
      expect(emptyGuard(hidden)).toBe(true);
      expect(emptyGuard({ extra: true })).toBe(false);
    });

    it('validates all fields before enumerating extra keys', () => {
      const calls: string[] = [];
      const input = new Proxy(
        {
          get id() {
            calls.push('id');
            return 'abc';
          },
          get age() {
            calls.push('age');
            return 20;
          },
          extra: true
        },
        {
          ownKeys(target) {
            calls.push('keys');
            return Reflect.ownKeys(target);
          }
        }
      );

      expect(guard(input)).toBe(false);
      expect(calls).toEqual(['id', 'age', 'keys']);
    });

    it('short-circuits before later getters and key enumeration on failure', () => {
      const laterField = jest.fn(() => {
        throw new Error('later field must not be read');
      });
      const ownKeys = jest.fn(() => {
        throw new Error('keys must not be enumerated');
      });
      const input = new Proxy(
        {
          id: 123,
          get age() {
            return laterField();
          }
        },
        { ownKeys }
      );

      expect(guard(input)).toBe(false);
      expect(laterField).not.toHaveBeenCalled();
      expect(ownKeys).not.toHaveBeenCalled();
    });

    it('preserves exceptions from exact key enumeration', () => {
      const input = new Proxy(
        { id: 'abc', age: 20 },
        {
          ownKeys() {
            throw new Error('enumeration failed');
          }
        }
      );

      expect(() => guard(input)).toThrow('enumeration failed');
    });

    it('preserves validation order when a guard removes an earlier field', () => {
      const input: { id?: string; age: number } = { id: 'abc', age: 20 };
      const mutatingGuard = struct(
        {
          id: isString,
          age: (value: unknown): value is number => {
            delete input.id;
            return isNumber(value);
          }
        },
        { exact: true }
      );

      // WHY: The original implementation validates required fields once, then
      // checks only the remaining enumerable keys. Rechecking id would change
      // the existing behavior for a user guard with side effects.
      expect(mutatingGuard(input)).toBe(true);
      expect(input).toEqual({ age: 20 });
    });

    it('enumerates the object after a getter changes its keys', () => {
      const input = {
        get id() {
          delete input.age;
          input.extra = true;
          return 'abc';
        },
        age: 20 as number | undefined,
        extra: undefined as boolean | undefined
      };
      delete input.extra;
      const getterGuard = struct(
        { age: isNumber, id: isString },
        { exact: true }
      );

      // WHY: Required fields were already validated when the getter replaced
      // age with an extra key. Equal counts must not bypass membership checks.
      expect(getterGuard(input)).toBe(false);
    });

    it('preserves nested exact validation', () => {
      const nestedGuard = struct({ user: guard }, { exact: true });

      expect(nestedGuard({ user: { age: 20, id: 'abc' } })).toBe(true);
      expect(nestedGuard({ user: { id: 'abc', age: 20, extra: true } })).toBe(
        false
      );
      expect(nestedGuard({ user: { id: 'abc', age: 20 }, extra: true })).toBe(
        false
      );
    });
  });

  it('works with nested struct', () => {
    const address = struct({ city: isString, zip: isString } as const);
    const user = struct({ id: isString, age: isNumber, address } as const);

    expect(
      user({
        id: 'x',
        age: 10,
        address: { city: 'Tokyo', zip: '100-0001' }
      })
    ).toBe(true);

    expect(
      user({
        id: 'x',
        age: 10,
        address: { city: 'Tokyo', zip: 1000001 }
      })
    ).toBe(false);
  });

  it('validates nested objects created in another realm', () => {
    const address = runInNewContext('({ city: "Tokyo", zip: "100-0001" })');
    const user = struct({
      address: struct({ city: isString, zip: isString })
    });

    expect(user({ address })).toBe(true);
    expect(
      user({
        address: runInNewContext('({ city: "Tokyo", zip: 1000001 })')
      })
    ).toBe(false);
  });

  it('validates mixed-realm nested object hierarchies', () => {
    const foreignAddress = runInNewContext(
      '({ city: "Tokyo", zip: "100-0001" })'
    );
    const foreignProfile = runInNewContext('({ address })', {
      address: foreignAddress
    });
    const hostHierarchy = { profile: foreignProfile };

    const hostAddress = { city: 'Oslo', zip: '0001' };
    const foreignHierarchy = runInNewContext('({ profile: hostProfile })', {
      hostProfile: { address: hostAddress }
    });

    const guard = struct({
      profile: struct({
        address: struct({ city: isString, zip: isString })
      })
    });

    expect(guard(hostHierarchy)).toBe(true);
    expect(guard(foreignHierarchy)).toBe(true);
  });

  it('allows optional keys to be absent', () => {
    const guard = struct({
      id: isString,
      nickname: optionalKey(isString)
    } as const);

    expect(guard({ id: 'abc' })).toBe(true);
  });

  it('validates optional keys when they are present', () => {
    const guard = struct({
      id: isString,
      nickname: optionalKey(isString)
    } as const);

    expect(guard({ id: 'abc', nickname: 'neo' })).toBe(true);
    expect(guard({ id: 'abc', nickname: 123 })).toBe(false);
  });

  it('treats optional keys as part of the exact schema', () => {
    const guard = struct(
      {
        id: isString,
        nickname: optionalKey(isString)
      } as const,
      { exact: true }
    );

    expect(guard({ id: 'abc' })).toBe(true);
    expect(guard({ id: 'abc', nickname: 'neo' })).toBe(true);
    expect(guard({ id: 'abc', extra: true })).toBe(false);
  });

  it('composes with value-level optional guards when undefined is allowed', () => {
    const guard = struct({
      id: isString,
      nickname: optionalKey(optional(isString))
    } as const);

    expect(guard({ id: 'abc' })).toBe(true);
    expect(guard({ id: 'abc', nickname: 'neo' })).toBe(true);
    expect(guard({ id: 'abc', nickname: undefined })).toBe(true);
    expect(guard({ id: 'abc', nickname: 123 })).toBe(false);
  });

  describe.each([false, true])('optional ownership with exact=%s', (exact) => {
    it('rejects the original inherited toString reproduction', () => {
      expect(struct({ toString: optionalKey(isString) }, { exact })({})).toBe(
        false
      );
    });

    it.each([
      'toString',
      'constructor',
      'valueOf',
      'hasOwnProperty',
      '__proto__'
    ])(
      'rejects inherited %s without calling its guard, even when it would accept',
      (key) => {
        const field = jest.fn((_value: unknown): _value is unknown => true);
        const guard = struct(
          {
            [key]: optionalKey((value: unknown): value is unknown =>
              field(value)
            )
          },
          { exact }
        );
        expect(guard({})).toBe(false);
        expect(field).not.toHaveBeenCalled();
      }
    );

    it('validates own fields and accepts only genuinely absent fields', () => {
      const field = jest.fn(isString);
      const guard = struct(
        {
          toString: optionalKey((value: unknown): value is string =>
            field(value)
          )
        },
        { exact }
      );
      const absent = Object.create(null);
      const hidden = Object.defineProperty({}, 'toString', { value: 'ok' });
      const input = { toString: 'ok' };
      const before = Object.getOwnPropertyDescriptors(input);
      expect(guard(absent)).toBe(true);
      expect(field).not.toHaveBeenCalled();
      expect(guard(input)).toBe(true);
      expect(Object.getOwnPropertyDescriptors(input)).toEqual(before);
      expect(guard(hidden)).toBe(true);
      expect(guard({ toString: 1 })).toBe(false);
      expect(guard({ toString: undefined })).toBe(false);
      expect(
        struct(
          { toString: optionalKey(optional(isString)) },
          { exact }
        )({ toString: undefined })
      ).toBe(true);
    });

    it('rejects cross-realm inherited getters without reading them', () => {
      const input = runInNewContext(`
        Object.defineProperty(Object.prototype, 'inheritedField', {
          get() { throw new Error('inherited getter read'); }
        });
        ({})
      `);
      const field = jest.fn(isString);
      const guard = struct(
        {
          inheritedField: optionalKey((value: unknown): value is string =>
            field(value)
          )
        },
        { exact }
      );
      expect(guard(input)).toBe(false);
      expect(field).not.toHaveBeenCalled();
      expect(guard(runInNewContext('Object.create(null)'))).toBe(true);
      expect(guard(runInNewContext('({ inheritedField: "ok" })'))).toBe(true);
    });

    it('keeps own-property and exact extra-key semantics', () => {
      const guard = struct(
        { required: isString, absent: optionalKey(isString) },
        { exact }
      );
      expect(guard({ required: 'ok' })).toBe(true);
      expect(guard(Object.create({ required: 'ok' }))).toBe(false);
      expect(guard({ required: 'ok', extra: 1 })).toBe(!exact);
      expect(
        guard(Object.defineProperty({ required: 'ok' }, 'extra', { value: 1 }))
      ).toBe(true);
      expect(
        guard(Object.assign({ required: 'ok' }, { [Symbol('extra')]: 1 }))
      ).toBe(true);
      expect(
        guard(Object.assign(Object.create({ other: 1 }), { required: 'ok' }))
      ).toBe(false);
    });

    it('propagates proxy has-trap errors and preserves short-circuiting', () => {
      const has = jest.fn(() => {
        throw new Error('has trap');
      });
      const guard = struct(
        { required: isString, missing: optionalKey(isString) },
        { exact }
      );
      expect(guard(new Proxy({ required: 1 }, { has }))).toBe(false);
      expect(has).not.toHaveBeenCalled();
      expect(() => guard(new Proxy({ required: 'ok' }, { has }))).toThrow(
        'has trap'
      );
    });
  });

  describe.each([false, true])('field traversal with exact=%s', (exact) => {
    it.each([
      [undefined, ['first', 'middle', 'last', 'optionalFirst', 'optionalLast']],
      ['first', ['first']],
      ['middle', ['first', 'middle']],
      ['last', ['first', 'middle', 'last']],
      ['optionalFirst', ['first', 'middle', 'last', 'optionalFirst']],
      [
        'optionalLast',
        ['first', 'middle', 'last', 'optionalFirst', 'optionalLast']
      ]
    ])(
      'short-circuits after %s in required-then-optional order',
      (failed, visited) => {
        const trace: string[] = [];
        const field =
          (name: string) =>
          (value: unknown): value is number => {
            trace.push(`guard:${name}`);
            return isNumber(value);
          };
        const guard = struct(
          {
            optionalFirst: optionalKey(field('optionalFirst')),
            first: field('first'),
            middle: field('middle'),
            optionalLast: optionalKey(field('optionalLast')),
            last: field('last')
          },
          { exact }
        );
        const input: Record<string, unknown> = {};
        for (const key of [
          'first',
          'middle',
          'last',
          'optionalFirst',
          'optionalLast'
        ]) {
          Object.defineProperty(input, key, {
            enumerable: true,
            get() {
              trace.push(`get:${key}`);
              return key === failed ? 'invalid' : 1;
            }
          });
        }

        expect(guard(input)).toBe(failed === undefined);
        expect(trace).toEqual(
          visited.map((key) => [`get:${key}`, `guard:${key}`]).flat()
        );
      }
    );

    it('rejects inherited required fields without reading them or calling their guard', () => {
      const inheritedValue = jest.fn(() => 1);
      const inheritedGuard = jest.fn(isNumber);
      const prototype = Object.defineProperty(Object.create(null), 'required', {
        get: inheritedValue
      });
      const guard = struct(
        {
          required: (value: unknown): value is number => inheritedGuard(value)
        },
        { exact }
      );

      expect(guard(Object.create(prototype))).toBe(false);
      expect(inheritedValue).not.toHaveBeenCalled();
      expect(inheritedGuard).not.toHaveBeenCalled();
    });

    it('skips absent fields and validates hidden own fields on plain objects', () => {
      const inheritedValue = jest.fn(() => 'invalid');
      const optionalGuard = jest.fn(isNumber);
      const prototype = Object.defineProperty(Object.create(null), 'optional', {
        get: inheritedValue
      });
      const guard = struct(
        {
          optional: optionalKey((value: unknown): value is number =>
            optionalGuard(value)
          )
        },
        { exact }
      );

      expect(guard({})).toBe(true);
      expect(guard(Object.create(prototype))).toBe(false);
      expect(inheritedValue).not.toHaveBeenCalled();
      expect(optionalGuard).not.toHaveBeenCalled();
      expect(guard(Object.defineProperty({}, 'optional', { value: 1 }))).toBe(
        true
      );
      expect(
        guard(Object.defineProperty({}, 'optional', { value: 'invalid' }))
      ).toBe(false);
      expect(optionalGuard.mock.calls).toEqual([[1], ['invalid']]);
    });

    it('calls required and optional guards without a receiver', () => {
      const receivers: unknown[] = [];
      function field(this: unknown, value: unknown): value is number {
        receivers.push(this);
        return isNumber(value);
      }
      const guard = struct(
        { required: field, optional: optionalKey(field) },
        { exact }
      );

      expect(guard({ required: 1, optional: 2 })).toBe(true);
      expect(receivers).toEqual([undefined, undefined]);
    });

    it('checks optional ownership after earlier guards mutate the input', () => {
      const input: { first?: number; last?: number } = { first: 1 };
      const lastGuard = jest.fn(isNumber);
      const guard = struct(
        {
          first: optionalKey((value: unknown): value is number => {
            delete input.first;
            input.last = 2;
            return isNumber(value);
          }),
          last: optionalKey((value: unknown): value is number =>
            lastGuard(value)
          )
        },
        { exact }
      );

      expect(guard(input)).toBe(true);
      expect(input).toEqual({ last: 2 });
      expect(lastGuard.mock.calls).toEqual([[2]]);
    });

    it('propagates optional guard exceptions before later reads', () => {
      const laterValue = jest.fn(() => 2);
      const guard = struct(
        {
          first: optionalKey((_value: unknown): _value is never => {
            throw new Error('optional guard failed');
          }),
          last: optionalKey(isNumber)
        },
        { exact }
      );

      expect(() =>
        guard({
          first: 1,
          get last() {
            return laterValue();
          }
        })
      ).toThrow('optional guard failed');
      expect(laterValue).not.toHaveBeenCalled();
    });
  });

  describe.each([false, true])(
    'required guard exceptions with exact=%s',
    (exact) => {
      it.each([
        ['required-only', false],
        ['mixed required and optional', true]
      ])(
        'propagates the thrown error unchanged in a %s schema',
        (_name, mixed) => {
          const error = new Error('required guard failed');
          const selected = { id: 1 };
          const trace: string[] = [];
          const field =
            (name: string) =>
            (value: unknown): value is number => {
              trace.push(`guard:${name}`);
              return isNumber(value);
            };
          const throwingGuard = jest.fn((_value: unknown): _value is never => {
            trace.push('guard:second');
            throw error;
          });
          const guard = struct(
            {
              ...(mixed ? { nickname: optionalKey(field('nickname')) } : {}),
              first: field('first'),
              second: throwingGuard,
              third: field('third')
            },
            { exact }
          );
          const input: Record<string, unknown> = {};
          for (const [key, value] of [
            ['nickname', 0],
            ['first', 1],
            ['second', selected],
            ['third', 3]
          ] as const) {
            Object.defineProperty(input, key, {
              enumerable: true,
              get() {
                trace.push(`get:${key}`);
                return value;
              }
            });
          }

          let thrown: unknown;
          try {
            guard(input);
          } catch (caught) {
            thrown = caught;
          }

          expect(thrown).toBe(error);
          expect(throwingGuard).toHaveBeenCalledTimes(1);
          expect(throwingGuard.mock.calls[0][0]).toBe(selected);
          expect(trace).toEqual([
            'get:first',
            'guard:first',
            'get:second',
            'guard:second'
          ]);
        }
      );
    }
  );

  describe.each([false, true])(
    'conditional optionalKey fields with exact=%s',
    (exact) => {
      const makeGuard = (optionalMode: boolean) =>
        struct(
          {
            tag: optionalMode ? optionalKey(isString) : isString
          },
          { exact }
        );

      it.each([
        {
          mode: 'optional',
          optionalMode: true,
          missing: true,
          valid: true,
          undefinedValue: false,
          invalid: false
        },
        {
          mode: 'required',
          optionalMode: false,
          missing: false,
          valid: true,
          undefinedValue: false,
          invalid: false
        }
      ] as const)(
        'preserves $mode runtime acceptance',
        ({ optionalMode, missing, valid, undefinedValue, invalid }) => {
          const guard = makeGuard(optionalMode);

          expect(guard({})).toBe(missing);
          expect(guard({ tag: 'ok' })).toBe(valid);
          expect(guard({ tag: undefined })).toBe(undefinedValue);
          expect(guard({ tag: 1 })).toBe(invalid);
        }
      );

      it('preserves mixed value-type acceptance for each selected mode', () => {
        const makeMixed = (optionalMode: boolean) =>
          struct(
            {
              tag: optionalMode ? optionalKey(isString) : isNumber
            },
            { exact }
          );

        expect(makeMixed(true)({})).toBe(true);
        expect(makeMixed(true)({ tag: 'ok' })).toBe(true);
        expect(makeMixed(true)({ tag: 1 })).toBe(false);
        expect(makeMixed(true)({ tag: undefined })).toBe(false);

        expect(makeMixed(false)({})).toBe(false);
        expect(makeMixed(false)({ tag: 1 })).toBe(true);
        expect(makeMixed(false)({ tag: 'ok' })).toBe(false);
        expect(makeMixed(false)({ tag: undefined })).toBe(false);
      });

      it('preserves independent and shared conditional fields', () => {
        const independent = (leftOptional: boolean, rightOptional: boolean) =>
          struct(
            {
              left: leftOptional ? optionalKey(isString) : isString,
              right: rightOptional ? optionalKey(isNumber) : isNumber
            },
            { exact }
          );
        const shared = (optionalMode: boolean) =>
          struct(
            {
              left: optionalMode ? optionalKey(isString) : isString,
              right: optionalMode ? optionalKey(isNumber) : isNumber
            },
            { exact }
          );

        expect(independent(true, false)({ right: 1 })).toBe(true);
        expect(independent(true, false)({})).toBe(false);
        expect(independent(false, true)({ left: 'ok' })).toBe(true);
        expect(independent(false, true)({ left: 'ok', right: 1 })).toBe(true);
        expect(shared(true)({})).toBe(true);
        expect(shared(true)({ left: 'ok', right: 1 })).toBe(true);
        expect(shared(false)({})).toBe(false);
        expect(shared(false)({ left: 'ok', right: 1 })).toBe(true);
      });

      it('preserves nested conditional field acceptance', () => {
        const makeNested = (optionalMode: boolean) =>
          struct(
            {
              inner: optionalMode
                ? optionalKey(struct({ tag: isString }))
                : struct({ tag: isString })
            },
            { exact }
          );

        expect(makeNested(true)({})).toBe(true);
        expect(makeNested(true)({ inner: { tag: 'ok' } })).toBe(true);
        expect(makeNested(true)({ inner: {} })).toBe(false);
        expect(makeNested(false)({})).toBe(false);
        expect(makeNested(false)({ inner: { tag: 'ok' } })).toBe(true);
      });

      it('preserves optional, optionalKey, and optionalKey(optional) distinctions', () => {
        const valueOptional = struct({ tag: optional(isString) }, { exact });
        const keyOptional = struct({ tag: optionalKey(isString) }, { exact });
        const keyAndValue = struct(
          { tag: optionalKey(optional(isString)) },
          { exact }
        );

        expect(valueOptional({})).toBe(false);
        expect(valueOptional({ tag: undefined })).toBe(true);
        expect(valueOptional({ tag: 'ok' })).toBe(true);
        expect(keyOptional({})).toBe(true);
        expect(keyOptional({ tag: undefined })).toBe(false);
        expect(keyOptional({ tag: 'ok' })).toBe(true);
        expect(keyAndValue({})).toBe(true);
        expect(keyAndValue({ tag: undefined })).toBe(true);
        expect(keyAndValue({ tag: 'ok' })).toBe(true);
      });

      it('preserves extra-key rejection in exact mode', () => {
        const guard = makeGuard(true);

        expect(guard({ extra: true })).toBe(!exact);
        expect(guard({ tag: 'ok', extra: true })).toBe(!exact);
      });
    }
  );
});
