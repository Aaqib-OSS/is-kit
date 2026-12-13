import { and, andAll, or, guardIn, not } from '@/core/logic';
import { define, predicateToRefine } from '@/core';
import { isString, isNumber } from '@/core/primitive';

describe('and', () => {
  it('runs condition only when precondition passes', () => {
    const startsWithA = predicateToRefine<string>((s) => s.startsWith('a'));
    const isAString = and(isString, startsWithA);

    expect(isAString('abc')).toBe(true);
    expect(isAString('zzz')).toBe(false);
    expect(isAString(123 as unknown)).toBe(false);
  });

  it('composes refinements over a known input domain', () => {
    type AstNode =
      | { kind: 'identifier'; text: string }
      | { kind: 'literal'; value: string };
    type Identifier = Extract<AstNode, { kind: 'identifier' }>;
    type NamedIdentifier = Identifier & { text: 'name' };

    const isIdentifier = (node: AstNode): node is Identifier =>
      node.kind === 'identifier';
    const isNamed = (node: Identifier): node is NamedIdentifier =>
      node.text === 'name';
    const isNamedIdentifier = and(isIdentifier, isNamed);

    expect(isNamedIdentifier({ kind: 'identifier', text: 'name' })).toBe(true);
    expect(isNamedIdentifier({ kind: 'identifier', text: 'other' })).toBe(
      false
    );
    expect(isNamedIdentifier({ kind: 'literal', value: 'name' })).toBe(false);
  });

  it('coerces truthy and falsy predicate results to booleans', () => {
    type LoosePredicate = (input: unknown) => unknown;
    const composeLoose = and as unknown as (
      precondition: LoosePredicate,
      condition: LoosePredicate
    ) => LoosePredicate;

    expect(
      composeLoose(
        () => 'truthy',
        () => ({ matched: true })
      )('value')
    ).toBe(true);
    expect(
      composeLoose(
        () => 1,
        () => 0
      )('value')
    ).toBe(false);
    expect(
      composeLoose(
        () => undefined,
        () => 'truthy'
      )('value')
    ).toBe(false);
  });

  it('propagates a throwing precondition unchanged and never invokes the condition', () => {
    const failure = new Error('precondition failed');
    const precondition = jest.fn((_value: unknown) => {
      throw failure;
    });
    const condition = jest.fn((_value: unknown) => true);
    const combined = and(
      define<unknown>(precondition),
      define<unknown>(condition)
    );

    let thrown: unknown;

    try {
      combined('value');
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(failure);
    expect(precondition).toHaveBeenCalledTimes(1);
    expect(condition).not.toHaveBeenCalled();
  });

  it('propagates a throwing condition unchanged when the precondition passes', () => {
    const failure = { code: 'E_BROKEN' };
    const precondition = jest.fn((_value: unknown) => true);
    const condition = jest.fn((_value: unknown) => {
      throw failure;
    });
    const combined = and(
      define<unknown>(precondition),
      define<unknown>(condition)
    );

    let thrown: unknown;

    try {
      combined('value');
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(failure);
    expect(precondition).toHaveBeenCalledTimes(1);
    expect(condition).toHaveBeenCalledTimes(1);
  });
});

describe('andAll', () => {
  it('chains multiple refinements after a precondition', () => {
    const isEven = predicateToRefine<number>((n) => n % 2 === 0);
    const isMultipleOf4 = predicateToRefine<number>((n) => n % 4 === 0);
    const guard = andAll(isNumber, isEven, isMultipleOf4);

    expect(guard(8)).toBe(true);
    expect(guard(6)).toBe(false); // even but not multiple of 4
    expect(guard('8' as unknown)).toBe(false);
  });

  it('accepts a readonly refinement tuple', () => {
    const isEven = predicateToRefine<number>((n) => n % 2 === 0);
    const isMultipleOf4 = predicateToRefine<number>((n) => n % 4 === 0);
    const steps = [isEven, isMultipleOf4] as const;
    const guard = andAll(isNumber, steps);

    expect(guard(8)).toBe(true);
    expect(guard(6)).toBe(false);
    expect(guard('8' as unknown)).toBe(false);
  });

  it('preserves short-circuiting for a known input domain', () => {
    type AstNode =
      | { kind: 'call'; expression: string }
      | { kind: 'literal'; value: string };
    type Call = Extract<AstNode, { kind: 'call' }>;
    type NamedCall = Call & { expression: 'run' };

    const isCall = jest.fn(
      (node: AstNode): node is Call => node.kind === 'call'
    );
    const isNamedCall = jest.fn(
      (node: Call): node is NamedCall => node.expression === 'run'
    );
    const isRunnable = jest.fn(
      (node: NamedCall): node is NamedCall => node.expression.length > 0
    );
    const guard = andAll(isCall, isNamedCall, isRunnable);

    expect(guard({ kind: 'literal', value: 'run' })).toBe(false);
    expect(isNamedCall).not.toHaveBeenCalled();
    expect(isRunnable).not.toHaveBeenCalled();

    expect(guard({ kind: 'call', expression: 'other' })).toBe(false);
    expect(isRunnable).not.toHaveBeenCalled();

    expect(guard({ kind: 'call', expression: 'run' })).toBe(true);
    expect(isRunnable).toHaveBeenCalledTimes(1);
  });

  it('propagates a throwing precondition unchanged and never invokes the refinements', () => {
    const failure = new Error('precondition failed');
    const precondition = jest.fn((_value: unknown) => {
      throw failure;
    });
    const first = jest.fn((_value: unknown) => true);
    const last = jest.fn((_value: unknown) => true);
    const guard = andAll(
      define<unknown>(precondition),
      define<unknown>(first),
      define<unknown>(last)
    );

    let thrown: unknown;

    try {
      guard('value');
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(failure);
    expect(precondition).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(last).not.toHaveBeenCalled();
  });

  it('propagates an intermediate refinement failure unchanged and skips later refinements', () => {
    const failure = { code: 'E_BROKEN' };
    const precondition = jest.fn((_value: unknown) => true);
    const first = jest.fn((_value: unknown) => true);
    const failing = jest.fn((_value: unknown) => {
      throw failure;
    });
    const last = jest.fn((_value: unknown) => true);
    const guard = andAll(
      define<unknown>(precondition),
      define<unknown>(first),
      define<unknown>(failing),
      define<unknown>(last)
    );

    let thrown: unknown;

    try {
      guard('value');
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(failure);
    expect(precondition).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
    expect(failing).toHaveBeenCalledTimes(1);
    expect(last).not.toHaveBeenCalled();
  });
});

describe('or', () => {
  it('passes when any guard passes', () => {
    const isShortString = define<string>(
      (x) => typeof x === 'string' && x.length <= 3
    );
    const isSmallNumber = define<number>(
      (x) => typeof x === 'number' && x <= 10
    );
    const smallOrShort = or(isShortString, isSmallNumber);

    expect(smallOrShort('foo')).toBe(true);
    expect(smallOrShort(7)).toBe(true);
    expect(smallOrShort('toolong')).toBe(false);
    expect(smallOrShort(100)).toBe(false);
  });

  it('composes refinements over a shared known input domain', () => {
    type AstNode =
      | { kind: 'identifier'; text: string }
      | { kind: 'literal'; value: string }
      | { kind: 'call' };
    type Identifier = Extract<AstNode, { kind: 'identifier' }>;
    type Literal = Extract<AstNode, { kind: 'literal' }>;

    const isIdentifier = (node: AstNode): node is Identifier =>
      node.kind === 'identifier';
    const isLiteral = (node: AstNode): node is Literal =>
      node.kind === 'literal';
    const isIdentifierOrLiteral = or(isIdentifier, isLiteral);

    expect(isIdentifierOrLiteral({ kind: 'identifier', text: 'name' })).toBe(
      true
    );
    expect(isIdentifierOrLiteral({ kind: 'literal', value: 'text' })).toBe(
      true
    );
    expect(isIdentifierOrLiteral({ kind: 'call' })).toBe(false);
  });

  it('rejects every value when no refinements are provided', () => {
    const never = or();

    expect(never('value')).toBe(false);
  });

  it('evaluates guards in order and stops at the first success', () => {
    const calls: string[] = [];
    const first = define<unknown>(() => {
      calls.push('first');
      return false;
    });
    const second = define<unknown>(() => {
      calls.push('second');
      return true;
    });
    const never = define<unknown>(() => {
      calls.push('never');
      return true;
    });

    const combined = or(first, second, never);

    expect(combined('value')).toBe(true);
    expect(calls).toEqual(['first', 'second']);
  });

  it('does not invoke later guards after an early success', () => {
    const later = jest.fn((_value: unknown) => true);
    const combined = or(
      define<unknown>(() => true),
      define<unknown>(later)
    );

    expect(combined('value')).toBe(true);
    expect(later).not.toHaveBeenCalled();
  });

  it('invokes every guard exactly once, in order, when none match', () => {
    const calls: string[] = [];
    const recorder = (name: string) =>
      jest.fn((_value: unknown) => {
        calls.push(name);
        return false;
      });
    const first = recorder('first');
    const second = recorder('second');
    const third = recorder('third');

    const combined = or(
      define<unknown>(first),
      define<unknown>(second),
      define<unknown>(third)
    );

    expect(combined('value')).toBe(false);
    expect(calls).toEqual(['first', 'second', 'third']);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(third).toHaveBeenCalledTimes(1);
  });

  it('propagates errors thrown by an invoked guard unchanged', () => {
    const failure = new Error('guard failed');
    const throwing = define<unknown>(() => {
      throw failure;
    });
    const later = jest.fn((_value: unknown) => true);

    const combined = or(throwing, define<unknown>(later));

    let thrown: unknown;

    try {
      combined('value');
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(failure);
    expect(later).not.toHaveBeenCalled();
  });
});

describe('guardIn', () => {
  it('adapts a specific guard to a wider input type', () => {
    const inUnknown = guardIn<unknown>()(isString);
    expect(inUnknown('x')).toBe(true);
    expect(inUnknown(1)).toBe(false);

    const inUnion = guardIn<string | number>()(isString);
    expect(inUnion('x')).toBe(true);
    expect(inUnion(1 as string | number)).toBe(false);
  });

  it('forwards the exact original object reference to the wrapped guard', () => {
    type Input = { role: 'admin'; id: number } | { role: 'guest'; id: number };
    type Admin = Extract<Input, { role: 'admin' }>;

    const input: Input = { role: 'admin', id: 1 };
    const guard = jest.fn((value: unknown): value is Admin => value === input);
    const inInput = guardIn<Input>()(guard);

    expect(inInput(input)).toBe(true);
    expect(guard).toHaveBeenCalledTimes(1);
    expect(guard.mock.calls[0][0]).toBe(input);
  });

  it('invokes the wrapped guard once per evaluation, not at construction', () => {
    type Input = { id: number };

    const guard = jest.fn((_value: unknown): _value is Input => true);
    const inInput = guardIn<Input>()(guard);

    expect(guard).not.toHaveBeenCalled();

    const first = { id: 1 };
    const second = { id: 2 };

    expect(inInput(first)).toBe(true);
    expect(guard).toHaveBeenCalledTimes(1);
    expect(guard.mock.calls[0][0]).toBe(first);

    expect(inInput(second)).toBe(true);
    expect(guard).toHaveBeenCalledTimes(2);
    expect(guard.mock.calls[1][0]).toBe(second);
  });

  it('forwards boolean results without inverting them', () => {
    type Input = { enabled: boolean };

    const pass = { enabled: true };
    const fail = { enabled: false };
    const guard = jest.fn((value: unknown): value is Input => value === pass);
    const inInput = guardIn<Input>()(guard);

    expect(inInput(pass)).toBe(true);
    expect(inInput(fail)).toBe(false);
    expect(guard).toHaveBeenNthCalledWith(1, pass);
    expect(guard).toHaveBeenNthCalledWith(2, fail);
  });

  it('propagates thrown values unchanged', () => {
    type Input = { id: number };

    const failure = new Error('guard failed');
    const guard = jest.fn((_value: unknown): _value is Input => {
      throw failure;
    });
    const inInput = guardIn<Input>()(guard);
    const input = { id: 1 };

    let thrown: unknown;

    try {
      inInput(input);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(failure);
    expect(guard).toHaveBeenCalledTimes(1);
    expect(guard.mock.calls[0][0]).toBe(input);
  });

  it.each<[string, unknown[]]>([
    ['a guard', [isString]],
    ['an explicit undefined', [undefined]]
  ])('throws when guardIn receives %s', (_, args) => {
    // WHY: Plain JavaScript can call the factory with arguments its declared
    // signature rejects.
    const untypedGuardIn = guardIn as unknown as (
      ...args: unknown[]
    ) => unknown;
    const call = () => untypedGuardIn(...args);

    expect(call).toThrow(TypeError);
    expect(call).toThrow(
      'guardIn takes no arguments. Call it as guardIn()(guard).'
    );
  });

  it('leaves the returned refinement free of the check', () => {
    const inUnknown = guardIn<unknown>()(isString);

    // WHY: `filter` passes the index and the array as extra arguments.
    expect(['x', 1, 'y'].filter(inUnknown)).toEqual(['x', 'y']);
  });
});

describe('not', () => {
  it('negates a guard', () => {
    const isNotString = not<unknown, string>(isString);
    expect(isNotString('x')).toBe(false);
    expect(isNotString(1)).toBe(true);
  });

  it('negates a refine', () => {
    const isZero = (n: number): n is 0 => n === 0;
    const isNonZero = not<number, 0>(isZero);
    expect(isNonZero(0)).toBe(false);
    expect(isNonZero(4)).toBe(true);
  });

  it('forwards the exact original input and invokes the wrapped predicate exactly once', () => {
    const input = { id: 1 };
    const guard = jest.fn((_value: unknown): _value is { id: number } => true);
    const isNotInput = not(guard);

    expect(isNotInput(input)).toBe(false);
    expect(guard).toHaveBeenCalledTimes(1);
    expect(guard.mock.calls[0][0]).toBe(input);
  });

  it('invokes the wrapped predicate exactly once per call', () => {
    const guard = jest.fn((_value: unknown): _value is string => false);
    const isNotString = not(guard);

    expect(isNotString('a')).toBe(true);
    expect(isNotString('b')).toBe(true);
    expect(guard).toHaveBeenCalledTimes(2);
    expect(guard).toHaveBeenNthCalledWith(1, 'a');
    expect(guard).toHaveBeenNthCalledWith(2, 'b');
  });

  it('propagates thrown values unchanged', () => {
    const failure = new Error('predicate failed');
    const guard = jest.fn((_value: unknown): _value is string => {
      throw failure;
    });
    const isNotString = not(guard);
    const input = 'value';

    let thrown: unknown;

    try {
      isNotString(input);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(failure);
    expect(guard).toHaveBeenCalledTimes(1);
    expect(guard.mock.calls[0][0]).toBe(input);
  });
});
