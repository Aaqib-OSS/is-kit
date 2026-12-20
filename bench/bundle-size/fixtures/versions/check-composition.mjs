import { and, constraint, isNumberPrimitive, safeParse } from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((n) => Number.isFinite(n) && n > 0)
);
globalThis.__sink = safeParse(positive, globalThis.__input);
