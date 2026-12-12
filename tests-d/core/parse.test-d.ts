import { expectError, expectType } from 'tsd';
import { and } from '@/core/logic';
import { safeJsonParse, safeParse, safeParseWith } from '@/core/parse';
import { constraint } from '@/core/predicate';
import { isNumberPrimitive, isString } from '@/core/primitive';
import type { Check, ParseResult, Refine } from '@/types';

// =============================================
// describe: safeParse
// =============================================
// it: with Guard<T> returns ParseResult<T>
declare const unknownInput: unknown;
const stringParseResult = safeParse(isString, unknownInput);
expectType<ParseResult<string>>(stringParseResult);

// it: with Refine<A,B> returns ParseResult<B>
type User = { id: string; active: boolean };
type ActiveUser = User & { active: true };
const isActive: Refine<User, ActiveUser> = (
  candidate
): candidate is ActiveUser => candidate.active === true;
declare const user: User;
const activeUserParseResult = safeParse(isActive, user);
expectType<ParseResult<ActiveUser>>(activeUserParseResult);

// it: with plain predicate returns ParseResult<boolean>
const isBooleanPredicate = (candidate: unknown) =>
  typeof candidate === 'boolean';
const booleanParseResult = safeParse(isBooleanPredicate, unknownInput);
expectType<ParseResult<boolean>>(booleanParseResult);

// =============================================
// describe: safeParseWith
// =============================================
// it: with Guard<T> returns (unknown) => ParseResult<T>
const parseString = safeParseWith(isString);
expectType<(x: unknown) => ParseResult<string>>(parseString);
const parsedString = parseString(unknownInput);
expectType<ParseResult<string>>(parsedString);

// it: with Refine<A,B> returns (A) => ParseResult<B>
const parseActive = safeParseWith(isActive);
expectType<(x: User) => ParseResult<ActiveUser>>(parseActive);
const parsedActiveUser = parseActive(user);
expectType<ParseResult<ActiveUser>>(parsedActiveUser);

// it: with plain predicate returns (unknown) => ParseResult<boolean>
const parseBoolean = safeParseWith(isBooleanPredicate);
expectType<(x: unknown) => ParseResult<boolean>>(parseBoolean);
const parsedBoolean = parseBoolean(unknownInput);
expectType<ParseResult<boolean>>(parsedBoolean);

// it: exposes a composed check's evidence only through a valid result
const positive = constraint((value: number) => value > 0);
const parsePositive = safeParseWith(and(isNumberPrimitive, positive));
expectType<(value: unknown) => ParseResult<number>>(parsePositive);

declare const numberOrText: number | string;
const positiveResult = parsePositive(numberOrText);
if (positiveResult.valid) {
  expectType<number>(positiveResult.value);
  expectType<number | string>(numberOrText);
} else {
  expectType<{ valid: false }>(positiveResult);
  expectType<number | string>(numberOrText);
  expectError(positiveResult.value);
}

// it: retains restricted domains and rejects incompatible inputs
const parsePositiveNumber = safeParseWith(positive);
expectType<(value: number) => ParseResult<number>>(parsePositiveNumber);
expectType<ParseResult<number>>(parsePositiveNumber(1));
expectError(parsePositiveNumber(unknownInput));
expectError(safeParseWith(positive)(numberOrText));
expectError(safeParseWith<unknown, number>(positive));

type Domain = number | string | null;
type Output = 1 | 'one';
declare const oneCheck: Check<Domain, Output>;
const parseOne = safeParseWith(oneCheck);
expectType<(value: Domain) => ParseResult<Output>>(parseOne);
expectType<ParseResult<Output>>(parseOne(numberOrText));
expectError(parseOne(false));
expectType<(value: Domain) => ParseResult<Output>>(
  safeParseWith<Domain, Output>(oneCheck)
);
expectError(safeParseWith<Domain, 1>(oneCheck));

// it: keeps nested evidence and the domains of disjoint compositions
const isOne = (n: number): n is 1 => n === 1;
const isTwo = (n: number): n is 2 => n === 2;
const nested = and(and(positive, isOne), positive);
expectType<(value: number) => ParseResult<1>>(safeParseWith(nested));
const disjoint = safeParseWith(and(nested, isTwo));
expectType<(value: number) => ParseResult<never>>(disjoint);
expectError(disjoint('one'));

// it: preserves legacy explicit arguments, contextual typing, and reflection
expectType<typeof parseString>(safeParseWith<string>(isString));
expectType<typeof parseActive>(safeParseWith<User, ActiveUser>(isActive));
expectType<typeof parseString>(
  safeParseWith((value): value is string => {
    expectType<unknown>(value);
    return typeof value === 'string';
  })
);
declare const reflectedParameters: Parameters<typeof safeParseWith>;
declare const reflectedReturn: ReturnType<typeof safeParseWith>;
expectType<[refine: Refine<unknown, unknown>]>(reflectedParameters);
expectType<(value: unknown) => ParseResult<unknown>>(reflectedReturn);

// =============================================
// describe: safeJsonParse
// =============================================
// it: infers ParseResult<T> from the guard
const jsonStringParseResult = safeJsonParse('"value"', isString);
expectType<ParseResult<string>>(jsonStringParseResult);
