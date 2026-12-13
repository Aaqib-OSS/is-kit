import type {
  Check,
  Guard,
  GuardedOf,
  Refine,
  RefineChain,
  ChainResult,
  Refinement,
  OutOfGuards,
  Predicate
} from '@/types';
import type {
  BooleanRefinement,
  LastOr,
  RefinementsFromOutputs
} from './refinement-internals';
import type {
  CompatibleEvidence,
  IncludesCheck,
  Validator,
  ValidatorInput,
  ValidatorSuccess
} from './check-internals';
import { isFunction } from './object';
import { assertNoFactoryArguments } from '@/utils/factory-arguments';

type Evidence<A, B extends A> = Refinement<A, B> | Check<A, B>;

/**
 * Combines a precondition with a second refinement or check.
 * A check operand preserves successful evidence without control-flow narrowing.
 *
 * @param precondition Guard, refinement, or check evaluated first.
 * @param condition Evaluated only when `precondition` passes.
 * @returns A refinement or check that preserves the precondition's input domain.
 * @example
 * const positive = and(
 *   isNumberPrimitive,
 *   constraint((value: number) => value > 0)
 * );
 * @see andAll
 */
export function and<A, B extends A, C extends B>(
  precondition: Evidence<A, B>,
  condition: Check<NoInfer<B>, C>
): Check<A, C>;
// WHY: The B intersection lets TypeScript infer the domain of a nested
// precondition when the condition is a union, while keeping the domain check.
export function and<A, B extends A, C extends B>(
  precondition: Check<A, B>,
  condition: Evidence<B & NoInfer<B>, C>
): Check<A, C>;
// WHY: Give an inline refinement the union's successful type as context.
export function and<F extends Validator, C extends ValidatorSuccess<F>>(
  precondition: F & CompatibleEvidence<F> & IncludesCheck<F>,
  condition: Refine<ValidatorSuccess<F>, C>
): Check<ValidatorInput<F>, C>;
export function and<F extends Validator, G extends Validator>(
  precondition: F & CompatibleEvidence<F>,
  condition: G &
    CompatibleEvidence<G> &
    IncludesCheck<F | G> &
    ([NoInfer<ValidatorSuccess<F>>] extends [ValidatorInput<G>]
      ? unknown
      : never)
): Check<ValidatorInput<F>, ValidatorSuccess<F> & ValidatorSuccess<G>>;
// WHY: A wider second stage may return evidence outside B. The intersection
// retains the first stage's guarantee, and NoInfer keeps its domain check.
export function and<A, B extends A, C>(
  precondition: Evidence<A, B>,
  condition: Check<NoInfer<B> | C, C>
): Check<A, B & C>;
export function and<A, B extends A, C>(
  precondition: Check<A, B>,
  condition: Evidence<NoInfer<B> | C, C>
): Check<A, B & C>;
export function and<A, B extends A>(
  precondition: Guard<A>,
  condition: Refine<A, B>
): Predicate<B>;
export function and<A, B extends A, C extends B>(
  precondition: Refinement<A, B>,
  condition: Refine<NoInfer<B>, C>
): Refinement<A, C>;
export function and(
  precondition: BooleanRefinement,
  condition: BooleanRefinement
): BooleanRefinement {
  return (input) => !!(precondition(input) && condition(input));
}

/**
 * Chains refinements while preserving the precondition's input domain.
 * Use this instead of nested `&&` checks when each step should keep narrowing
 * the next refinement.
 * Pass a generic readonly chain as one tuple to preserve its final narrowing.
 *
 * @param precondition Initial guard applied first.
 * @param steps Subsequent refinements applied in order.
 * @returns Refinement reflecting the final result of the chain.
 * @example
 * const isPublishedStatus = andAll(isString, isArticleStatus, isPublished);
 * @see and
 */
export function andAll<A>(precondition: Guard<A>): Guard<A>;
export function andAll<A, B extends A>(
  precondition: Guard<A>,
  step1: Refine<A, B>
): Guard<B>;
export function andAll<A, B extends A, C extends B>(
  precondition: Guard<A>,
  step1: Refine<A, B>,
  step2: Refine<B, C>
): Guard<C>;
export function andAll<A, Chain extends readonly Refine<unknown, unknown>[]>(
  precondition: Guard<A>,
  ...steps: Chain & RefineChain<A, Chain>
): Guard<ChainResult<A, Chain>>;
export function andAll<A, B extends A>(
  precondition: Refinement<A, B>
): Refinement<A, B>;
export function andAll<A, B extends A, C extends B>(
  precondition: Refinement<A, B>,
  step1: Refine<NoInfer<B>, C>
): Refinement<A, C>;
export function andAll<A, B extends A, C extends B, D extends C>(
  precondition: Refinement<A, B>,
  step1: Refine<NoInfer<B>, C>,
  step2: Refine<NoInfer<C>, D>
): Refinement<A, D>;
export function andAll<A, B extends A, Chain extends readonly unknown[]>(
  precondition: Refinement<A, B>,
  ...steps: Chain & RefineChain<NoInfer<B>, Chain>
): Refinement<A, ChainResult<B, Chain>>;
// WHY: A readonly tuple argument preserves its generic constraint, while
// spreading the same unresolved tuple can lose the chain's final output.
export function andAll<A, B extends A, Outputs extends readonly B[]>(
  precondition: Refinement<A, B>,
  steps: RefinementsFromOutputs<NoInfer<B>, Outputs>
): Refinement<A, LastOr<B, Outputs>>;
// WHY: Inferring the output tuple lets generic ordered chains prove their
// relationships without evaluating `RefineChain` against an unresolved tuple.
export function andAll<A, B extends A, Outputs extends B[]>(
  precondition: Refinement<A, B>,
  ...steps: readonly unknown[] & RefinementsFromOutputs<B, Outputs>
): Refinement<A, LastOr<B, Outputs>>;
export function andAll<A, B extends A>(
  precondition: Refinement<A, B>,
  ...steps: readonly Refine<NoInfer<B>, NoInfer<B>>[]
): Refinement<A, B>;
export function andAll(
  precondition: BooleanRefinement,
  stepOrSteps?: BooleanRefinement | readonly BooleanRefinement[],
  ...remainingSteps: readonly BooleanRefinement[]
): BooleanRefinement {
  const steps =
    stepOrSteps === undefined
      ? remainingSteps
      : isFunction(stepOrSteps)
        ? [stepOrSteps, ...remainingSteps]
        : [...stepOrSteps, ...remainingSteps];

  return (input) => {
    if (!precondition(input)) return false;
    return steps.every((step) => step(input));
  };
}

/**
 * Logical OR over refinements sharing an input domain.
 * Prefer this over hand-written `refineA(x) || refineB(x)` when the composed
 * refinement should be reused.
 *
 * @param refinements Refinements to evaluate; passes if any refinement passes.
 * @returns Refinement for the union of all narrowed types.
 * @example
 * const isId = or(isString, isNumber);
 * @see oneOf
 */
export function or<P extends readonly Guard<unknown>[]>(
  ...guards: P
): Guard<OutOfGuards<P>>;
export function or<A, B extends A, Rest extends readonly Refinement<A, A>[]>(
  first: Refinement<A, B>,
  ...rest: Rest
): Refinement<A, B | GuardedOf<Rest[number]>>;
export function or(
  ...refinements: readonly ((input: never) => boolean)[]
): (input: never) => boolean {
  return (input) => refinements.some((refinement) => refinement(input));
}

/**
 * Adapts a guard so it can be used as a refinement within a known supertype.
 *
 * @returns Function that converts a `Guard<T>` into a `Refine<A, T>` when `T extends A`.
 * @see and
 */
export function guardIn<A>(): <T extends A>(guard: Guard<T>) => Refine<A, T>;
export function guardIn<A>(): <T extends A>(guard: Guard<T>) => Refine<A, T> {
  assertNoFactoryArguments('guardIn', 'guard', arguments.length);

  return <T extends A>(guard: Guard<T>): Refine<A, T> =>
    (input: A): input is T =>
      guard(input);
}

/**
 * Logical negation of a guard/refinement.
 * Use this when a negated predicate should be named and reused.
 *
 * @param guard Guard or refinement to negate.
 * @returns Refinement excluding the guarded subtype from the input type.
 * @example
 * const isPresent = not(isNil);
 */
export function not<A, T>(
  guard: Guard<T>
): Refine<A, Exclude<A, Extract<A, T>>>;
export function not<A, B extends A>(
  refine: Refine<A, B>
): Refine<A, Exclude<A, B>>;
export function not(fn: (input: unknown) => boolean) {
  return (input: unknown) => !fn(input);
}
