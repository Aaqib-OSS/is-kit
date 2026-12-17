import { expectError, expectType } from 'tsd';
import {
  and,
  constraint,
  isDate,
  isNumber,
  isNumberPrimitive,
  isPositive,
  predicateToRefine,
  safeParse,
  type Check,
  type ParseResult
} from '../../src';

// =============================================
// describe: legacy numeric guards (#527)
// =============================================
// Note: These expectations document the current incomplete false-branch
// contract. Declared success types are wider than runtime acceptance, so
// TypeScript excludes too much on failure. Prefer Check compositions below
// until a separate declaration-correction change lands.

// it: !isPositive excludes number from number | string
declare const positiveInput: number | string;
if (!isPositive(positiveInput)) {
  expectType<string>(positiveInput);
  positiveInput.toUpperCase();
} else {
  expectType<number>(positiveInput);
}

// it: !isNumber excludes number even when Infinity is still a number
declare const finiteInput: number | string;
if (!isNumber(finiteInput)) {
  expectType<string>(finiteInput);
  finiteInput.toUpperCase();
} else {
  expectType<number>(finiteInput);
}

// it: predicateToRefine rejection claims never inside number
declare const refined: number;
if (!predicateToRefine<number>((value) => value > 0)(refined)) {
  expectType<never>(refined);
} else {
  expectType<number>(refined);
}

// it: !isDate excludes Date even though invalid Date values remain Date
declare const dateInput: Date | string;
if (!isDate(dateInput)) {
  expectType<string>(dateInput);
  dateInput.toUpperCase();
} else {
  expectType<Date>(dateInput);
}

// =============================================
// describe: Check path leaves both branches intact
// =============================================
// it: and(isNumberPrimitive, constraint) does not exclude numbers on failure
const positiveCheck = and(
  isNumberPrimitive,
  constraint((value: number) => value > 0)
);
expectType<Check<unknown, number>>(positiveCheck);

declare const checkInput: number | string;
if (positiveCheck(checkInput)) {
  expectType<number | string>(checkInput);
} else {
  expectType<number | string>(checkInput);
  expectError(checkInput.toUpperCase());
}

// it: safeParse exposes successful evidence without changing the input type
const parsed: ParseResult<number> = safeParse(positiveCheck, checkInput);
if (parsed.valid) {
  expectType<number>(parsed.value);
} else {
  expectType<number | string>(checkInput);
}
