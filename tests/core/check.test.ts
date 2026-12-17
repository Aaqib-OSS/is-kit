import { and, constraint, isNumberPrimitive, safeParse } from '@/index';

describe('success-oriented checks', () => {
  it('returns the original constraint without invoking or annotating it', () => {
    const test = jest.fn((value: number) => value > 0);
    const keys = Reflect.ownKeys(test);
    const check = constraint(test);

    expect(check).toBe(test);
    expect(Reflect.ownKeys(check)).toEqual(keys);
    expect(test).not.toHaveBeenCalled();
    expect(check(2)).toBe(true);
    expect(check(-1)).toBe(false);
  });

  it('returns a frozen constraint without invoking or annotating it', () => {
    const callback = Object.freeze(jest.fn((value: number) => value > 0));
    const keys = Reflect.ownKeys(callback);
    const check = constraint(callback);

    expect(check).toBe(callback);
    expect(callback).not.toHaveBeenCalled();
    expect(Reflect.ownKeys(check)).toEqual(keys);
    expect(check(1)).toBe(true);
    expect(check(-1)).toBe(false);
    expect(Reflect.ownKeys(check)).toEqual(keys);
  });

  it('parses positive numbers and leaves other numbers eligible on failure', () => {
    const positive = and(
      isNumberPrimitive,
      constraint((n: number) => n > 0)
    );
    const positiveFinite = and(
      positive,
      constraint((n: number) => Number.isFinite(n))
    );

    const describe = (input: number | string) => {
      const result = safeParse(positive, input);
      if (result.valid) return result.value.toFixed();
      return typeof input === 'string' ? input.toUpperCase() : 'not positive';
    };

    expect(describe(3)).toBe('3');
    expect(describe(-1)).toBe('not positive');
    expect(describe('text')).toBe('TEXT');
    expect(safeParse(positive, Infinity)).toEqual({
      valid: true,
      value: Infinity
    });
    expect(safeParse(positiveFinite, Infinity)).toEqual({ valid: false });
    expect(safeParse(positiveFinite, 3)).toEqual({ valid: true, value: 3 });
  });

  it('evaluates the stages in order on the original input and short-circuits', () => {
    type Item = { kind: 'ready' | 'pending' };
    type Ready = { kind: 'ready' };
    const accepted: Item = { kind: 'ready' };
    const rejected: Item = { kind: 'pending' };
    const calls: Item[] = [];
    const first = jest.fn((value: Item) => {
      calls.push(value);
      return value.kind === 'ready';
    });
    const second = jest.fn();
    const isReady = (value: Item): value is Ready => {
      second(value);
      calls.push(value);
      return value.kind === 'ready';
    };
    const check = and(constraint(first), isReady);

    expect(safeParse(check, rejected)).toEqual({ valid: false });
    expect(second).not.toHaveBeenCalled();
    const result = safeParse(check, accepted);
    expect(result.valid && result.value).toBe(accepted);
    expect(calls).toHaveLength(3);
    expect(calls[0]).toBe(rejected);
    expect(calls[1]).toBe(accepted);
    expect(calls[2]).toBe(accepted);
  });

  it('propagates the original exception from either operand through parsing', () => {
    const error = new Error('check failed');
    const throws = constraint((_value: number) => {
      throw error;
    });

    for (const check of [
      and(isNumberPrimitive, throws),
      and(throws, isNumberPrimitive)
    ]) {
      let caught: unknown;
      try {
        safeParse(check, 1);
      } catch (reason) {
        caught = reason;
      }
      expect(caught).toBe(error);
    }
  });
});
