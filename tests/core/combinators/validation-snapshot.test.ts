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
 * inputs or re-read accessors afterward. These cases lock current behavior for
 * the investigation report; they are not a request to harden runtime.
 * @see research/mutable-getters/report.md
 */
describe('validation snapshot contract', () => {
  describe('issue reproductions', () => {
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
  });

  describe('cross-API unstable accessors', () => {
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
  });

  describe('length and element mutation during array validation', () => {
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

      // WHY: everyBrandedArrayValue re-reads values.length each iteration.
      expect(arrayOf(isString)(input)).toBe(true);
      expect(input.length).toBe(1);
    });

    it('validates newly appended indexes when length grows during iteration', () => {
      const input = ['a', 'b'];
      Object.defineProperty(input, '0', {
        configurable: true,
        enumerable: true,
        get() {
          input.push(99 as unknown as string);
          return 'a';
        }
      });

      expect(arrayOf(isString)(input)).toBe(false);
      expect(input.length).toBe(3);
    });

    it('rejects when a later element is deleted into an undefined hole', () => {
      const input = ['a', 'b', 'c'];
      Object.defineProperty(input, '0', {
        configurable: true,
        enumerable: true,
        get() {
          delete input[2];
          return 'a';
        }
      });

      expect(arrayOf(isString)(input)).toBe(false);
      expect(Object.hasOwn(input, '2')).toBe(false);
    });

    it('can fail tuple element reads after length shrinks past the arity check', () => {
      const input = ['a', 'b'];
      Object.defineProperty(input, '0', {
        configurable: true,
        enumerable: true,
        get() {
          input.length = 0;
          return 'a';
        }
      });

      expect(tupleOf(isString, isString)(input)).toBe(false);
      expect(input.length).toBe(0);
    });
  });

  describe('nested getters and siblings', () => {
    it('can succeed after a nested getter mutates an already-validated sibling', () => {
      const parent = {
        id: 'ok',
        nested: {
          get label() {
            parent.id = 42 as unknown as string;
            return 'x';
          }
        }
      };

      expect(
        struct({
          id: isString,
          nested: struct({ label: isString })
        })(parent)
      ).toBe(true);
      expect(parent.id).toBe(42);
    });

    it('fails when a nested getter deletes an upcoming parent field', () => {
      const parent = {
        nested: {
          get label() {
            Reflect.deleteProperty(parent, 'id');
            return 'x';
          }
        },
        id: 'ok'
      };

      expect(
        struct({
          nested: struct({ label: isString }),
          id: isString
        })(parent)
      ).toBe(false);
      expect(Object.hasOwn(parent, 'id')).toBe(false);
    });
  });

  describe('throwing getters and Proxy traps', () => {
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

    it('treats an unstable Proxy get trap like an unstable getter', () => {
      let count = 0;
      const input = new Proxy(
        { id: 'seed' },
        {
          get(target, property, receiver) {
            if (property === 'id') return count++ === 0 ? 'valid' : 42;
            return Reflect.get(target, property, receiver);
          }
        }
      );

      expect(struct({ id: isString })(input)).toBe(true);
      expect(input.id).toBe(42);
    });

    it('can succeed when a Proxy get trap deletes an earlier key', () => {
      const target = { id: 'valid', name: 'Alice' };
      const input = new Proxy(target, {
        get(object, property, receiver) {
          if (property === 'name') Reflect.deleteProperty(object, 'id');
          return Reflect.get(object, property, receiver);
        }
      });

      expect(struct({ id: isString, name: isString })(input)).toBe(true);
      expect(Object.hasOwn(target, 'id')).toBe(false);
    });
  });

  describe('mutation after validation', () => {
    it('does not prevent post-validation mutation of plain data', () => {
      const input = { id: 'valid' };

      expect(struct({ id: isString })(input)).toBe(true);
      input.id = 42 as unknown as string;
      expect(input.id).toBe(42);
    });
  });
});
