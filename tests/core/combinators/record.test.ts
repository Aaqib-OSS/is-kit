import { recordOf } from '@/core/combinators';
import { isString, isNumber } from '@/core/primitive';

describe('recordOf (key/value guards)', () => {
  const isABKey = (k: unknown): k is 'a' | 'b' =>
    typeof k === 'string' && (k === 'a' || k === 'b');

  const isNumericStringKey = (k: unknown): k is `${number}` =>
    typeof k === 'string' && /^\d+$/.test(k);

  it('accepts an empty plain object (vacuous truth)', () => {
    const guard = recordOf(isString, isNumber);
    expect(guard({})).toBe(true);
  });

  it('rejects objects inheriting fields from a custom null-prototype parent', () => {
    const parent = Object.create(null);
    parent.inherited = 'value';
    const value = Object.create(parent);
    value.own = 1;

    expect(recordOf(isString, isNumber)(value)).toBe(false);
  });

  it('validates all keys as string and all values as number', () => {
    const guard = recordOf(isString, isNumber);
    expect(guard({ a: 1, b: 2 })).toBe(true);
  });

  it('rejects when some value fails the value predicate', () => {
    const guard = recordOf(isString, isNumber);
    expect(guard({ a: 1, b: '2' })).toBe(false);
  });

  it('Object.keys treats numeric literal keys as strings', () => {
    const guard = recordOf(isString, isNumber);

    expect(guard({ 1: 1, 2: 2 })).toBe(true);
  });

  it('can reject numeric-string keys with a stricter key guard', () => {
    const isAlphaKey = (k: unknown): k is string =>
      typeof k === 'string' && /^[A-Za-z]+$/.test(k);

    const guard = recordOf(isAlphaKey, isNumber);

    expect(guard({ a: 1, b: 2 })).toBe(true);
    expect(guard({ 1: 1, 2: 2 } as any)).toBe(false);
  });

  it('can restrict keys to a specific union of string literals', () => {
    const guard = recordOf(isABKey, isNumber);

    expect(guard({ a: 1 })).toBe(true);
    expect(guard({ a: 1, b: 2 })).toBe(true);
    expect(guard({ a: 1, c: 3 } as Record<string, number>)).toBe(false);
    expect(guard({ c: 3 } as Record<string, number>)).toBe(false);
  });

  it('can require numeric-string keys (e.g., "0", "1", ...)', () => {
    const guard = recordOf(isNumericStringKey, isNumber);

    expect(guard({ '0': 1, '1': 2 })).toBe(true);
    expect(guard({ '0': 1, x: 2 } as Record<string, number>)).toBe(false);
  });

  it('ignores symbol keys (Object.keys does not include symbols)', () => {
    const sym = Symbol('k');
    const obj: any = { a: 1 };
    obj[sym] = 'not-checked';

    const guard = recordOf(isString, isNumber);

    expect(guard(obj)).toBe(true);
  });

  it('rejects a non-enumerable property whose value fails the value guard', () => {
    const obj: Record<string, unknown> = {};
    Object.defineProperty(obj, 'x', {
      value: 'not a number',
      enumerable: false
    });

    const guard = recordOf(isString, isNumber);

    // Regression: the guard used to pass here because Object.keys skips
    // non-enumerable properties, yet the narrowed type allowed reading x.
    expect(guard(obj)).toBe(false);
    expect(Object.keys(obj)).toEqual([]);
  });

  it('rejects a non-enumerable property whose key fails the key guard', () => {
    const obj: Record<string, unknown> = { a: 1 };
    Object.defineProperty(obj, 'c', {
      value: 3,
      enumerable: false
    });

    expect(recordOf(isABKey, isNumber)(obj)).toBe(false);
  });

  it('accepts a non-enumerable property that passes both guards', () => {
    const obj = { a: 1 };
    Object.defineProperty(obj, 'hidden', {
      value: 2,
      enumerable: false
    });

    const guard = recordOf(isString, isNumber);

    expect(guard(obj)).toBe(true);
  });

  it('validates non-enumerable properties on null-prototype records', () => {
    const obj = Object.create(null);
    Object.defineProperty(obj, 'hidden', {
      value: 'nope',
      enumerable: false
    });

    expect(recordOf(isString, isNumber)(obj)).toBe(false);
  });

  it('does not consider inherited properties (plain objects only)', () => {
    const base = { a: 1 };
    const derived = Object.create(base);
    Object.assign(derived, { b: 2 });

    const guard = recordOf(isString, isNumber);
    expect(guard(derived)).toBe(false);
  });

  it('rejects arrays if recordOf targets plain objects only', () => {
    const guard = recordOf(isString, isNumber);

    expect(guard([1, 2, 3] as any)).toBe(false);
  });

  it('rejects Date/Map/Set if plain objects only', () => {
    const guard = recordOf(isString, isNumber);

    expect(guard(new Date() as any)).toBe(false);
    expect(guard(new Map() as any)).toBe(false);
    expect(guard(new Set() as any)).toBe(false);
  });

  it('accepts objects with null prototype (still plain)', () => {
    const obj = Object.create(null);
    (obj as any).a = 1;
    const guard = recordOf(isString, isNumber);

    expect(guard(obj)).toBe(true);
  });

  it('narrows to Readonly<Record<"a"|"b", number>> with a literal-key guard', () => {
    const isAB = (k: unknown): k is 'a' | 'b' =>
      typeof k === 'string' && (k === 'a' || k === 'b');

    const guard = recordOf(isAB, isNumber);

    const u: unknown = { a: 1, b: 2 };
    expect(guard(u)).toBe(true);
  });

  it('validates a key before reading its value and running the value guard', () => {
    const calls: string[] = [];
    const obj: Record<string, unknown> = {};
    for (const [key, value] of [
      ['first', 1],
      ['second', 2]
    ] as const) {
      Object.defineProperty(obj, key, {
        enumerable: true,
        get() {
          calls.push(`get:${key}`);
          return value;
        }
      });
    }

    const keyGuard = (key: unknown): key is string => {
      calls.push(`key:${String(key)}`);
      return typeof key === 'string';
    };
    const valueGuard = (value: unknown): value is number => {
      calls.push(`value:${String(value)}`);
      return typeof value === 'number';
    };

    expect(recordOf(keyGuard, valueGuard)(obj)).toBe(true);
    expect(calls).toEqual([
      'key:first',
      'get:first',
      'value:1',
      'key:second',
      'get:second',
      'value:2'
    ]);
  });

  it('skips the getter and value guard when the key guard rejects a key', () => {
    const calls: string[] = [];
    const obj: Record<string, unknown> = {};
    Object.defineProperty(obj, 'allowed', {
      enumerable: true,
      get() {
        calls.push('get:allowed');
        return 1;
      }
    });
    Object.defineProperty(obj, 'rejected', {
      enumerable: true,
      get() {
        calls.push('get:rejected');
        return 2;
      }
    });

    const keyGuard = (key: unknown): key is 'allowed' | 'rejected' => {
      calls.push(`key:${String(key)}`);
      return key === 'allowed';
    };
    const valueGuard = (value: unknown): value is number => {
      calls.push(`value:${String(value)}`);
      return true;
    };

    expect(recordOf(keyGuard, valueGuard)(obj)).toBe(false);
    expect(calls).toEqual([
      'key:allowed',
      'get:allowed',
      'value:1',
      'key:rejected'
    ]);
  });

  it('skips later entries when the value guard rejects a value', () => {
    const calls: string[] = [];
    const obj: Record<string, unknown> = {};
    for (const [key, value] of [
      ['first', 'nope'],
      ['second', 2]
    ] as const) {
      Object.defineProperty(obj, key, {
        enumerable: true,
        get() {
          calls.push(`get:${key}`);
          return value;
        }
      });
    }

    const keyGuard = (key: unknown): key is string => {
      calls.push(`key:${String(key)}`);
      return typeof key === 'string';
    };
    const valueGuard = (value: unknown): value is number => {
      calls.push(`value:${String(value)}`);
      return typeof value === 'number';
    };

    expect(recordOf(keyGuard, valueGuard)(obj)).toBe(false);
    expect(calls).toEqual(['key:first', 'get:first', 'value:nope']);
  });

  it('visits own string-keyed properties in property enumeration order', () => {
    const keys: unknown[] = [];
    const obj: Record<string, number> = {};
    Object.defineProperty(obj, 'charlie', { enumerable: true, get: () => 3 });
    Object.defineProperty(obj, 'alpha', { enumerable: true, get: () => 1 });
    Object.defineProperty(obj, 'bravo', { enumerable: true, get: () => 2 });
    Object.defineProperty(obj, 'hidden', { enumerable: false, value: 4 });

    const guard = recordOf((key: unknown): key is string => {
      keys.push(key);
      return typeof key === 'string';
    }, isNumber);

    expect(guard(obj)).toBe(true);
    expect(keys).toEqual(['charlie', 'alpha', 'bravo', 'hidden']);
    expect(Object.getOwnPropertyNames(obj)).toEqual([
      'charlie',
      'alpha',
      'bravo',
      'hidden'
    ]);
  });

  it('propagates a non-Error sentinel from the key guard without reading its value', () => {
    const sentinel = { code: 'key-guard-stop' };
    const calls: string[] = [];
    const obj: Record<string, unknown> = {};
    for (const [key, value] of [
      ['first', 1],
      ['second', 2]
    ] as const) {
      Object.defineProperty(obj, key, {
        enumerable: true,
        get() {
          calls.push(`get:${key}`);
          return value;
        }
      });
    }

    const keyGuard = (key: unknown): key is string => {
      calls.push(`key:${String(key)}`);
      if (key === 'first') throw sentinel;
      return typeof key === 'string';
    };
    const valueGuard = (value: unknown): value is number => {
      calls.push(`value:${String(value)}`);
      return typeof value === 'number';
    };

    let thrown: unknown;
    try {
      recordOf(keyGuard, valueGuard)(obj);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(sentinel);
    expect(calls).toEqual(['key:first']);
  });

  it('propagates an error from the value guard and stops visiting later entries', () => {
    const failure = new RangeError('value guard failed');
    const calls: string[] = [];
    const obj: Record<string, unknown> = {};
    for (const [key, value] of [
      ['first', 1],
      ['second', 2]
    ] as const) {
      Object.defineProperty(obj, key, {
        enumerable: true,
        get() {
          calls.push(`get:${key}`);
          return value;
        }
      });
    }

    const keyGuard = (key: unknown): key is string => {
      calls.push(`key:${String(key)}`);
      return typeof key === 'string';
    };
    const valueGuard = (value: unknown): value is number => {
      calls.push(`value:${String(value)}`);
      if (value === 1) throw failure;
      return typeof value === 'number';
    };

    let thrown: unknown;
    try {
      recordOf(keyGuard, valueGuard)(obj);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(failure);
    expect(calls).toEqual(['key:first', 'get:first', 'value:1']);
  });
});
