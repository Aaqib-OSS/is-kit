import {
  and,
  constraint,
  isDate,
  isNumber,
  isNumberPrimitive,
  isPositive,
  predicateToRefine,
  safeParse
} from '../../src';

describe('false-branch soundness (#527)', () => {
  it('rejects negative numbers without proving the value is a string', () => {
    const value: number | string = -1;
    expect(isPositive(value)).toBe(false);
    expect(typeof value).toBe('number');
    expect(() => {
      if (!isPositive(value)) {
        return (value as string).toUpperCase();
      }
      return value;
    }).toThrow(TypeError);
  });

  it('rejects Infinity without proving the value is a string', () => {
    const value: number | string = Infinity;
    expect(isNumber(value)).toBe(false);
    expect(typeof value).toBe('number');
    expect(() => {
      if (!isNumber(value)) {
        return (value as string).toUpperCase();
      }
      return value;
    }).toThrow(TypeError);
  });

  it('lets predicateToRefine reject numbers that remain numbers at runtime', () => {
    const isPositiveNumber = predicateToRefine<number>((n) => n > 0);
    const value = -1;
    expect(isPositiveNumber(value)).toBe(false);
    expect(value).toBe(-1);
  });

  it('rejects invalid Date values that still belong to Date', () => {
    const value: Date | string = new Date('invalid');
    expect(isDate(value)).toBe(false);
    expect(value).toBeInstanceOf(Date);
  });

  it('keeps rejected numbers available when using Check compositions', () => {
    const positive = and(
      isNumberPrimitive,
      constraint((n: number) => n > 0)
    );
    const value: number | string = -1;
    expect(positive(value)).toBe(false);
    expect(typeof value).toBe('number');

    const parsed = safeParse(positive, value);
    expect(parsed.valid).toBe(false);
    expect(value).toBe(-1);

    const accepted = safeParse(positive, 2);
    expect(accepted).toEqual({ valid: true, value: 2 });
  });
});
