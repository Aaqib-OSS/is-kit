import { optionalKey, typedStruct } from '@/core/combinators';
import { isNumber, isString } from '@/core/primitive';

describe('typedStruct', () => {
  type User = {
    id: string;
    name: string;
    age?: number;
  };

  it('builds a guard through struct semantics', () => {
    const isUser = typedStruct<User>()({
      id: isString,
      name: isString,
      age: optionalKey(isNumber)
    });

    expect(isUser({ id: 'u1', name: 'Ada' })).toBe(true);
    expect(isUser({ id: 'u1', name: 'Ada', age: 36 })).toBe(true);
    expect(isUser({ id: 'u1', name: 'Ada', age: '36' })).toBe(false);
  });

  it('uses exact option from struct', () => {
    const isUser = typedStruct<User>()(
      {
        id: isString,
        name: isString,
        age: optionalKey(isNumber)
      },
      { exact: true }
    );

    expect(isUser({ id: 'u1', name: 'Ada', extra: true })).toBe(false);
  });

  it('preserves required-only exact semantics through the shared builder', () => {
    const guard = typedStruct<{ id: string; name: string }>()(
      { id: isString, name: isString },
      { exact: true }
    );
    const hiddenId = Object.defineProperty({ name: 'Ada' }, 'id', {
      value: 'u1'
    });

    expect(guard({ name: 'Ada', id: 'u1' })).toBe(true);
    expect(guard(hiddenId)).toBe(true);
    expect(guard(Object.assign(hiddenId, { extra: true }))).toBe(false);
  });
  it.each([false, true])(
    'rejects inherited optional values with exact=%s',
    (exact) => {
      const knownMethod = () => 'ok';
      const field = jest.fn((value: unknown) => value === knownMethod);
      const guard = typedStruct<{ toString?: () => string }>()(
        {
          toString: optionalKey((value: unknown): value is () => string =>
            field(value)
          )
        },
        { exact }
      );
      expect(guard({})).toBe(false);
      expect(field).not.toHaveBeenCalled();
      expect(guard({ toString: knownMethod })).toBe(true);
      expect(guard({ toString: () => 'other' })).toBe(false);
      expect(guard({ toString: 1 })).toBe(false);
      expect(guard(Object.create(null))).toBe(true);
    }
  );

  it('handles an optional string key overlapping Object.prototype', () => {
    const guard = typedStruct<{ toString?: string }>()({
      toString: optionalKey(isString)
    });

    expect(guard(Object.create(null))).toBe(true);
    expect(guard({ toString: 'own' })).toBe(true);
    expect(guard({})).toBe(false);
    expect(guard({ toString: 1 })).toBe(false);
  });

  it.each<[string, unknown[]]>([
    ['its fields', [{ id: isString, name: isString }]],
    [
      'its fields and options',
      [{ id: isString, name: isString }, { exact: true }]
    ],
    ['an explicit undefined', [undefined]]
  ])('throws when typedStruct receives %s', (_, args) => {
    // WHY: Plain JavaScript can call the factory with arguments its declared
    // signature rejects.
    const untypedTypedStruct = typedStruct as unknown as (
      ...args: unknown[]
    ) => unknown;
    const call = () => untypedTypedStruct(...args);

    expect(call).toThrow(TypeError);
    expect(call).toThrow(
      'typedStruct takes no arguments. Call it as typedStruct()(fields).'
    );
  });

  it('leaves the returned guard free of the check', () => {
    const isUser = typedStruct<User>()({
      id: isString,
      name: isString,
      age: optionalKey(isNumber)
    });
    const inputs: unknown[] = [
      { id: 'u1', name: 'Ada' },
      { id: 1, name: 'Ada' }
    ];

    // WHY: `filter` passes the index and the array as extra arguments.
    expect(inputs.filter(isUser)).toEqual([{ id: 'u1', name: 'Ada' }]);
  });
});
