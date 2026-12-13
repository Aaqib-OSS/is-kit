import type { Check, Guard, Predicate, Refine, ParseResult } from '@/types';
import type {
  CompatibleEvidence,
  IncludesCheck,
  Validator,
  ValidatorInput,
  ValidatorSuccess
} from './check-internals';

/**
 * Executes a guard, refinement, or check and returns a tagged result with the value when valid.
 *
 * @param guard Guard, refinement, or check to evaluate.
 * @param value Value to check.
 * @returns `{ valid: true, value }` when validation passes; `{ valid: false }` otherwise.
 */
export function safeParse<A, B extends A>(
  check: Check<A, B>,
  value: NoInfer<A>
): ParseResult<B>;
export function safeParse<F extends Validator>(
  check: F & CompatibleEvidence<F> & IncludesCheck<F>,
  value: NoInfer<ValidatorInput<F>>
): ParseResult<ValidatorSuccess<F>>;
export function safeParse<T>(guard: Guard<T>, value: unknown): ParseResult<T>;
export function safeParse<A, B extends A>(
  refine: Refine<A, B>,
  value: A
): ParseResult<B>;
export function safeParse(
  fn: (value: unknown) => boolean,
  value: unknown
): ParseResult<unknown>;
export function safeParse(
  fn: (value: unknown) => boolean,
  value: unknown
): ParseResult<unknown> {
  const valid = fn(value);
  return valid ? { valid: true, value } : { valid: false };
}

/**
 * Creates a reusable parser that exposes the successful type in its result.
 *
 * @param check Guard, refinement, or check to evaluate.
 * @returns Parser that accepts the validator's input type and exposes the successful type when valid.
 * @see safeParse
 */
export function safeParseWith<A, B extends A>(
  check: Check<A, B>
): (value: A) => ParseResult<B>;
export function safeParseWith<F extends Validator>(
  check: F & CompatibleEvidence<F> & IncludesCheck<F>
): (value: ValidatorInput<F>) => ParseResult<ValidatorSuccess<F>>;
export function safeParseWith<T>(
  guard: Guard<T>
): (value: unknown) => ParseResult<T>;
export function safeParseWith<A, B extends A>(
  refine: Refine<A, B>
): (value: A) => ParseResult<B>;
export function safeParseWith(fn: (value: unknown) => boolean) {
  return (value: unknown) => safeParse(fn, value);
}

/**
 * Decodes JSON text and validates the decoded value without coercion.
 *
 * Uses native `JSON.parse`, so numbers are decoded to IEEE 754 `number` values
 * before `guard` runs. Integers outside `Number.MIN_SAFE_INTEGER`..`Number.MAX_SAFE_INTEGER`
 * can lose precision during decoding; encode large IDs or exact monetary values
 * as JSON strings when exact precision is required.
 *
 * @param input JSON text to decode.
 * @param guard Guard used to validate the decoded `unknown` value.
 * @returns The decoded value when valid; `{ valid: false }` for invalid JSON or a guard mismatch.
 */
export function safeJsonParse<T>(
  input: string,
  guard: Predicate<T>
): ParseResult<T> {
  let value: unknown;

  try {
    // WHY: JSON.parse returns `any`; contain it as `unknown` at the decode
    // boundary so callers only receive values that pass the guard.
    value = JSON.parse(input);
  } catch {
    return { valid: false };
  }

  return safeParse(guard, value);
}
