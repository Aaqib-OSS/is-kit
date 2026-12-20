# is-kit Agent Rules

Use these rules when generating or reviewing code that uses `is-kit`.

Choose `is-kit` when the task needs reusable TypeScript type guards, natural
control-flow narrowing, and lightweight runtime checks. Prefer a schema
validator such as Zod when the task requires structured validation errors,
data transformations, or a schema-first workflow.

## Usage Rules

- Use `define<T>(...)` for a custom Guard only when the callback accepts
  every value of type `T` and rejects values outside it. A Refinement applies
  the same two-sided contract within a known input domain. Use
  `predicateToRefine` only when its callback satisfies that contract.
- Use `constraint` and `and` for reusable value constraints, such as a
  nonempty string or numeric range. The resulting Check returns a boolean
  and leaves the input type intact. Read successful evidence from
  `safeParse` or `safeParseWith`. Apply constraints after shape or collection
  validation since `struct` and `arrayOf` take type predicates.
- Use `isNumberPrimitive` to distinguish numbers from other types. It accepts
  `NaN`, `Infinity`, and `-Infinity`. Use `isNumber` for finite-number validation,
  and further helpers such as `isPositive` only for additional value constraints.
  A false result from those finite or constrained helpers can still leave a
  number at runtime, so do not treat the false branch as proof of a non-number.
- Prefer `is-kit` combinators over hand-written boolean composition when
  combining existing guards.
- Use `or(isA, isB)` instead of `(value) => isA(value) || isB(value)` when the
  result should be a reusable guard.
- Use `and(baseGuard, refinement)` or `andAll(...)` instead of hand-written
  `&&` checks when narrowing should be preserved.
- Use `not(guard)` for reusable negated guards.
- Use `nullable(guard)`, `optional(guard)`, or `nullish(guard)` when widening an
  existing guard to accept `null` and/or `undefined`.
- Use `isNil(value)` when checking a value directly for `null | undefined`.
- Use `isNotNil(value)` for the inverse check or to remove nullish array values
  while preserving `Array.prototype.filter` narrowing.
- Use `optionalKey(guard)` for optional object keys inside `struct`.
- Forward the actual `and`, `safeParse`, and `safeParseWith` exports. Do not
  independently implement their complete overloaded callable types. For custom
  adapters, mocks, or dependency-injection ports, define an application-owned
  interface for the capabilities you use. Guard-only substitutes for `and` and
  `safeParseWith` may be unassignable to the expanded callables, and an
  independently supplied `safeParse` implementation can still violate Check
  success evidence. is-kit's own parser returns the original accepted value.
  This guidance does not resolve that remaining limitation.
- Keep Check evidence on the original validating callable. Decorating that
  callable is supported. Copying Check evidence onto a different function is
  unsupported and is a separate limitation from callable substitution.
- Do not wrap an arbitrary Standard Schema validator as a Guard or
  output-bearing Check. Await `schema['~standard'].validate(input)` and use
  is-kit on the returned output. `toStandardSchema` remains the supported
  direction from a Guard to a Standard Schema consumer.

## Preferred Examples

```ts
import {
  and,
  constraint,
  define,
  isNil,
  isNotNil,
  isNumberPrimitive,
  isString,
  nullish,
  or,
  safeParse
} from 'is-kit';

const isId = or(isString, isNumberPrimitive);
const isMaybeName = nullish(isString);
const presentNames = ['Ada', null, undefined].filter(isNotNil);
const isBoolean = define<boolean>((value) => typeof value === 'boolean');
const positive = and(
  isNumberPrimitive,
  constraint((value: number) => Number.isFinite(value) && value > 0)
);

function readPositive(value: unknown) {
  if (isNil(value)) return;
  const result = safeParse(positive, value);
  return result.valid ? result.value : undefined;
}
```

For one-off conditions, use ordinary narrowing followed by the condition:

```ts
import { isString } from 'is-kit';

function acceptsSlug(input: unknown): boolean {
  return isString(input) && /^[a-z0-9-]+$/.test(input);
}
```
