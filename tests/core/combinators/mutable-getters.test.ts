import {
  arrayOf,
  isString,
  optionalKey,
  recordOf,
  struct,
  tupleOf,
  typedStruct
} from '@/index';

/**
 * Characterization coverage for #535.
 * These cases document current single-pass observation behavior for review.
 * They are not SemVer promises that mutation-induced invalid states must stay
 * accepted.
 * @see research/mutable-getters/report.md
 */
describe('mutable getters characterization (#535)', () => {
  describe('issue reproductions', () => {
    it('observes an unstable struct getter only on the validation read', () => {
      let count = 0;
      const input = {
        get id() {
          return count++ === 0 ? 'valid' : 42;
        }
      };

      expect(struct({ id: isString })(input)).toBe(true);
      expect(input.id).toBe(42);
    });

    it('currently can succeed after a later getter deletes an earlier field', () => {
      const payload = {
        id: 'valid',
        get name() {
          Reflect.deleteProperty(this, 'id');
          return 'Alice';
        }
      };

      // Characterization only: not a guarantee that this must remain accepted.
      expect(struct({ id: isString, name: isString })(payload)).toBe(true);
      expect(Object.hasOwn(payload, 'id')).toBe(false);
    });
  });

  describe('cross-API unstable accessors', () => {
    it('shows the same unstable-read pattern on object and collection APIs', () => {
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
  });

  describe('evaluation order characterization', () => {
    it('checks integer-like schema keys in JavaScript enumeration order', () => {
      const calls: string[] = [];
      const guard = struct({
        2: (value: unknown): value is string => {
          calls.push('2');
          return typeof value === 'string';
        },
        name: (value: unknown): value is string => {
          calls.push('name');
          return typeof value === 'string';
        },
        1: (value: unknown): value is string => {
          calls.push('1');
          return typeof value === 'string';
        }
      });

      expect(guard({ 1: 'a', 2: 'b', name: 'c' })).toBe(true);
      expect(calls).toEqual(['1', '2', 'name']);
    });

    it('checks required fields before optional fields today', () => {
      const calls: string[] = [];
      const guard = struct({
        opt: optionalKey((value: unknown): value is string => {
          calls.push('opt');
          return typeof value === 'string';
        }),
        req: (value: unknown): value is string => {
          calls.push('req');
          return typeof value === 'string';
        }
      });

      expect(guard({ req: 'a', opt: 'b' })).toBe(true);
      expect(calls).toEqual(['req', 'opt']);
    });
  });

  describe('arrayOf live length and termination', () => {
    it('can skip later indexes when length shrinks during iteration', () => {
      const input = ['a', 'b', 'c'];
      Object.defineProperty(input, '0', {
        configurable: true,
        enumerable: true,
        get() {
          input.length = 1;
          return 'a';
        }
      });

      expect(arrayOf(isString)(input)).toBe(true);
      expect(input.length).toBe(1);
    });

    it('terminates when element-get growth is bounded', () => {
      const MAX_PUSHES = 32;
      let pushes = 0;
      const target = ['seed'];
      const input = new Proxy(target, {
        get(object, property, receiver) {
          if (property === 'length') {
            return Reflect.get(object, property, receiver);
          }
          if (
            typeof property === 'string' &&
            property === String(Number.parseInt(property, 10))
          ) {
            if (pushes < MAX_PUSHES) {
              pushes += 1;
              object.push('x');
            }
            return 'ok';
          }
          return Reflect.get(object, property, receiver);
        }
      });

      expect(arrayOf(isString)(input)).toBe(true);
      expect(pushes).toBe(MAX_PUSHES);
      // Without MAX_PUSHES, the same loop shape would not terminate.
    });

    it('aborts a mirrored live-length loop under a read budget', () => {
      const MAX_LENGTH_READS = 48;
      let lengthReads = 0;
      const target = ['a'];
      const input = new Proxy(target, {
        get(object, property, receiver) {
          if (property === 'length') {
            lengthReads += 1;
            object.push('z');
            return Reflect.get(object, property, receiver);
          }
          return Reflect.get(object, property, receiver);
        }
      });

      let index = 0;
      let aborted = false;
      while (index < input.length) {
        if (lengthReads > MAX_LENGTH_READS) {
          aborted = true;
          break;
        }
        expect(typeof input[index]).toBe('string');
        index += 1;
      }

      expect(aborted).toBe(true);
      expect(lengthReads).toBeGreaterThan(MAX_LENGTH_READS);
    });
  });

  describe('throwing accessors and post-validation mutation', () => {
    it('propagates throwing getters instead of returning false', () => {
      const input = {
        id: 'ok',
        get name() {
          throw new Error('boom');
        }
      };

      expect(() => struct({ id: isString, name: isString })(input)).toThrow(
        'boom'
      );
    });

    it('returns a boolean and leaves post-call mutation to the caller', () => {
      const input = { id: 'valid' };
      const passed = struct({ id: isString })(input);

      expect(passed).toBe(true);
      expect(typeof passed).toBe('boolean');
      input.id = 42 as unknown as string;
      expect(input.id).toBe(42);
    });
  });
});
