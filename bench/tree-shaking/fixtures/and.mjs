import { and, isString, predicateToRefine } from 'is-kit';
const g = and(
  isString,
  predicateToRefine((s) => s.length > 0)
);
globalThis.__sink = g(globalThis.__input);
