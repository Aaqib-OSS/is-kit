import type { Check, GuardedOf, Refinement } from '@/types';

/** Captures a validator without imposing a common input domain during inference. */
export type Validator = (value: never) => boolean;

// WHY: Non-distributive inference intersects the domains of callable alternatives.
export type ValidatorInput<F> = [F] extends [(value: infer A) => boolean]
  ? A
  : never;

type CheckMember<F> = F extends Check<infer _Input, infer _Output> ? F : never;

/** Constrains the Check overloads to arguments that include at least one Check. */
export type IncludesCheck<F> = [CheckMember<F>] extends [never]
  ? never
  : unknown;

/** Keeps evidence-bearing members and requires a shared input domain. */
export type CompatibleEvidence<F> = [ValidatorInput<F>] extends [never]
  ? never
  : F extends
        | Check<infer _Input, infer _Output>
        | Refinement<infer _Input, infer _Output>
    ? F
    : never;

type Output<F> = F extends Check<infer _Input, infer B> ? B : GuardedOf<F>;

/** Collects each member's success evidence within the shared input domain. */
export type ValidatorSuccess<F> = ValidatorInput<F> & Output<F>;
