import {
  and,
  constraint,
  equals,
  isBoolean,
  isNumberPrimitive,
  isString,
  safeParse,
  safeParseWith
} from 'is-kit';
import type { Check, Guard, ParseResult, Refine } from 'is-kit';

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
declare function exact<A, B>(
  ...args: Equal<A, B> extends true ? [] : [never]
): void;

declare const choose: boolean;
declare let input: number | string | boolean;

const positive = and(
  isNumberPrimitive,
  constraint((value: number) => value > 0)
);
const nonempty = and(
  isString,
  constraint((value: string) => value.length > 0)
);
const selected = choose ? positive : nonempty;
const pass = constraint((_: unknown) => true);

const parsed = safeParse(selected, input);
const parseSelected = safeParseWith(selected);
exact<typeof parsed, ParseResult<number | string>>();
exact<typeof parseSelected, (value: unknown) => ParseResult<number | string>>();
if (parsed.valid) {
  exact<typeof parsed.value, number | string>();
  exact<typeof input, number | string | boolean>();
} else {
  exact<typeof input, number | string | boolean>();
  // @ts-expect-error Failure has no successful value.
  void parsed.value;
}
if (selected(input)) {
  exact<typeof input, number | string | boolean>();
} else {
  exact<typeof input, number | string | boolean>();
}

const first = and(selected, pass);
const second = and(pass, selected);
const nested = and(and(first, second), choose ? nonempty : equals(1));
exact<typeof first, Check<unknown, number | string>>();
exact<typeof second, Check<unknown, number | string>>();
exact<typeof nested, Check<unknown, string | 1>>();

const mixed = choose ? positive : isString;
const mixedFirst = and(mixed, pass);
const mixedSecond = and(isNumberPrimitive, mixed);
const mixedResult = safeParse(mixed, input);
const mixedParser = safeParseWith(mixed);
exact<typeof mixedFirst, Check<unknown, number | string>>();
exact<typeof mixedSecond, Check<unknown, number>>();
exact<typeof mixedResult, ParseResult<number | string>>();
exact<typeof mixedParser, (value: unknown) => ParseResult<number | string>>();
if (!mixedFirst(input)) {
  exact<typeof input, number | string | boolean>();
}
// @ts-expect-error A possibly one-sided composition cannot become a type predicate.
const mixedGuard: Guard<number | string> = mixedFirst;

const disjoint = and(selected, isBoolean);
const disjointParser = safeParseWith(disjoint);
exact<typeof disjoint, Check<unknown, never>>();
exact<typeof disjointParser, (value: unknown) => ParseResult<never>>();

const explicit = and<unknown, number | string, unknown>(selected, pass);
const explicitParse = safeParse<unknown, number | string>(selected, input);
const explicitParser = safeParseWith<unknown, number | string>(selected);
exact<typeof explicit, Check<unknown, number | string>>();
exact<typeof explicitParse, ParseResult<number | string>>();
exact<
  typeof explicitParser,
  (value: unknown) => ParseResult<number | string>
>();

const contextual = and(selected, (value): value is string => {
  exact<typeof value, number | string>();
  return typeof value === 'string';
});
exact<typeof contextual, Check<unknown, string>>();

const legacy = and(isNumberPrimitive, (value): value is 1 => {
  exact<typeof value, number>();
  return value === 1;
});
const legacyParser = safeParseWith(legacy);
exact<typeof legacy, Guard<1>>();
exact<typeof legacyParser, (value: unknown) => ParseResult<1>>();

type Count = { kind: 'count'; readonly count: number };
type Text = { kind: 'text'; readonly text: string };
type Empty = { kind: 'empty' };
type Message = Count | Text | Empty;
const isCount: Refine<Message, Count> = (value): value is Count =>
  value.kind === 'count';
const isText: Refine<Message, Text> = (value): value is Text =>
  value.kind === 'text';
const count = and(
  isCount,
  constraint((value: Count) => value.count > 0)
);
const text = and(
  isText,
  constraint((value: Text) => value.text.length > 0)
);
const messageCheck = choose ? count : text;
const messageParser = safeParseWith(messageCheck);
const messageResult = safeParse(messageCheck, { kind: 'empty' });
const messageAnd = and(messageCheck, pass);
exact<typeof messageParser, (value: Message) => ParseResult<Count | Text>>();
exact<typeof messageResult, ParseResult<Count | Text>>();
exact<typeof messageAnd, Check<Message, Count | Text>>();
// @ts-expect-error A parser for Message cannot accept an arbitrary value.
messageParser(false);
// @ts-expect-error Context cannot widen the input domain.
const widenedParser: (value: unknown) => ParseResult<Count | Text> =
  messageParser;

const lower = constraint((value: 1 | 2) => value > 0);
const upper = constraint((value: 2 | 3) => value < 3);
const overlapping = choose ? lower : upper;
const overlapParser = safeParseWith(overlapping);
const overlapResult = safeParse(overlapping, 2);
const overlapAnd = and(and(isNumberPrimitive, equals(2)), overlapping);
exact<typeof overlapParser, (value: 2) => ParseResult<2>>();
exact<typeof overlapResult, ParseResult<2>>();
exact<typeof overlapAnd, Check<unknown, 2>>();
// @ts-expect-error One possible callback cannot accept 1.
safeParse(overlapping, 1);
// @ts-expect-error One possible callback cannot accept 3.
overlapParser(3);
// @ts-expect-error A numeric guard can succeed outside the shared domain.
and(isNumberPrimitive, overlapping);

const numericOnly = constraint((value: number) => value > 0);
const stringOnly = constraint((value: string) => value.length > 0);
const incompatible = choose ? numericOnly : stringOnly;
// @ts-expect-error A number is not accepted by every callback.
safeParse(incompatible, 1);
// @ts-expect-error The possible callback domains have no shared value.
safeParseWith(incompatible);
// @ts-expect-error A first-stage union has no shared input domain.
and(incompatible, pass);
// @ts-expect-error The second stage must accept every possible first-stage success.
and(selected, numericOnly);
// @ts-expect-error The second stage must accept every possible first-stage success.
and(pass, incompatible);

const mixedRestricted = choose ? numericOnly : isString;
const mixedRestrictedParser = safeParseWith(mixedRestricted);
exact<typeof mixedRestrictedParser, (value: number) => ParseResult<number>>();
// @ts-expect-error The numeric branch does not accept a string.
mixedRestrictedParser('bad');

const plain = (_value: unknown): boolean => true;
declare const maybePlain: typeof positive | typeof plain;
const fallback = safeParse(maybePlain, input);
exact<typeof fallback, ParseResult<unknown>>();
// @ts-expect-error A possible plain boolean cannot supply evidence.
safeParseWith(maybePlain);
// @ts-expect-error A plain boolean callback cannot serve as evidence in either branch.
and(pass, maybePlain);
// @ts-expect-error The output union also contains strings.
const invented: ParseResult<number> = safeParse(selected, input);
// @ts-expect-error Explicit generics cannot remove a possible successful output.
safeParse<unknown, number>(selected, input);
// @ts-expect-error Explicit generics cannot widen a restricted union's input.
safeParse<unknown, Count | Text>(messageCheck, false);
