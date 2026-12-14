/**
 * Known limitation reproduction for manual use with the built or packed package.
 * Run outside the release test suite to observe the mismatched success value.
 * @see https://github.com/necoz-oss/is-kit/issues/527#issuecomment-7678048578
 */
import { and, constraint, isNumberPrimitive, safeParse } from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const ordinary = (_: unknown): boolean => true;

// Unsupported evidence transfer. Spread drops the call signature and keeps
// the phantom property type, which Object.assign adds to the target's type.
const contaminated = Object.assign(ordinary, { ...positive });
const result = safeParse(contaminated, 'wrong');

// TypeScript infers ParseResult<number>.
console.log(result); // { valid: true, value: 'wrong' }
