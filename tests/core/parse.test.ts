import { safeJsonParse, safeParse, safeParseWith } from '@/core/parse';
import type { Refine } from '@/types';
import { isObject } from '@/core/object';
import { constraint } from '@/core/predicate';
import { isNumber, isSafeInteger, isString } from '@/core/primitive';
import { typedStruct } from '@/core/combinators/typed-struct';

const NO_THROW = Symbol('no-throw');

const captureThrown = (run: () => unknown): unknown => {
  try {
    run();
    return NO_THROW;
  } catch (thrown) {
    return thrown;
  }
};

describe('safeParse (with Guard)', () => {
  it('returns valid=true and value when guard passes', () => {
    const r = safeParse(isString, 'hello');
    expect(r).toEqual({ valid: true, value: 'hello' });
  });

  it('returns valid=false when guard fails', () => {
    const r = safeParse(isString, 123 as unknown);
    expect(r).toEqual({ valid: false });
  });

  it('returns the original object reference when the guard passes', () => {
    const value = { id: '1' };
    const r = safeParse(isObject, value);

    expect(r).toEqual({ valid: true, value });
    if (r.valid) {
      expect(r.value).toBe(value);
    }
  });

  it.each([null, undefined, 0, 'text', false])(
    'returns valid=false for non-object input %p without throwing',
    (value) => {
      expect(safeParse(isObject, value)).toEqual({ valid: false });
    }
  );

  it('propagates an Error thrown by the guard', () => {
    const error = new Error('guard failed');
    const throwingGuard = (_value: unknown): _value is string => {
      throw error;
    };

    expect(captureThrown(() => safeParse(throwingGuard, 'value'))).toBe(error);
  });

  it('propagates a non-Error value thrown by the guard', () => {
    const thrownValue = { reason: 'not an Error' };
    const throwingGuard = (_value: unknown): _value is string => {
      throw thrownValue;
    };

    expect(captureThrown(() => safeParse(throwingGuard, 'value'))).toBe(
      thrownValue
    );
  });
});

describe('safeParse (with Refine)', () => {
  type User = { id: string; active: boolean };
  type ActiveUser = User & { active: true };

  const isActive: Refine<User, ActiveUser> = (u): u is ActiveUser =>
    u.active === true;

  it('returns valid=true and value when refine passes', () => {
    const user: User = { id: '1', active: true };
    const r = safeParse(isActive, user);
    expect(r).toEqual({ valid: true, value: user });
  });

  it('returns valid=false when refine fails', () => {
    const user: User = { id: '1', active: false };
    const r = safeParse(isActive, user);
    expect(r).toEqual({ valid: false });
  });
});

describe('safeParse (with plain predicate overload)', () => {
  it('accepts a boolean predicate and parses', () => {
    const isBool = (x: unknown) => typeof x === 'boolean';
    const r1 = safeParse(isBool, true);
    const r2 = safeParse(isBool, 'nope');
    expect(r1).toEqual({ valid: true, value: true });
    expect(r2).toEqual({ valid: false });
  });
});

describe('safeParseWith', () => {
  it('wraps a Guard and returns a parser', () => {
    const parseString = safeParseWith(isString);
    expect(parseString('x')).toEqual({ valid: true, value: 'x' });
    expect(parseString(1)).toEqual({ valid: false });
  });

  it('wraps a Refine and returns a typed parser', () => {
    type User = { id: string; active: boolean };
    type ActiveUser = User & { active: true };
    const refineActive: Refine<User, ActiveUser> = (u): u is ActiveUser =>
      u.active === true;

    const parseActive = safeParseWith(refineActive);
    const u1: User = { id: '1', active: true };
    const u2: User = { id: '2', active: false };

    expect(parseActive(u1)).toEqual({ valid: true, value: u1 });
    expect(parseActive(u2)).toEqual({ valid: false });
  });

  it('evaluates a Check once per parse and preserves the original value', () => {
    const matchesId = jest.fn((value: { id: string }) => value.id === '1');
    const parse = safeParseWith(constraint(matchesId));
    const accepted = { id: '1' };
    const rejected = { id: '2' };

    expect(matchesId).not.toHaveBeenCalled();

    const first = parse(accepted);
    expect(first).toStrictEqual({ valid: true, value: accepted });
    if (first.valid) expect(first.value).toBe(accepted);
    expect(matchesId).toHaveBeenCalledTimes(1);
    expect(matchesId.mock.calls[0][0]).toBe(accepted);

    expect(parse(rejected)).toStrictEqual({ valid: false });
    expect(matchesId).toHaveBeenCalledTimes(2);
    expect(matchesId.mock.calls[1][0]).toBe(rejected);

    parse(accepted);
    expect(matchesId).toHaveBeenCalledTimes(3);
    expect(matchesId.mock.calls[2][0]).toBe(accepted);
  });

  it.each([new Error('check failed'), 'check failed'])(
    'propagates the value thrown by a Check (%p)',
    (thrown) => {
      const parse = safeParseWith(
        constraint(() => {
          throw thrown;
        })
      );

      expect(captureThrown(() => parse('input'))).toBe(thrown);
    }
  );

  it('can be reused across inputs without retaining previous results', () => {
    const parseString = safeParseWith(isString);

    expect(parseString('first')).toEqual({ valid: true, value: 'first' });
    expect(parseString(1)).toEqual({ valid: false });
    expect(parseString('second')).toEqual({ valid: true, value: 'second' });
  });

  it('propagates an Error thrown by the wrapped guard', () => {
    const error = new Error('wrapped guard failed');
    const parseThrowing = safeParseWith((_value: unknown): _value is string => {
      throw error;
    });

    expect(captureThrown(() => parseThrowing('value'))).toBe(error);
  });

  type WithId = { id: string };

  const trackedHasId = () => {
    const calls: unknown[] = [];
    const guard = (value: unknown): value is WithId => {
      calls.push(value);
      return isObject(value) && isString(value.id);
    };
    return { calls, guard };
  };

  it('does not call the guard when the parser is created', () => {
    const { calls, guard } = trackedHasId();

    safeParseWith(guard);

    expect(calls).toHaveLength(0);
  });

  it('calls the guard once per parse with the original input reference', () => {
    const { calls, guard } = trackedHasId();
    const parseWithId = safeParseWith(guard);
    const accepted = { id: '1' };
    const rejected = { id: 1 };

    parseWithId(accepted);
    parseWithId(rejected);
    parseWithId(accepted);

    expect(calls).toHaveLength(3);
    expect(calls[0]).toBe(accepted);
    expect(calls[1]).toBe(rejected);
    expect(calls[2]).toBe(accepted);
  });

  it('returns the original object when valid and only valid=false when not', () => {
    const { guard } = trackedHasId();
    const parseWithId = safeParseWith(guard);
    const accepted = { id: '1' };
    const rejected = { id: 1 };

    const first = parseWithId(accepted);
    const second = parseWithId(accepted);

    expect(first).toEqual({ valid: true, value: accepted });
    expect(first.valid ? first.value : undefined).toBe(accepted);
    expect(second.valid ? second.value : undefined).toBe(accepted);
    expect(accepted).toEqual({ id: '1' });
    expect(parseWithId(rejected)).toStrictEqual({ valid: false });
  });

  it('propagates a non-Error value thrown by the wrapped guard', () => {
    const thrownValue = { reason: 'not an Error' };
    const input = { id: '1' };
    const calls: unknown[] = [];
    const parseThrowing = safeParseWith((value: unknown): value is WithId => {
      calls.push(value);
      throw thrownValue;
    });

    expect(captureThrown(() => parseThrowing(input))).toBe(thrownValue);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toBe(input);
  });
});

describe('safeJsonParse', () => {
  type User = { id: string; name: string };
  const isUser = typedStruct<User>()({
    id: isString,
    name: isString
  });

  it('returns the decoded value when the guard passes', () => {
    const result = safeJsonParse('{"id":"1","name":"Ada"}', isUser);

    expect(result).toEqual({
      valid: true,
      value: { id: '1', name: 'Ada' }
    });
  });

  it('returns valid=false for invalid JSON syntax without invoking the guard', () => {
    const calls: unknown[] = [];
    const guard: typeof isUser = (value) => {
      calls.push(value);
      return isUser(value);
    };

    expect(safeJsonParse('{"id":', guard)).toEqual({ valid: false });
    expect(calls).toHaveLength(0);
  });

  it('returns valid=false when the decoded value fails the guard', () => {
    const calls: unknown[] = [];
    const guard: typeof isUser = (value) => {
      calls.push(value);
      return isUser(value);
    };

    expect(safeJsonParse('{"id":1,"name":"Ada"}', guard)).toEqual({
      valid: false
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual({ id: 1, name: 'Ada' });
  });

  it('invokes the guard exactly once with the decoded value', () => {
    const calls: unknown[] = [];
    const guard: typeof isUser = (value) => {
      calls.push(value);
      return isUser(value);
    };
    const source = '{"id":"1","name":"Ada"}';
    const decoded = { id: '1', name: 'Ada' };

    const result = safeJsonParse(source, guard);

    expect(result).toEqual({ valid: true, value: decoded });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual(decoded);
    expect(calls[0]).not.toBe(source);

    if (result.valid) {
      expect(result.value).toBe(calls[0]);
    }
  });

  it('returns the exact decoded object reference received by the guard', () => {
    const calls: unknown[] = [];
    const guard: typeof isUser = (value) => {
      calls.push(value);
      return isUser(value);
    };

    const result = safeJsonParse('{"id":"1","name":"Ada"}', guard);

    expect(result.valid).toBe(true);
    expect(calls).toHaveLength(1);

    if (result.valid) {
      expect(result.value).toBe(calls[0]);
    }
  });

  it('does not coerce decoded values', () => {
    expect(safeJsonParse('1', isString)).toEqual({ valid: false });
  });

  it('decodes numbers with native JSON.parse precision before running the guard', () => {
    expect(safeJsonParse('9007199254740993', isNumber)).toEqual({
      valid: true,
      value: 9007199254740992
    });
    expect(safeJsonParse('9007199254740993', isSafeInteger)).toEqual({
      valid: false
    });
    expect(safeJsonParse('1.0000000000000001', isSafeInteger)).toEqual({
      valid: true,
      value: 1
    });
  });

  it('propagates an Error thrown by the guard', () => {
    const error = new Error('guard failed');
    const throwingGuard = (_value: unknown): _value is string => {
      throw error;
    };

    expect(captureThrown(() => safeJsonParse('"value"', throwingGuard))).toBe(
      error
    );
  });

  it('propagates a non-Error value thrown by the guard', () => {
    const thrownValue = { reason: 'not an Error' };
    const throwingGuard = (_value: unknown): _value is string => {
      throw thrownValue;
    };

    expect(captureThrown(() => safeJsonParse('"value"', throwingGuard))).toBe(
      thrownValue
    );
  });
});
