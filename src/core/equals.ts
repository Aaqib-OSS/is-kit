import type { GuardedOf, Predicate } from '@/types';
import { hasOwnPropertyKey } from '@/utils/own-properties';
import { define } from './define';
import type { SinglePropertyKey } from './key-internals';
import { isObject } from './object';

// WHY: Only the checked property is claimed. An already-established parent
// type is preserved by control-flow intersection at the call site, while an
// explicit generic on the returned predicate cannot introduce unchecked
// properties for unknown input.
type EqualsKeyPredicate<K extends PropertyKey, T> = [
  SinglePropertyKey<K>
] extends [never]
  ? Predicate<object>
  : Predicate<Record<K, T>>;

// WHY: Control-flow analysis does not preserve the narrowed target of a generic
// predicate like `F extends Predicate<unknown>` at the call site. Re-expressing
// the guard through this helper gives TypeScript a concrete `GuardedOf<F>`
// predicate it can apply to `input`.
const guardedBy = <F extends Predicate<unknown>>(guard: F) =>
  define<GuardedOf<F>>((input) => guard(input));

/**
 * Creates a guard that matches values equal to the provided target using `Object.is` semantics.
 *
 * @param target Target value to compare against.
 * @returns Predicate narrowing to the exact literal type of `target`.
 */
export function equals<const T>(target: T): Predicate<T> {
  return define<T>((input) => Object.is(input, target));
}

/**
 * Creates a comparator builder based on a guard and selector.
 * Useful for checking whether a selected key or projection equals a target value.
 *
 * @param guard Guard for the base type before selecting a field.
 * @param selector Optional selector to project the comparable key; if omitted, returns a function to supply it later.
 * @returns Function that accepts a target and returns a predicate over the original value.
 */
export function equalsBy<F extends Predicate<unknown>>(
  guard: F
): <K>(
  selector: (value: GuardedOf<F>) => K
) => <const T extends K>(target: T) => Predicate<GuardedOf<F>>;
export function equalsBy<F extends Predicate<unknown>, K>(
  guard: F,
  selector: (value: GuardedOf<F>) => K
): <const T extends K>(target: T) => Predicate<GuardedOf<F>>;
export function equalsBy<F extends Predicate<unknown>, K>(
  guard: F,
  selector?: (value: GuardedOf<F>) => K
) {
  const matchesGuard = guardedBy(guard);
  const createComparator =
    <Selected>(selectorFn: (value: GuardedOf<F>) => Selected) =>
    <const T extends Selected>(target: T) =>
      define<GuardedOf<F>>((input) => {
        if (!matchesGuard(input)) return false;
        return Object.is(selectorFn(input), target);
      });

  if (selector) {
    return createComparator(selector);
  }

  return <Selected>(selectorFn: (value: GuardedOf<F>) => Selected) =>
    createComparator(selectorFn);
}

/**
 * Creates a guard that matches objects having an own property equal to the target
 * value, using `Object.is` for value comparison.
 *
 * The guard checks that the input is a non-null object with an own property
 * matching the key. Inherited properties do not match; a missing key never
 * matches, even when `target` is `undefined`.
 *
 * Narrowing claims only the checked property. Other properties are preserved
 * only when they are already part of the input's established type.
 *
 * @param key Property key to compare; singleton literals narrow that property.
 * @param target Value to compare using `Object.is`.
 * @returns Predicate with key-specific narrowing for a singleton literal key,
 * or object-only narrowing for a multi-value key domain.
 */
export function equalsKey<const K extends PropertyKey, const T>(
  key: K,
  target: T
): EqualsKeyPredicate<K, T>;
export function equalsKey(
  key: PropertyKey,
  target: unknown
): Predicate<object> {
  return define<object>((input) => {
    return (
      isObject(input) &&
      hasOwnPropertyKey(input, key) &&
      Object.is(input[key], target)
    );
  });
}
