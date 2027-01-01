import { equals, equalsBy, equalsKey } from '@/core/equals';
import { isString } from '@/core/primitive';

describe('equals', () => {
  it('matches primitives using Object.is semantics', () => {
    const isOne = equals(1);
    const isA = equals('a');
    const isNaN = equals(NaN);

    expect(isOne(1)).toBe(true);
    expect(isOne(2)).toBe(false);
    expect(isA('a')).toBe(true);
    expect(isA('b')).toBe(false);
    expect(isNaN(NaN)).toBe(true);
    expect(isNaN('NaN' as unknown)).toBe(false);
  });

  it('distinguishes +0 and -0 like Object.is', () => {
    const isPosZero = equals(0);
    const isNegZero = equals(-0);

    expect(isPosZero(0)).toBe(true);
    expect(isPosZero(-0)).toBe(false);
    expect(isNegZero(-0)).toBe(true);
    expect(isNegZero(0)).toBe(false);
  });

  it('matches non-primitive values by reference identity, not structure', () => {
    const target = { id: 1 };
    const isTarget = equals(target);

    expect(isTarget(target)).toBe(true);
    expect(isTarget({ id: 1 })).toBe(false);

    const arrayTarget = [1, 2];
    const isArrayTarget = equals(arrayTarget);

    expect(isArrayTarget(arrayTarget)).toBe(true);
    expect(isArrayTarget([1, 2])).toBe(false);
  });
});

describe('equalsBy', () => {
  it('compares by selected key when base guard passes', () => {
    const lengthIs3 = equalsBy(isString, (s) => s.length)(3 as const);

    expect(lengthIs3('foo')).toBe(true);
    expect(lengthIs3('toolong')).toBe(false);
    expect(lengthIs3(123 as unknown)).toBe(false);
  });
});

describe('equalsKey', () => {
  it('matches when own property strictly equals target', () => {
    const isUser = equalsKey('kind', 'user');

    expect(isUser({ kind: 'user' })).toBe(true);
    expect(isUser({ kind: 'admin' })).toBe(false);
    expect(isUser({})).toBe(false);

    const base = { kind: 'user' };
    const derived = Object.create(base);
    derived.x = 1;

    expect(isUser(derived)).toBe(false);

    const nil = Object.create(null) as Record<string, unknown>;
    nil.kind = 'user';

    expect(isUser(nil)).toBe(true);
  });

  it('reads an own getter for the selected key once on matching and nonmatching values', () => {
    const isUser = equalsKey('kind', 'user');
    let matchingReads = 0;
    const matching = {
      get kind() {
        matchingReads += 1;
        return 'user';
      }
    };
    let nonMatchingReads = 0;
    const nonMatching = {
      get kind() {
        nonMatchingReads += 1;
        return 'admin';
      }
    };

    expect(isUser(matching)).toBe(true);
    expect(matchingReads).toBe(1);
    expect(isUser(nonMatching)).toBe(false);
    expect(nonMatchingReads).toBe(1);
  });

  it('does not read an unrelated getter', () => {
    let unrelatedReads = 0;
    const input = {
      kind: 'user',
      get other() {
        unrelatedReads += 1;
        return 'value';
      }
    };

    expect(equalsKey('kind', 'user')(input)).toBe(true);
    expect(unrelatedReads).toBe(0);
  });

  it('does not invoke an inherited getter', () => {
    let inheritedReads = 0;
    const prototype = {
      get kind() {
        inheritedReads += 1;
        return 'user';
      }
    };
    const input = Object.create(prototype) as object;

    expect(equalsKey('kind', 'user')(input)).toBe(false);
    expect(inheritedReads).toBe(0);
  });

  it('propagates the exact thrown value from an own getter', () => {
    const thrown = new Error('getter failed');
    const input = {
      get kind(): string {
        throw thrown;
      }
    };
    const isUser = equalsKey('kind', 'user');
    let caught: unknown;

    try {
      isUser(input);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(thrown);
  });

  it('matches a checked key without requiring unrelated properties', () => {
    const isPaid = equalsKey('kind', 'paid');

    expect(isPaid({ kind: 'paid' })).toBe(true);
  });

  it('does not match missing keys even when target is undefined', () => {
    const isKindUndefined = equalsKey('kind', undefined);

    expect(isKindUndefined({})).toBe(false);
    expect(isKindUndefined({ kind: undefined })).toBe(true);
  });

  it('matches NaN property values using Object.is semantics', () => {
    const isNaNScore = equalsKey('score', NaN);

    expect(isNaNScore({ score: NaN })).toBe(true);
    expect(isNaNScore({ score: 0 })).toBe(false);
    expect(isNaNScore({ score: 'NaN' })).toBe(false);
  });

  it('distinguishes +0 and -0 property values like Object.is', () => {
    const isPosZero = equalsKey('value', 0);
    const isNegZero = equalsKey('value', -0);

    expect(isPosZero({ value: 0 })).toBe(true);
    expect(isPosZero({ value: -0 })).toBe(false);
    expect(isNegZero({ value: -0 })).toBe(true);
    expect(isNegZero({ value: 0 })).toBe(false);
  });

  it('matches object property values by reference identity, not structure', () => {
    const target = { id: 1 };
    const hasTarget = equalsKey('item', target);

    expect(hasTarget({ item: target })).toBe(true);
    expect(hasTarget({ item: { id: 1 } })).toBe(false);
  });

  it('compares only the runtime-selected key from a union', () => {
    const createSelectedKeyComparator = (key: 'kind' | 'id') =>
      equalsKey(key, 'user');
    const selectedKindIsUser = createSelectedKeyComparator('kind');

    expect(selectedKindIsUser({ kind: 'user' })).toBe(true);
    expect(selectedKindIsUser({ id: 'user' })).toBe(false);
  });
});

// oneOfValues tests moved to tests/core/combinators/one-of-values.test.ts
