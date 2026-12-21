import type { Check, Refine } from '@/types';

/**
 * Marks a boolean condition as a Check over its input domain without control-flow narrowing.
 * @param test Condition applied to a value of type A.
 * @returns The original condition with success evidence for A.
 */
export function constraint<A>(test: (value: A) => boolean): Check<A, A> {
  // WHY: The callback's input type already bounds any successful value.
  return test as Check<A, A>;
}

/**
 * Exposes a boolean predicate as a two-sided refinement to its own input type.
 * The callback must satisfy both branches of the type predicate. Use
 * {@link constraint} if a value of type A can fail the test.
 *
 * @param fn Boolean-returning function over a value of type A.
 * @returns Refinement with input and successful type A.
 */
export const predicateToRefine =
  <A>(fn: (value: A) => boolean): Refine<A, A> =>
  (value: A): value is A =>
    !!fn(value);
