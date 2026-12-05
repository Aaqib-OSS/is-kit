import { isString, struct, toStandardSchema } from '@/index';

describe('toStandardSchema', () => {
  it('returns the original value when the guard accepts it', () => {
    const value = { name: 'Ada' };
    const schema = toStandardSchema(struct({ name: isString }));
    const result = schema['~standard'].validate(value);

    expect(schema['~standard'].version).toBe(1);
    expect(schema['~standard'].vendor).toBe('is-kit');
    expect(result).toEqual({ value });
    expect('value' in result && result.value).toBe(value);
  });

  it('returns an issue when the guard rejects the input', () => {
    expect(toStandardSchema(isString)['~standard'].validate(42)).toEqual({
      issues: [{ message: 'Invalid value' }]
    });
  });

  it('propagates exceptions from the guard unchanged', () => {
    const error = new Error('guard failed');
    const schema = toStandardSchema((_value: unknown): _value is string => {
      throw error;
    });

    try {
      schema['~standard'].validate('value');
      throw new Error('Expected the guard to throw');
    } catch (caught) {
      expect(caught).toBe(error);
    }
  });

  describe('adapter contract', () => {
    const isUser = struct({ name: isString });
    const accepted = { name: 'Ada' };
    const rejected = { name: 42 };

    // WHY: jest.fn drops the type predicate from its signature, so the mock
    // records the calls behind a real guard instead of standing in for one.
    const trackedGuard = (check: (value: unknown) => boolean) => {
      const calls = jest.fn(check);
      const guard = (value: unknown): value is { name: string } => calls(value);
      return { calls, guard };
    };

    const thrownBy = (run: () => unknown): unknown => {
      try {
        run();
      } catch (caught) {
        return caught;
      }
      throw new Error('Expected validate to throw');
    };

    it.each([
      ['accepts', accepted],
      ['rejects', rejected]
    ])(
      'calls the guard once with the original input when it %s',
      (_, input) => {
        const { calls, guard } = trackedGuard(isUser);

        toStandardSchema(guard)['~standard'].validate(input);

        expect(calls).toHaveBeenCalledTimes(1);
        expect(calls.mock.calls[0][0]).toBe(input);
      }
    );

    it('calls the guard once with the original input when it throws', () => {
      const error = new Error('guard failed');
      const { calls, guard } = trackedGuard(() => {
        throw error;
      });
      const schema = toStandardSchema(guard);

      expect(thrownBy(() => schema['~standard'].validate(accepted))).toBe(
        error
      );
      expect(calls).toHaveBeenCalledTimes(1);
      expect(calls.mock.calls[0][0]).toBe(accepted);
    });

    it('calls the guard again on every validate call', () => {
      const { calls, guard } = trackedGuard(isUser);
      const schema = toStandardSchema(guard);

      schema['~standard'].validate(accepted);
      schema['~standard'].validate(rejected);
      schema['~standard'].validate(accepted);

      expect(calls).toHaveBeenCalledTimes(3);
      expect(calls.mock.calls[0][0]).toBe(accepted);
      expect(calls.mock.calls[1][0]).toBe(rejected);
      expect(calls.mock.calls[2][0]).toBe(accepted);
    });

    it.each([
      ['accepts', accepted],
      ['rejects', rejected]
    ])(
      'returns a plain result, not a Promise, when the guard %s',
      (_, input) => {
        const result = toStandardSchema(isUser)['~standard'].validate(input);

        expect(result).not.toBeInstanceOf(Promise);
        expect('then' in result).toBe(false);
      }
    );

    it('returns the generic issue without a field path when a nested struct rejects', () => {
      const isAccount = struct({ owner: struct({ name: isString }) });
      const result = toStandardSchema(isAccount)['~standard'].validate({
        owner: { name: 42 }
      });

      expect(result).toStrictEqual({ issues: [{ message: 'Invalid value' }] });
      expect(result.issues?.[0]).not.toHaveProperty('path');
    });

    it.each([
      ['an object', { name: 'Ada' }],
      ['an array', ['Ada']],
      ['a Date', new Date(0)],
      ['NaN', Number.NaN],
      ['negative zero', -0]
    ])('returns %s on success as the same value, not a copy', (_, input) => {
      const acceptsAnything = (_value: unknown): _value is unknown => true;
      const result =
        toStandardSchema(acceptsAnything)['~standard'].validate(input);

      expect('value' in result).toBe(true);
      expect('value' in result && result.value).toBe(input);
    });

    it('rethrows a non-Error value from the guard as the same value', () => {
      const thrown = { reason: 'guard failed' };
      const schema = toStandardSchema((_value: unknown): _value is string => {
        throw thrown;
      });

      expect(thrownBy(() => schema['~standard'].validate('value'))).toBe(
        thrown
      );
    });

    it('leaves the guard behaving the same when it is called directly', () => {
      const inputs = [
        accepted,
        rejected,
        null,
        'Ada',
        { name: 'Ada', extra: true }
      ];
      const before = inputs.map((input) => isUser(input));
      const schema = toStandardSchema(isUser);

      const after = inputs.map((input) => {
        schema['~standard'].validate(input);
        return isUser(input);
      });

      expect(before).toEqual([true, false, false, false, true]);
      expect(after).toEqual(before);
    });
  });
});
