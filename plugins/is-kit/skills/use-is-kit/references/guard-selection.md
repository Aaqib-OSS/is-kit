# Guard selection

Use the installed `is-kit` declarations as the source of truth. This reference
describes selection strategy, not a guarantee that every API exists in every
version.

## Decision table

| Need                                          | Prefer                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| Primitive or platform value                   | Existing `isString`, `isBoolean`, `isDate`, `isError`, and similar guards |
| Number primitive type discrimination          | `isNumberPrimitive`                                                       |
| Finite number validation                      | `isNumber`                                                                |
| Exact primitive literal                       | `equals(value)` or `oneOfValues(...)`                                     |
| Union of guarded types                        | `or(...)`                                                                 |
| Base guard plus one refinement                | `and(base, refinement)`                                                   |
| Base guard plus multiple narrowing steps      | `andAll(base, ...steps)`                                                  |
| Reusable negation                             | `not(guard)`                                                              |
| Accept `null`, `undefined`, or both           | `nullable`, `optional`, or `nullish`                                      |
| Direct `null \| undefined` check              | `isNil`                                                                   |
| Direct non-nullish check or nullish filtering | `isNotNil`                                                                |
| Custom Guard identifying exactly type `T`     | `define<T>(check)`                                                        |
| Boolean constraint on values of a known type  | `constraint(check)`, with `and` when a Guard should run first             |
| Homogeneous array, record, set, or map        | Matching collection combinator                                            |
| Fixed tuple                                   | `tupleOf(...)`                                                            |
| Object payload                                | `struct(...)` or `typedStruct<T>()(...)`                                  |

`isNumberPrimitive` covers the full JavaScript number primitive domain, including
`NaN`, `Infinity`, and `-Infinity`. `isNumber` validates finite numbers and
rejects all three. Helpers such as `isPositive` add further numeric constraints
on top of finiteness. A false result from those finite or constrained helpers
can still leave a number at runtime, and TypeScript may still exclude `number`
from a `number | string` false branch. Use `isNumberPrimitive` for type
discrimination. For reusable value constraints without that exclusion, compose a
`constraint` Check; match existing helper semantics when replacing one
(for example `Number.isFinite(n) && n > 0` for positive finite numbers).

```ts
import { isNumber, isNumberPrimitive } from 'is-kit';

isNumber(Infinity); // false
isNumberPrimitive(Infinity); // true
```

## Reuse before composition

Search in this order:

1. An equivalent project guard or schema.
2. An equivalent export in the installed `is-kit` version.
3. A composition of existing guards.
4. A new custom guard.

Do not create aliases whose only purpose is renaming unless the project uses a
guard boundary or the alias establishes meaningful domain vocabulary.

## Logical composition

Use type predicates for reusable Guards and Refinements when both branches
match the declared type. A callback passed to `predicateToRefine` must satisfy
the same contract. For value constraints, use a Check and read successful
evidence from `safeParse` or `safeParseWith`. A Check call alone leaves the
input type intact in both branches.

```ts
import {
  and,
  constraint,
  isNumberPrimitive,
  isString,
  or,
  safeParseWith
} from 'is-kit';

export const isIdentifier = or(isString, isNumberPrimitive);

const nonempty = and(
  isString,
  constraint((value: string) => value.length > 0)
);
export const parseNonempty = safeParseWith(nonempty);
```

Use `define<T>` to identify exactly `T` from `unknown`:

```ts
import { define } from 'is-kit';

export const isBoolean = define<boolean>((value) => typeof value === 'boolean');
```

Use Checks with `and`, `safeParse`, and `safeParseWith`. For `andAll`, `or`,
`not`, `struct`, and `arrayOf`, supply Guards or compatible Refinements.

## Nullability

Distinguish value optionality from object-key optionality:

```ts
import { isString, nullish, optional } from 'is-kit';

const isOptionalStringValue = optional(isString);
const isNullishStringValue = nullish(isString);
```

Use `optionalKey` only inside `struct` or `typedStruct`; see
[object-validation.md](object-validation.md).

## Literals and discriminants

Use literal guards rather than repeating equality chains:

```ts
import { equalsKey, oneOfValues } from 'is-kit';

const isStatus = oneOfValues('idle', 'loading', 'success', 'error');
const isSuccessResult = equalsKey('status', 'success');
```

Use `equalsKey` for a discriminant check, not as a substitute for validating
the rest of a payload that will be consumed.

## Collections

Use the combinator matching the runtime container and contract:

```ts
import { arrayOf, isNumber, isString, recordOf, tupleOf } from 'is-kit';

const isNames = arrayOf(isString);
const isScores = recordOf(isString, isNumber);
const isPoint = tupleOf(isNumber, isNumber);
```

Use `nonEmptyArrayOf` only when non-emptiness is part of the runtime contract.
