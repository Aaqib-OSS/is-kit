import {
  and,
  constraint,
  equals,
  isNumberPrimitive,
  isString,
  safeParse,
  safeParseWith
} from 'is-kit';

const numeric = constraint((value: number) => value > 0);
const positive = and(isNumberPrimitive, numeric);
const nonempty = and(
  isString,
  constraint((value: string) => value.length > 0)
);

function identity<F>(fn: F): F {
  return fn;
}

function withLabel<F extends object>(fn: F, label: string) {
  return Object.assign(fn, { label });
}

export const direct = positive;
export const inferred = and(positive, equals(1));
export const identityWrapped = identity(positive);
export const decorated = withLabel(positive, 'positive');
export const assigned = Object.assign(numeric, { attempts: 2 });
export const nested = withLabel(assigned, 'numeric');

declare const choose: boolean;
export const union = choose ? decorated : withLabel(nonempty, 'nonempty');
export const mixed = choose ? decorated : isString;
export const composed = and(decorated, equals(1));
export const parsed = safeParse(decorated, 1);
export const parser = safeParseWith(nested);

export function makeParser<A, B extends A>(
  check: import('is-kit').Check<A, B>
) {
  return safeParseWith(withLabel(check, 'parser'));
}

export const annotated: import('is-kit').Check<unknown, number> & {
  label: string;
} = withLabel(positive, 'annotated');
