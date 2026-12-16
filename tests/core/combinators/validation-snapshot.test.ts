import {
  arrayOf,
  isString,
  recordOf,
  struct,
  tupleOf,
  typedStruct
} from '@/index';

/**
 * Documents the snapshot / identity contract for #535.
 * Successful validation observes values during the call; it does not freeze
 * inputs or re-read accessors afterward.
 * @see research/mutable-getters/report.md
 */
describe('validation snapshot contract', () => {
  it('accepts an unstable struct getter on the validation read only', () => {
    let count = 0;
    const input = {
      get id() {
        return count++ === 0 ? 'valid' : 42;
      }
    };

    // WHY: The guard reads each field once. A later getter call can diverge.
    expect(struct({ id: isString })(input)).toBe(true);
    expect(input.id).toBe(42);
  });

  it('can succeed after a later getter deletes an earlier validated field', () => {
    const payload = {
      id: 'valid',
      get name() {
        Reflect.deleteProperty(this, 'id');
        return 'Alice';
      }
    };

    // WHY: Schema order validates id before name; the getter then removes id.
    expect(struct({ id: isString, name: isString })(payload)).toBe(true);
    expect(Object.hasOwn(payload, 'id')).toBe(false);
  });

  it('fails when an earlier getter deletes a field that is checked later', () => {
    const payload = {
      get name() {
        Reflect.deleteProperty(this, 'id');
        return 'Alice';
      },
      id: 'valid'
    };

    expect(struct({ name: isString, id: isString })(payload)).toBe(false);
  });

  it('shares the unstable-getter limit across object and collection combinators', () => {
    const makeUnstable = () => {
      let count = 0;
      return {
        get id() {
          return count++ === 0 ? 'valid' : 42;
        }
      };
    };

    const objectInput = makeUnstable();
    expect(typedStruct()({ id: isString })(objectInput)).toBe(true);
    expect(objectInput.id).toBe(42);

    const recordInput = makeUnstable();
    expect(recordOf(isString, isString)(recordInput)).toBe(true);
    expect(recordInput.id).toBe(42);

    let arrayCount = 0;
    const arrayInput = ['x'];
    Object.defineProperty(arrayInput, '0', {
      configurable: true,
      enumerable: true,
      get() {
        return arrayCount++ === 0 ? 'valid' : 42;
      }
    });
    expect(arrayOf(isString)(arrayInput)).toBe(true);
    expect(arrayInput[0]).toBe(42);

    let tupleCount = 0;
    const tupleInput = ['x'];
    Object.defineProperty(tupleInput, '0', {
      configurable: true,
      enumerable: true,
      get() {
        return tupleCount++ === 0 ? 'valid' : 42;
      }
    });
    expect(tupleOf(isString)(tupleInput)).toBe(true);
    expect(tupleInput[0]).toBe(42);
  });

  it('does not prevent post-validation mutation of plain data', () => {
    const input = { id: 'valid' };

    expect(struct({ id: isString })(input)).toBe(true);
    input.id = 42 as unknown as string;
    expect(input.id).toBe(42);
  });
});
