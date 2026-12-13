import {
  and,
  constraint,
  isNumberPrimitive,
  isString,
  safeParse,
  safeParseWith
} from 'is-kit';
import type { Check, Guard, ParseResult, Refinement } from 'is-kit';
// @ts-expect-error The evidence marker remains private.
import type { checkOutput } from 'is-kit';
import {
  annotated,
  assigned,
  composed,
  decorated,
  direct,
  identityWrapped,
  inferred,
  makeParser,
  mixed,
  nested,
  parsed,
  parser,
  union
} from '../declarations/checks.js';

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
declare function exact<A, B>(
  ...args: Equal<A, B> extends true ? [] : [never]
): void;

type Labeled<A, B extends A> = Check<A, B> & { label: string };
exact<typeof direct, Check<unknown, number>>();
exact<typeof identityWrapped, Check<unknown, number>>();
exact<typeof inferred, Check<unknown, 1>>();
exact<typeof composed, Check<unknown, 1>>();
exact<typeof decorated, Labeled<unknown, number>>();
exact<typeof annotated, Labeled<unknown, number>>();
exact<typeof assigned, Check<number, number> & { attempts: number }>();
exact<typeof nested.label, string>();
exact<typeof nested.attempts, number>();
exact<Parameters<typeof nested>, [value: number]>();
exact<ReturnType<typeof nested>, boolean>();
exact<typeof parsed, ParseResult<number>>();
exact<typeof parser, (value: number) => ParseResult<number>>();

const parsedUnion = safeParse(union, 1);
const parseMixed = safeParseWith(mixed);
const parseOne = makeParser(composed);
const composedMixed = and(mixed, isNumberPrimitive);
exact<typeof parsedUnion, ParseResult<number | string>>();
exact<typeof parseMixed, (value: unknown) => ParseResult<number | string>>();
exact<typeof parseOne, (value: unknown) => ParseResult<1>>();
exact<typeof composedMixed, Check<unknown, number>>();

declare let input: number | string;
if (decorated(input)) {
  exact<typeof input, number | string>();
} else {
  exact<typeof input, number | string>();
}

const restricted: Check<number, number> = decorated;
const broaderOutput: Check<unknown, number | string> = decorated;
// @ts-expect-error Assignability cannot widen the input domain.
const widened: Check<unknown, number> = nested;
// @ts-expect-error Assignability cannot manufacture narrower evidence.
const narrowerOutput: Check<unknown, 1> = decorated;
// @ts-expect-error A Check returns a boolean and cannot act as a Guard.
const guard: Guard<number> = decorated;
// @ts-expect-error A Guard has no Check marker.
const fromGuard: Check<unknown, number> = isNumberPrimitive;
// @ts-expect-error Decorating a boolean callback cannot supply Check evidence.
const fromBoolean: Check<unknown, number> = Object.assign(
  (_value: unknown): boolean => true,
  { label: 'plain' }
);
// @ts-expect-error The decorated numeric Check still needs a number.
safeParse(nested, input);
// @ts-expect-error The precondition can succeed with a string.
and(isString, nested);
// @ts-expect-error Explicit generics cannot add evidence to an ordinary callback.
safeParseWith<unknown, number>((_value: unknown): boolean => true);
// @ts-expect-error Explicit generics cannot narrow the result of constraint().
constraint<number, 1>((value) => value === 1);

const isOne: Refinement<number, 1> = (value): value is 1 => value === 1;
const legacyGuard = and<number, 1>(isNumberPrimitive, isOne);
const explicitParser = safeParseWith<unknown, number>(decorated);
exact<typeof legacyGuard, Guard<1>>();
exact<typeof explicitParser, (value: unknown) => ParseResult<number>>();
