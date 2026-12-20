# is-kit

<p align="center">
  <img
    src="https://raw.githubusercontent.com/necoz-oss/is-kit/main/docs/public/iskit_image.png"
    width="600"
    alt="is-kit logo"
  />
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/is-kit">
    <img src="https://img.shields.io/npm/v/is-kit.svg" alt="npm version">
  </a>
  <a href="https://jsr.io/@nyaomaru/is-kit">
    <img src="https://img.shields.io/jsr/v/@nyaomaru/is-kit" alt="JSR">
  </a>
  <a href="https://www.npmjs.com/package/is-kit">
    <img src="https://img.shields.io/npm/dt/is-kit.svg" alt="npm downloads">
  </a>
  <a href="https://github.com/necoz-oss/is-kit/blob/main/LICENSE">
    <img src="https://img.shields.io/npm/l/is-kit.svg?sanitize=true" alt="License">
  </a>
</p>

<h2 align="center">Build small guards. Compose them.</h2>

`is-kit` is a lightweight, zero-dependency toolkit for building reusable TypeScript **type guards**.

`is-kit` is not just a collection of `isX` helpers. Its main focus is composing
small runtime checks into reusable guards while preserving useful TypeScript
narrowing.

It helps you write small `isFoo` functions, compose them into **richer runtime
checks**, refine properties on values you already know about, and keep
**TypeScript narrowing** natural inside regular control flow. Use it at runtime
boundaries when needed, without requiring a schema-first workflow.

**Runtime-safe** 🛡️, **composable** 🧩, and **ergonomic** ✨ without asking you to adopt a heavy schema workflow.

- Build and reuse **typed guards**
- **Compose guards** with `and`, `or`, `not`, `oneOf`
- Use `refineKey` to narrow a **child property** while preserving its parent type
- **Validate object** shapes and collections when that is useful
- **Parse or assert** `unknown` values without a large schema framework

<a href="https://is-kit.dev/">
  <img src="docs/public/document_button.png" alt="Documentation Site" width="240">
</a>

> Best for **app-internal narrowing, filtering, and reusable guards**.

## 🤔 Why use `is-kit`?

Many TypeScript projects eventually grow a `utils/is.ts`, `libs/is.ts`, or
`guards.ts` file. It fills with hand-written guards that solve the same
problems across projects, are tedious to rewrite, and need manual care to keep
their TypeScript narrowing correct as they evolve.

`is-kit` exists to make those guards reusable, composable, and easier to
maintain. The goal is not to replace every validation library; it is to make
reusable TypeScript type guards easier to build, compose, and maintain.

It is a good fit when you want to:

- **write reusable `isX`** functions instead of one-off inline checks
- keep runtime validation **lightweight and dependency-free**
- **narrow values directly** in `if`, `filter`, and other TypeScript control flow
- **compose validation logic** from small guards, including property refinements

If you only need a few standalone `isX` checks, a smaller type-check utility
may be simpler. `is-kit` becomes useful when those checks need to be composed,
refined, and reused across your application while preserving TypeScript
narrowing.

Schema validators such as Zod, Valibot, and ArkType often optimize for a
different workflow. They may be a better fit when you mainly want:

- rich, structured validation errors
- schema-first workflows
- data transformation pipelines

`is-kit` is aimed at reusable runtime predicates that behave naturally as
TypeScript type guards. The approaches can also be used together: use a schema
validator where its parsing model helps, and compose `is-kit` guards wherever
ordinary narrowing and reusable predicates are the better fit.

`is-kit` is meant to take the repetitive part out of writing guards while still
feeling like normal TypeScript.

## 📥 Install

```bash
pnpm add is-kit
# or
bun add is-kit
# or
npm install is-kit
# or
yarn add is-kit
# or
vlt install is-kit
```

ESM and CJS builds are available for npm consumers, and bundled types are included.
The published declarations support TypeScript 5.4 and newer. CI compiles the
packed package against every TypeScript minor from 5.4 through the current
stable release.

TypeScript 7 can type-check is-kit declarations, but TypeScript 7 does not
ship the legacy JavaScript Compiler API. Tools that need that API can follow
the official [TypeScript 7 side-by-side guidance](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6-0)
and use `@typescript/typescript6` for programmatic access.

### Runtime compatibility

- **Node.js 22 or newer** is the supported runtime baseline, matching the
  `engines` field in `package.json`.
- The published TypeScript declarations support **TypeScript 5.4 and newer**.
- Both **ESM and CommonJS** builds are published, so `import` and `require`
  consumers are equally supported.

`is-kit` may appear to run on an older Node.js version, but successful
execution there does not imply official support: only the baseline above is
covered by the project's compatibility guarantees and CI.

vlt requires registry configuration before installing a package by name. Run
`vlt setup` once if a registry has not been configured yet.

### JSR

Install the JSR package with vlt:

```bash
vlt install jsr:@nyaomaru/is-kit
```

Or import it directly in runtimes that support `jsr:` specifiers:

```ts
import { and, define, or } from 'jsr:@nyaomaru/is-kit';
```

## ✨ Quick Start

Start by composing small guards.

```ts
import { and, constraint, isNumberPrimitive, isString, or } from 'is-kit';

const isId = or(isString, isNumberPrimitive);

const positive = and(
  isNumberPrimitive,
  constraint((value: number) => value > 0)
);
```

Here `isId` is a Guard and `positive` is a Check. A Check returns a boolean
and lets `safeParse` expose the successful type. See the
[Check and migration guide](https://is-kit.dev/guides/best-practices#value-constraints).

> **Note:** `isNumber` accepts only finite numbers. It rejects `NaN`, `Infinity`,
> and `-Infinity`, so a false result can still leave a number at runtime.
> Use `isNumberPrimitive` to distinguish the full JavaScript `number` primitive
> domain from other types.

You can also refine one property of an already-typed parent value.

```ts
import { isString, refineKey } from 'is-kit';

type Item = {
  value: string | number;
  id: number;
};

const hasStringValue = refineKey('value', isString);

declare const items: Item[];

const textItems = items.filter(hasStringValue);
// Array<Item & { value: string }>
```

The original `Item` type is preserved while its checked `value` property is
narrowed. This lets a reusable guard carry child narrowing back to the parent
through `filter`, `find`, and control flow.

For an `unknown` value at a runtime boundary, build an object guard and validate
it.

```ts
import { isNumber, isString, optionalKey, safeParse, struct } from 'is-kit';

declare const input: unknown;

const isUser = struct({
  id: isNumber,
  name: isString,
  nickname: optionalKey(isString)
});

const result = safeParse(isUser, input);

if (result.valid) {
  result.value.id;
  result.value.name;
  result.value.nickname?.toUpperCase();
}
```

`nickname: optionalKey(isString)` accepts a missing `nickname` key, but rejects
an explicit `nickname: undefined`. Use `optionalKey(optional(isString))` when
both a missing key and `undefined` should be accepted. See
[Validate object shapes](#4-validate-object-shapes) for details.

This is the core idea of `is-kit`:

1. Build small guards.
2. Compose them.
3. Reuse them anywhere TypeScript narrowing matters.

## ESLint integration

[`eslint-plugin-is-kit`](https://github.com/nyaomaru/eslint-plugin-is-kit)
detects ambiguous or redundant array predicates and can suggest reusable
is-kit guards when they preserve runtime behavior and useful narrowing.

```ts
values.filter(Boolean); // May also remove "", 0, false, and NaN.
values.filter(isNotNil); // Removes only null and undefined.
```

```sh
pnpm add -D eslint-plugin-is-kit
```

See the [plugin setup and rule reference](https://github.com/nyaomaru/eslint-plugin-is-kit#readme).

## 🧭 Guard Composition Guide

Start from the library primitives. Use `define` for custom Guards whose
callbacks satisfy the declared type in both branches. Use `and`, `or`, and
`not` to compose type predicates, and `and` with `constraint` for reusable
runtime conditions such as slug syntax.

```ts
import {
  and,
  define,
  isNil,
  constraint,
  isNumberPrimitive,
  isString,
  nullish,
  or,
  safeParse
} from 'is-kit';

const isId = or(isString, isNumberPrimitive);
const isNullishString = nullish(isString);

const isBoolean = define<boolean>((value) => typeof value === 'boolean');
const slug = and(
  isString,
  constraint((value: string) => /^[a-z0-9-]+$/.test(value))
);

isNil(null); // true
isNil(undefined); // true
isId('user-1'); // true
isNullishString(undefined); // true
isBoolean(true); // true
safeParse(slug, 'release-110'); // { valid: true, value: 'release-110' }
```

### AI agent setup

#### Recommended: Codex Marketplace plugin

Install the `is-kit` plugin from this repository's Codex Marketplace:

```bash
codex plugin marketplace add necoz-oss/is-kit
codex plugin add is-kit@is-kit
```

This is the primary distribution channel for the `use-is-kit` skill. It gives
Codex an on-demand workflow for selecting guards, replacing manual runtime
checks, and validating object boundaries with `is-kit`.

#### Compatibility: instruction-only setup

For agents that do not support skills or plugins, add the lightweight selection
and usage rules to the repository's agent instructions:

```bash
npx --yes is-kit@latest init-agent
```

The command updates an `is-kit`-managed section in `AGENTS.md` without
overwriting other instructions. If a repository uses `CLAUDE.md`, target it
explicitly:

```bash
npx --yes is-kit@latest init-agent --target claude
```

See [docs/agent-rules.md](./docs/agent-rules.md) for the installed rules.

## ⌚ A 30-second Mental Model

If you are new to the library, these are the pieces to remember:

- A `Guard<T>` validates `unknown` with a type predicate. Use `define<T>(fn)` for a custom Guard when the callback satisfies both branches.
- `lazy(factory)` defers a guard definition so recursive structures can refer to themselves.
- A `Refinement<A, B>` narrows a known input domain `A` to `B`. Use `predicateToRefine(fn)` only when the callback satisfies the resulting two-sided type predicate.
- A `Check<A, B>` returns a boolean and carries successful evidence without narrowing the original input. Use `constraint(fn)` for runtime value constraints.
- `refineKey(key, guard)` carries a child refinement back onto its parent type.
- `struct({...})` builds an object-shape guard.
- `safeParse(validator, value)` exposes successful evidence from a Guard, Refinement, or Check in a tagged result. `safeParseWith(validator)` creates a reusable parser.
- `assert(guard, value)` throws if the value does not match.

## ⚒️ Common Usage

### 1. Create a custom guard

Use `define` when the callback identifies exactly the declared type.

```ts
import { define } from 'is-kit';

const isBoolean = define<boolean>((value) => typeof value === 'boolean');
```

### 2. Add a value constraint to an existing guard

Use `and` with `constraint` when a value of the expected type can still fail
the condition.

```ts
import { and, constraint, isString, safeParseWith } from 'is-kit';

const shortString = and(
  isString,
  constraint((value: string) => value.length <= 3)
);
const parseShortString = safeParseWith(shortString);
parseShortString('yes'); // { valid: true, value: 'yes' }
```

### 3. Compose multiple guards

Use `or` and `oneOf` to combine smaller guards into readable predicates.

```ts
import { oneOf, or, isBoolean, isNumberPrimitive, isString } from 'is-kit';

const isStringOrNumber = or(isString, isNumberPrimitive);
const isScalar = oneOf(isString, isNumberPrimitive, isBoolean);
```

`or` and `oneOf` share the same runtime behavior and generally provide
equivalent type narrowing when composing guards. Their type signatures differ
slightly due to backward compatibility. Both:

- take any number of guards,
- pass when any one of them passes (more than one may match),
- evaluate the guards in order and stop at the first match,
- always return `false` when called with no guards.

Use `or` when expressing logical alternatives, such as a string or a number. Use
`oneOf` when describing a collection of possible types, such as the allowed
types of a scalar value. Both use any-match semantics, so the choice is
primarily about readability rather than runtime behavior.

Use `not(...)` when you want the complement of an existing guard or refinement.

### 4. Validate object shapes

Use `struct` for plain-object payloads. Keys are required by default.

```ts
import { isNumber, isString, optional, optionalKey, struct } from 'is-kit';

const isProfile = struct(
  {
    id: isNumber,
    name: isString,
    bio: optionalKey(isString)
  },
  { exact: true }
);

const isConfig = struct({
  label: isString,
  subtitle: optional(isString),
  note: optionalKey(optional(isString))
});
```

`optional(guard)` and `optionalKey(guard)` answer different questions.
`optional` is about the value: the key must be there, but it may hold
`undefined`. `optionalKey` is about the key: it may be missing, but when it is
there the value must pass the guard. Here is how each one treats `tag` in
`struct({ id: isNumber, tag: ... })`:

| Field schema                           | `{ id: 1, tag: 'hello' }` | `{ id: 1, tag: undefined }` | `{ id: 1 }` | Inferred `tag`              |
| -------------------------------------- | ------------------------- | --------------------------- | ----------- | --------------------------- |
| `tag: optional(isString)`              | ✅                        | ✅                          | ❌          | `tag: string \| undefined`  |
| `tag: optionalKey(isString)`           | ✅                        | ❌                          | ✅          | `tag?: string`              |
| `tag: optionalKey(optional(isString))` | ✅                        | ✅                          | ✅          | `tag?: string \| undefined` |

If you come from a schema library where `.optional()` accepts both a missing
key and `undefined`, the match is `optionalKey(optional(guard))`.

The difference shows up with API and JSON payloads. Building an object from a
maybe-undefined variable keeps the key, and `JSON.stringify` drops it:

```ts
const tag: string | undefined = undefined;
const payload = { id: 1, tag }; // { id: 1, tag: undefined }, the key is present

struct({ id: isNumber, tag: optionalKey(isString) })(payload); // false

const received = JSON.parse(JSON.stringify(payload)); // { id: 1 }, the key is gone
struct({ id: isNumber, tag: optional(isString) })(received); // false
```

So a guard that checks objects you build in code and the same objects after a
JSON round trip needs `optionalKey(optional(guard))` for fields that may be
`undefined`.

#### Conditional schema fields

When a schema field is conditionally defined using `optionalKey()` or a regular
guard, is-kit infers the property as optional if any possible field definition
allows it to be absent.

```ts
function makeGuard(mode: boolean) {
  return struct({
    tag: mode ? optionalKey(isString) : isString
  });
}
```

The inferred success type is:

```ts
{
  readonly tag?: string;
}
```

This conservative inference accounts for all possible schema configurations
without incorrectly guaranteeing property presence.

##### False-branch limitation

The inferred type describes successful validation, but it does not necessarily
describe the exact set of values accepted by a dynamically selected schema.

```ts
const guard = makeGuard(false);

function example(value: { tag?: string } | number) {
  if (!guard(value)) {
    // TypeScript narrows value to number.
    // However, value could still be {} at runtime.
  }
}

example({});
```

Avoid relying on negative narrowing when the selected schema accepts only a
subset of its inferred type.

This limitation is part of the existing two-sided predicate contract and is
tracked in [#591](https://github.com/necoz-oss/is-kit/issues/591).

Use `struct(schema, { exact: true })` when extra own enumerable string keys
should be rejected. Exact mode follows `Object.keys(...)` semantics, so symbol
keys and non-enumerable properties are outside its key matching.

Schemas themselves must use own enumerable string keys. `struct` rejects
symbol-keyed, non-enumerable, and inherited schema fields so its runtime checks
match the inferred type.

### 5. Validate arrays, tuples, maps, sets, and records

Collection combinators keep your element guards reusable.

```ts
import {
  arrayOf,
  isNumber,
  isString,
  mapOf,
  nonEmptyArrayOf,
  recordOf,
  setOf,
  tupleOf
} from 'is-kit';

const isStringArray = arrayOf(isString);
const isNonEmptyTagList = nonEmptyArrayOf(isString);
const isPoint = tupleOf(isNumber, isNumber);
const isTagSet = setOf(isString);
const isScoreMap = mapOf(isString, isNumber);
const isStringRecord = recordOf(isString, isString);
```

Use `oneOfValues` for unions of literal primitives.

```ts
import { oneOfValues } from 'is-kit';

const isStatus = oneOfValues('draft', 'published', 'archived');
```

### 6. Validate recursive structures

Use `lazy` when a guard needs to refer to itself. The factory runs on first use,
and the resulting guard is cached.

```ts
import { arrayOf, isString, lazy, typedStruct } from 'is-kit';
import type { Predicate } from 'is-kit';

type Tree = {
  readonly value: string;
  readonly children: readonly Tree[];
};

const isTree: Predicate<Tree> = lazy(() =>
  typedStruct<Tree>()({
    value: isString,
    children: arrayOf(isTree)
  })
);
```

`lazy` does not detect circular references in the input value.

### 7. Refine properties on existing types

Use the property helpers when an object is already typed and one child value
needs additional narrowing.

```ts
import { isString, refineDefinedKey, refineIndex, refineKey } from 'is-kit';

type Item = {
  readonly value: string | number;
  readonly label?: string | number;
};

const hasStringValue = refineKey('value', isString);
const hasDefinedStringLabel = refineDefinedKey('label', isString);
const hasStringAtZero = refineIndex(0, isString);

declare const items: readonly Item[];
const textItems = items.filter(hasStringValue);
// Array<Item & Record<'value', string>>
```

The important part is reusable parent narrowing: the predicate retains both
the original `Item` type and the checked property type through `filter`,
`find`, and control-flow branches without a handwritten intersection
annotation.

- `refineKey` refines one required property using normal property access.
- `refineDefinedKey` returns `false` for a missing or `undefined` property.
- `refineIndex` returns `false` for an out-of-bounds, sparse, or `undefined`
  own element.

The property helpers accept inherited values and accessors. The index helper
requires an own element so a sparse hole cannot pass through an inherited
numeric property.

Each key or index must identify one concrete runtime location. This keeps one
successful lookup from incorrectly narrowing multiple properties.

See [Refine properties on existing TypeScript
types](https://is-kit.dev/guides/refine-properties-on-existing-types) for
required, optional, indexed, nested, and literal examples. The TypeScript
Compiler API is one advanced application of this generic pattern.

### 8. Handle null and undefined explicitly

Use the nullish helpers to say exactly what is allowed.

```ts
import {
  isNil,
  isNotNil,
  isString,
  nonNull,
  nullable,
  nullish,
  optional,
  required
} from 'is-kit';

const isNullableString = nullable(isString);
const isNullishString = nullish(isString);
const isOptionalString = optional(isString);
const isDefinedString = required(optional(isString));
const isNonNullString = nonNull(nullable(isString));

isNil(null); // true
isNil(undefined); // true
isNil(0); // false

const values: Array<string | null | undefined> = ['value', null, undefined];
const presentValues = values.filter(isNotNil); // string[]
```

Use `isNil` for a direct nullish check instead of hand-rolling
`isNull(x) || isUndefined(x)`. Use `isNotNil` for the inverse check or to
remove nullish values while preserving `Array.prototype.filter` narrowing.

### 9. Validate or assert unknown input

Use `safeParse` when you want a result object, and `assert` when invalid data should stop execution.

```ts
import { assert, isString, safeParse } from 'is-kit';

declare const input: unknown;

const parsed = safeParse(isString, input);

if (parsed.valid) {
  parsed.value.toUpperCase();
}

assert(isString, input, 'Expected a string');
input.toUpperCase();
```

### Standard Schema interoperability

Use `toStandardSchema` to pass an existing guard to a Standard Schema consumer,
such as [TanStack Form](https://tanstack.com/form/latest/docs/framework/react/guides/validation):

```ts
import { useForm } from '@tanstack/react-form';
import { isString, struct, toStandardSchema } from 'is-kit';

const userSchema = toStandardSchema(struct({ name: isString }));
const form = useForm({
  defaultValues: { name: '' },
  validators: { onChange: userSchema },
  onSubmit: async ({ value }) => console.log(value)
});
```

The adapter validates synchronously and preserves accepted values. A guard that
returns `false` produces a generic `Invalid value` issue without a field path;
an exception thrown by the guard propagates unchanged, as with `safeParse`.
The original guard remains available for ordinary narrowing and composition.

To use an existing Zod or Valibot schema with is-kit, await Standard Schema
validation and continue with the returned output. See
[Use Standard Schema validators with is-kit](https://is-kit.dev/guides/use-standard-schema-validators).

### 10. Decode and validate JSON input

Use `safeJsonParse` at a JSON text boundary. It decodes the text, treats the
result as `unknown`, and only returns the value after the guard accepts it.
Invalid JSON and guard mismatches both return `{ valid: false }`; values are not
coerced to satisfy the guard.

```ts
import { isString, safeJsonParse, typedStruct } from 'is-kit';

type User = {
  id: string;
  name: string;
};

const isUser = typedStruct<User>()({
  id: isString,
  name: isString
});

declare const input: string;
const result = safeJsonParse(input, isUser);

if (result.valid) {
  result.value.name.toUpperCase();
}
```

`safeJsonParse` is a decode-then-guard helper. It does not perform schema
coercion and does not depend on a transport or schema format such as HTTP or
OpenAPI.

Because `safeJsonParse` delegates decoding to native `JSON.parse` before
evaluating the guard, numeric literals are already converted to IEEE 754
`number` values by the time `guard` runs (for example, `'9007199254740993'`
decodes to `9007199254740992`, which still passes `isNumber`, though it fails
`isSafeInteger` because it exceeds `Number.MAX_SAFE_INTEGER`). `isSafeInteger`
also only validates the decoded value—for instance, `'1.0000000000000001'`
decodes to `1`, which passes `isSafeInteger` despite the loss of precision.
Represent large integers, IDs, or exact monetary amounts as JSON strings
(`isString`) if exact precision is required.

### 11. Validate an exhaustive discriminated union

Use `discriminatedUnion<T>()` with `typedStruct` to keep both the branch
fields and the union coverage aligned with an existing TypeScript type.

```ts
import {
  discriminatedUnion,
  discriminatedUnionWithFallback,
  isNumber,
  oneOfValues,
  typedStruct
} from 'is-kit';

type Event =
  { kind: 'click'; x: number; y: number } | { kind: 'scroll'; delta: number };

const eventUnion = discriminatedUnion<Event>();

export const isEvent = eventUnion('kind', ['click', 'scroll'], {
  click: typedStruct<Extract<Event, { kind: 'click' }>>()({
    kind: oneOfValues('click'),
    x: isNumber,
    y: isNumber
  }),
  scroll: typedStruct<Extract<Event, { kind: 'scroll' }>>()({
    kind: oneOfValues('scroll'),
    delta: isNumber
  })
});
```

The value tuple and object keys must each exactly match the union's
discriminant values, so adding or removing an `Event` member produces a type
error until both are updated. The tuple makes finite coverage explicit, so
broad `string`, `number`, and `symbol` discriminants and infinite
template-literal types are rejected. Boolean branches use the `true` and
`false` object keys, which is useful for `Result` types with an `ok` field.
Discriminants that would coerce to the same object key, such as `1` and `'1'`,
are rejected because they cannot be represented as separate branches.
For a `__proto__` discriminant, write the branch as `['__proto__']: guard` (or
use a null-prototype map); the uncomputed object-literal form changes the
object's prototype instead of creating a branch entry.

#### Classify explicit fallback variants

Use `discriminatedUnionWithFallback<T>()` when an input may contain future
discriminant values. Known branches remain exhaustive. An undeclared own
primitive discriminant instead calls `fallback.create`, which returns payload
for one canonical fallback tag or `undefined` to mark the input invalid. The
payload must be an own data-field plain record with an `Object.prototype` or
null prototype; arrays, dates, functions, class instances, custom prototypes,
accessor fields, and function fields are rejected so the decoded value always
matches its object shape. Dictionary
payload _types_ with broad or patterned index signatures are also unsupported;
use a finite object shape for each fallback variant.

```ts
const classifyEvent = discriminatedUnionWithFallback<Event>()(
  'kind',
  ['click', 'scroll'],
  {
    click: typedStruct<Extract<Event, { kind: 'click' }>>()({
      kind: oneOfValues('click'),
      x: isNumber,
      y: isNumber
    }),
    scroll: typedStruct<Extract<Event, { kind: 'scroll' }>>()({
      kind: oneOfValues('scroll'),
      delta: isNumber
    })
  },
  {
    tag: 'unknown',
    create: (input, originalKind) => ({ input, originalKind })
  }
);

const result = classifyEvent(value);
if (result.valid) {
  const event = result.value;
  // Event member | { kind: 'unknown'; input: unknown; originalKind: PropertyKey | boolean }
}
```

The fallback tag must be one literal with a distinct runtime key from every
known discriminant, so a known `1` also reserves the tag `'1'` (and `true`
reserves `'true'`). The classifier determines whether a raw discriminant is
known before converting it to a branch key, then writes the fallback tag after
creating its payload. A malformed known branch, missing or inherited
discriminant, non-primitive discriminant, or non-plain fallback payload returns
`{ valid: false }` without producing a fallback variant.

### 12. Narrow object keys

Use key helpers when the important part of a value is one property.

```ts
import {
  hasKey,
  hasKeys,
  isNumber,
  isString,
  narrowKeyTo,
  oneOfValues,
  struct
} from 'is-kit';

const isUser = struct({
  id: isNumber,
  name: isString,
  role: oneOfValues('admin', 'member', 'guest')
});

const hasRole = hasKey('role');
const hasRoleAndId = hasKeys('role', 'id');
const byRole = narrowKeyTo(isUser, 'role');
const isAdmin = byRole('admin');

const value: unknown = { id: 1, name: 'nyaomaru', role: 'admin' };

if (hasRole(value)) {
  value.role;
}

if (hasRoleAndId(value)) {
  value.role;
  value.id;
}

if (isAdmin(value)) {
  value.role;
  value.name;
}
```

Singleton literal keys preserve key-specific narrowing. Union, broad, patterned,
or branded key domains remain usable as runtime checks, but they narrow only to
an object—or to the base guard type for `narrowKeyTo`—because one runtime key
cannot prove that every possible key was checked.

## 🌍 Real-world use cases

Here are the kinds of problems `is-kit` is especially good at solving:

### Typed object guard checks

```ts
import {
  isNumber,
  isString,
  optionalKey,
  safeParse,
  typedStruct
} from 'is-kit';

type PostResponse = ApiResponse<'/posts/{id}', 'get'>;

const isPost = typedStruct<PostResponse>()({
  id: isNumber,
  title: isString,
  summary: optionalKey(isString)
});

const payload: unknown = await fetchPost();
const parsed = safeParse(isPost, payload);

if (parsed.valid) {
  renderPost(parsed.value);
}
```

`typedStruct<T>()` is a small helper for keeping hand-written `struct` guards in
sync with an existing object type. Optional keys in `T` must still be declared
with `optionalKey(...)`; this makes drift visible when the target type changes.
OpenAPI-generated response types are one useful case, but the helper is not an
OpenAPI validator or schema generator. Drift detection is limited to
string-keyed properties; numeric and symbol properties are excluded from the
checked shape and cannot be validated by the resulting guard.

### Safe array filtering

```ts
import { isNumber } from 'is-kit';

const values: unknown[] = [1, 'two', 3];
const numbers = values.filter(isNumber);
```

### Narrowing by discriminant

```ts
import { isNumber, isString, narrowKeyTo, oneOfValues, struct } from 'is-kit';

const isEvent = struct({
  type: oneOfValues('click', 'submit'),
  label: isString,
  timestamp: isNumber
});

const byType = narrowKeyTo(isEvent, 'type');
const isSubmitEvent = byType('submit');
```

## 🎯 API Overview

The library is organized around a few small building blocks:

- **Primitives**: `isString`, `isNumber`, `isBoolean`, `isInteger`, ...
- **Composition**: `define`, `and`, `andAll`, `or`, `not`, `oneOf`
- **Object shapes**: `struct`, `typedStruct`, `discriminatedUnion`, `optionalKey`, `hasKey`, `hasKeys`, `narrowKeyTo`, `refineKey`, `refineDefinedKey`, `refineIndex`
- **Collections**: `arrayOf`, `nonEmptyArrayOf`, `tupleOf`, `setOf`, `mapOf`, `recordOf`
- **Literals**: `oneOfValues`, `equals`, `equalsBy`, `equalsKey`
- **Nullish handling**: `isNil`, `isNotNil`, `nullable`, `nonNull`, `nullish`, `optional`, `required`
- **Result helpers**: `safeParse`, `safeParseWith`, `safeJsonParse`, `assert`

For the full API list and dedicated pages, use the docs site below.

### Public types

Start with the primary types for guard authoring, validation, and schema inference:

- `Predicate`, `Guard`, `Refinement`, `Refine`, `ParseResult`, `Primitive`
- `InferSchema`, `StructOptions`, `TypedStructShape`, `TypedStructFields`

Advanced building blocks support reusable wrappers and type-level extensions:

- `GuardedOf`, `GuardedWithin`, `OutOfGuards`, `RefineChain`, `ChainResult`
- `OptionalSchemaField`, `SchemaField`, `Schema`, `NoExtraKeys`
- `OptionalObjectKeys`, `RequiredObjectKeys`

Both groups are supported public API and follow semantic versioning. The
classification only controls discoverability. `SchemaShape` remains internal
and is not exported from the package root.

### v2 migration notice

Six low-level utility adapters remain available in v1 for compatibility but are
deprecated and will no longer be exported from the package root in v2:

| Deprecated export         | Migration path                                                         |
| ------------------------- | ---------------------------------------------------------------------- |
| `everyArrayValue`         | Use `Array.prototype.every` or the `arrayOf` guard.                    |
| `everyTupleValue`         | Use the `tupleOf` guard or compare tuple values directly.              |
| `everySetValue`           | Use the `setOf` guard or iterate the set directly.                     |
| `everyMapEntry`           | Use the `mapOf` guard or iterate the map directly.                     |
| `everyOwnEnumerableEntry` | Use the `recordOf` guard or `Object.entries(value).every(...)`.        |
| `toBooleanPredicates`     | Use the original predicate array directly; this helper is an identity. |

The underlying internal helpers may remain in the implementation. Only their
public root exports are planned for removal.

## 📚 Full Documentation

For detailed API pages and more examples, see:

- [Practical guides](https://is-kit.dev/guides)
- [Design principles and non-goals](https://is-kit.dev/guides/design-principles)
- [Best practices for real projects](https://is-kit.dev/guides/best-practices)
- [Where to validate in a real application](https://is-kit.dev/guides/where-to-validate)
- [Keep hand-written type guards in sync with TypeScript types](https://is-kit.dev/guides/keep-type-guards-in-sync)
- [Refine properties on existing TypeScript types](https://is-kit.dev/guides/refine-properties-on-existing-types)
- [Advanced property refinement with the TypeScript Compiler API](https://is-kit.dev/guides/typescript-compiler-api)
- [Validate unknown without a schema library](https://is-kit.dev/guides/validate-unknown-without-schema-library)
- [Use Standard Schema validators with is-kit](https://is-kit.dev/guides/use-standard-schema-validators)
- [API reference](https://is-kit.dev/api-reference)
- [Documentation home](https://is-kit.dev/)

Start with [How to safely filter null and undefined from arrays in
TypeScript](https://is-kit.dev/guides/filter-null-and-undefined).

## 🌱 Ecosystem

Discover independent community-built tools and projects on the [Ecosystem page](https://is-kit.dev/ecosystem).

- **is-kit Playground** (public alpha), by [@skmoniri](https://github.com/skmoniri): Explore guards, schemas, collections, unions, and TypeScript narrowing interactively. [Try the playground](https://skmoniri.github.io/is-kit-playground/) · [Source](https://github.com/skmoniri/is-kit-playground). This is an independent community project, not an official is-kit product. Do not execute untrusted or sensitive code in the playground.

## Compatibility

is-kit requires Node.js 22 or later. CI validates the packed npm artifact on
Node.js 22.x and 24.x with native ESM, CommonJS, and strict TypeScript
NodeNext consumers.

## 👨‍💻 Development

Requires Node 22.23.4 and pnpm 11.2.2.

- `pnpm lint`
- `pnpm build`
- `pnpm test`
- `pnpm test:types`
- `pnpm test:package`

See `DEVELOPER.md` for setup details and `CONTRIBUTING.md` for the contribution workflow.

Pick a guard, compose it, and ship with confidence 🚀

## Star History

<a href="https://www.star-history.com/?repos=necoz-oss%2Fis-kit&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=necoz-oss/is-kit&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=necoz-oss/is-kit&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=necoz-oss/is-kit&type=date&legend=top-left" />
 </picture>
</a>
