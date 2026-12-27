# Changelog

All notable changes to this project will be documented in this file.

This project adheres to [Keep a Changelog](https://keepachangelog.com/) and [SemVer](https://semver.org/).

---

## [Unreleased]

## [v1.18.2] - 2026-12-27

This release focuses on more accurate type inference, consistent runtime behavior, broader TypeScript compatibility, and a stronger foundation for reliable validation. 🚀

We've also received many wonderful contributions from the community since v1.18.1!

### 🛡️ More Accurate Conditional Schema Inference

When building a schema dynamically, a field can be either required or optional depending on a condition.

```ts
const user = struct({
  name: isString,
  nickname: condition ? optionalKey(isString) : isString
});
```

Previously, TypeScript could infer `nickname` as required, even though the runtime schema might accept an object without it.

With v1.18.2, the inferred type correctly accounts for both possibilities.

```ts
type User = Readonly<{
  name: string;
  nickname?: string;
}>;
```

The runtime behavior remains unchanged.

This improvement brings the inferred schema type closer to what is-kit actually validates, especially when constructing reusable and dynamic schemas.

https://github.com/necoz-oss/is-kit/pull/603

### 🔧 More Consistent Boolean Results

Validation functions should return actual booleans.

We've improved the runtime consistency of the following helpers:

- `nullable()`
- `nonNull()`
- `nullish()`
- `optional()`
- `required()`
- `predicateToRefine()`

Even when a JavaScript callback unexpectedly returns a truthy or falsy non-boolean value, these wrappers now return `true` or `false`.

Existing short-circuiting behavior is preserved.

Thanks to @AlirezaFereydoni for helping us make these contracts more consistent!

https://github.com/necoz-oss/is-kit/pull/629

### 🌍 Better Cross-Realm Compatibility

JavaScript objects can originate from different realms, such as browser iframes or Node.js VM contexts.

Previously, `discriminatedUnionWithFallback()` could reject an otherwise valid plain-object fallback payload because its prototype belonged to another realm.

We've improved this behavior while retaining checks against unsupported custom prototypes, inherited fields, accessors, and methods.

Thanks to @AlirezaFereydoni for improving compatibility across JavaScript environments!

https://github.com/necoz-oss/is-kit/pull/630

### 💙 Expanded TypeScript 7.1 Compatibility Coverage

is-kit continues to evolve alongside TypeScript.

We've expanded our compatibility matrix to include TypeScript 7.1 and strengthened regression tests against the public declarations of the packed library.

The compatibility tests cover important contracts such as:

- Guard and Check composition.
- Successful output inference.
- Schema inference.
- Public callable compatibility.
- Existing control-flow narrowing.

We've also expanded our TypeScript Compiler API guide to demonstrate how TypeScript's AST guards can be composed with is-kit.

Small guards. Powerful composition. Even when working with TypeScript itself!

https://github.com/necoz-oss/is-kit/pull/601

https://github.com/necoz-oss/is-kit/pull/622

### 📦 Stronger Tree-Shaking Guarantees

In v1.18.1, we significantly reduced the amount of unused initialization code retained in consumer bundles.

In this release, we've focused on protecting those improvements.

We've expanded our bundle-size benchmarking infrastructure to compare published versions of is-kit across different bundlers and representative usage patterns.

We've also strengthened regression coverage for:

- PURE annotation preservation in packed ESM and CommonJS artifacts.
- Elimination of unused guard initializers.
- Intrinsic capture behavior for retained guards.
- Preservation of observable argument side effects.
- Factories that may throw during construction.

Performance improvements are valuable, but they should never come at the expense of correctness.

Thanks to @naheel0 for helping us protect these guarantees!

https://github.com/necoz-oss/is-kit/pull/607

https://github.com/necoz-oss/is-kit/pull/662

### 🤝 Better Standard Schema Interoperability

Since joining Standard Schema, we've continued exploring how is-kit can work alongside other validation libraries.

Our documentation now includes more practical examples of working with:

- is-kit
- Zod
- Valibot
- ArkType

The new guide demonstrates successful validation, nested validation failures, issue paths, and differences in returned object identity.

We've also documented safe reverse interoperability, including how to consume Standard Schema validators without incorrectly treating every validator as a two-sided TypeScript Guard.

Executable documentation tests help keep these examples accurate as the ecosystem evolves.

Thanks to @naheel0 and @kanishk-dodeja for helping us build better connections across the validation ecosystem!

https://github.com/necoz-oss/is-kit/pull/610

https://github.com/necoz-oss/is-kit/pull/643

https://github.com/necoz-oss/is-kit/pull/655

https://github.com/necoz-oss/is-kit/pull/659

### 📚 Clearer Documentation, Better Accessibility

Understanding a validation library should be just as approachable as using it.

We've expanded our documentation around:

- Guard and Check narrowing behavior.
- TypeScript errors when composing guards.
- Callable compatibility and custom adapters.
- Collection validation and overridden iterators.
- Exception propagation during validation.

Our documentation website has also received several accessibility and usability improvements, including better color contrast, reduced-motion support, and clearer feedback when copying code examples fails.

Thanks to @Riyanshverma, @chenxiaokeng666-prog, @akysil, @ezherulutas, and @AlirezaFereydoni for making is-kit more approachable!

### 🧪 Small Tests, Stronger Guarantees

A large part of this release comes from community-driven regression tests.

Together, we've strengthened coverage for:

- `equalsKey()` and its `Object.is` equality semantics.
- `isPromiseLike()` runtime behavior.
- Discriminated union branch invocation.
- Exception propagation in collection and struct validators.
- Property refinement callback invocation and exceptions.
- `safeJsonParse()` guard invocation counts and decoded object identity.

These tests protect small but important guarantees that developers depend on.

We've also introduced Dependabot configuration for documentation dependencies, workspace tooling, and GitHub Actions to support ongoing maintenance.

Every regression test helps us build a more reliable foundation for the future.

### 🐈 Looking Ahead to v2

We're currently preparing the next major version of is-kit.

One of our main goals is to make the distinction between two-sided Guards and success-only Checks more consistent throughout the library.

We're carefully reviewing existing contracts, composition behavior, migration ergonomics, and the limitations of TypeScript's type system.

However, these planned breaking changes are not part of v1.18.2.

Guards remain the foundation of is-kit, and we want to preserve the simplicity and composability that make the library useful.

You can follow the ongoing design discussion here:

https://github.com/necoz-oss/is-kit/issues/591

### 💚 Thank You, Contributors!

A big thank you to everyone who contributed to this release!

- **[@Riyanshverma](https://github.com/Riyanshverma)** — composition documentation, narrowing guidance, and tuple regression tests.
- **[@ezherulutas](https://github.com/ezherulutas)** — equality, PromiseLike, discriminated union tests, and copy-button feedback.
- **[@chenxiaokeng666-prog](https://github.com/chenxiaokeng666-prog)** — collection validation documentation.
- **[@briandicky09](https://github.com/briandicky09)** — Map guard exception coverage.
- **[@AlirezaFereydoni](https://github.com/AlirezaFereydoni)** — runtime fixes, cross-realm compatibility, accessibility improvements, and internal cleanup.
- **[@naheel0](https://github.com/naheel0)** — Standard Schema interoperability, packed artifact regression tests, and dependency maintenance.
- **[@Aarpit688](https://github.com/Aarpit688)** — Set guard exception coverage.
- **[@shreyanshverma7](https://github.com/shreyanshverma7)** — array and struct guard exception coverage.
- **[@Arjun2066](https://github.com/Arjun2066)** — property refinement regression tests.
- **[@akysil](https://github.com/akysil)** — collection exception propagation documentation.
- **[@kanishk-dodeja](https://github.com/kanishk-dodeja)** — nested Standard Schema validation examples.
- **[@sreevatsa33](https://github.com/sreevatsa33)** — safeJsonParse invocation and decoded-value regression tests.

And to everyone who has starred is-kit, reported an issue, shared an idea, or simply tried the library — thank you so much!!!

We recently reached **300 GitHub Stars** together! ⭐🎉

It's wonderful to see so many developers helping a small library grow, one contribution at a time.

Happy Type Guarding! 😸💚🐈

### Fixed

- preserve optionality in conditional struct field inference by @nyaomaru in [#603](https://github.com/necoz-oss/is-kit/pull/603)
  - Why: Fix `struct()` inference so a field that may be absent at runtime is not inferred as unconditionally required when the schema is built from a mixed `optionalKey()` / Guard union.
- show and announce copy failures in the code copy button by @ezherulutas in [#625](https://github.com/necoz-oss/is-kit/pull/625)
  - Why: The documentation site's code copy button currently silently handles clipboard write failures. Users should receive clear feedback when copying fails and be able to retry.
- coerce nullish and predicateToRefine results to boolean by @AlirezaFereydoni in [#629](https://github.com/necoz-oss/is-kit/pull/629)
- dim muted-foreground token by @AlirezaFereydoni in [#632](https://github.com/necoz-oss/is-kit/pull/632)
- remove unused Button with invisible focus label by @AlirezaFereydoni in [#634](https://github.com/necoz-oss/is-kit/pull/634)
- honor prefers-reduced-motion by @AlirezaFereydoni in [#635](https://github.com/necoz-oss/is-kit/pull/635)
- use border token for default borders by @AlirezaFereydoni in [#636](https://github.com/necoz-oss/is-kit/pull/636)
  - Why: , *::before, *::after { border-color: rgb(var(--primary)); }` forced every default border to `--primary`, so editing `--border` had no effect.
- drop dead background classes from code block by @AlirezaFereydoni in [#640](https://github.com/necoz-oss/is-kit/pull/640)
- remove unused failing color tokens by @AlirezaFereydoni in [#633](https://github.com/necoz-oss/is-kit/pull/633)
  - Why: Remove unused `:root` color tokens whose pairs fail WCAG contrast, plus an unmapped hover token. `--destructive` stays, because the copy button uses it.
- accept cross-realm plain objects as fallback payloads by @AlirezaFereydoni in [#630](https://github.com/necoz-oss/is-kit/pull/630)

### Changed

- remove unused label, card parts and dark theme by @AlirezaFereydoni in [#638](https://github.com/necoz-oss/is-kit/pull/638)
  - Why: Problem.** Several shadcn-generated pieces were never used. They add maintenance surface, a dependency, and a second set of colour tokens that can drift from `:root`.
- remove unused tab auto-advance by @AlirezaFereydoni in [#639](https://github.com/necoz-oss/is-kit/pull/639)
- remove unused object tag constants by @AlirezaFereydoni in [#641](https://github.com/necoz-oss/is-kit/pull/641)

### Docs

- 1.18.1 by @github-actions[bot] in [#599](https://github.com/necoz-oss/is-kit/pull/599)
- explain guard composition TypeScript errors by @Riyanshverma in [#604](https://github.com/necoz-oss/is-kit/pull/604)
- clarify callable compatibility and custom adapter limitations by @nyaomaru in [#606](https://github.com/necoz-oss/is-kit/pull/606)
- document safe reverse Standard Schema interoperability by @nyaomaru in [#610](https://github.com/necoz-oss/is-kit/pull/610)
- clarify collection guard behavior with overridden iterators by @chenxiaokeng666-prog in [#620](https://github.com/necoz-oss/is-kit/pull/620)
- demonstrate TypeScript 7.1 AST guard composition by @nyaomaru in [#622](https://github.com/necoz-oss/is-kit/pull/622)
- add Guard and Check narrowing reference by @Riyanshverma in [#624](https://github.com/necoz-oss/is-kit/pull/624)
- add Standard Schema adapter conformance checklist by @naheel0 in [#643](https://github.com/necoz-oss/is-kit/pull/643)
- clarify exception propagation in collection guards by @akysil in [#653](https://github.com/necoz-oss/is-kit/pull/653)
- show nested Standard Schema validation results by @kanishk-dodeja in [#655](https://github.com/necoz-oss/is-kit/pull/655)
- include ArkType in Standard Schema comparison by @naheel0 in [#659](https://github.com/necoz-oss/is-kit/pull/659)

### Test

- add TypeScript 7.1 to the compatibility matrix by @nyaomaru in [#601](https://github.com/necoz-oss/is-kit/pull/601)
- bench: expand tree-shaking benchmarks across bundlers by @nyaomaru in [#607](https://github.com/necoz-oss/is-kit/pull/607)
- cover tupleOf element guard exceptions by @Riyanshverma in [#608](https://github.com/necoz-oss/is-kit/pull/608)
- verify equalsKey uses Object.is semantics by @ezherulutas in [#617](https://github.com/necoz-oss/is-kit/pull/617)
- cover isPromiseLike runtime contract by @ezherulutas in [#621](https://github.com/necoz-oss/is-kit/pull/621)
- pin discriminatedUnion branch invocation by @ezherulutas in [#623](https://github.com/necoz-oss/is-kit/pull/623)
- verify guard exceptions propagate unchanged by @briandicky09 in [#626](https://github.com/necoz-oss/is-kit/pull/626)
- verify value guard exceptions propagate unchanged by @Aarpit688 in [#649](https://github.com/necoz-oss/is-kit/pull/649)
- verify guard exceptions propagate unchanged by @shreyanshverma7 in [#650](https://github.com/necoz-oss/is-kit/pull/650)
- verify required guard exceptions propagate unchanged by @shreyanshverma7 in [#651](https://github.com/necoz-oss/is-kit/pull/651)
- verify property refinement exceptions propagate by @Arjun2066 in [#652](https://github.com/necoz-oss/is-kit/pull/652)
- verify PURE annotation preservation in packed artifacts by @naheel0 in [#662](https://github.com/necoz-oss/is-kit/pull/662)
- Test/safe json parse guard invocation by @sreevatsa33 in [#667](https://github.com/necoz-oss/is-kit/pull/667)

### Chore

- configure Dependabot for docs and actions by @naheel0 in [#663](https://github.com/necoz-oss/is-kit/pull/663)
- bump actions/checkout from 6 to 7 by @dependabot[bot] in [#668](https://github.com/necoz-oss/is-kit/pull/668)
- bump pnpm/action-setup from 4 to 6 by @dependabot[bot] in [#669](https://github.com/necoz-oss/is-kit/pull/669)
- bump actions/github-script from 8 to 9 by @dependabot[bot] in [#670](https://github.com/necoz-oss/is-kit/pull/670)
- bump the docs-site group with 9 updates by @dependabot[bot] in [#671](https://github.com/necoz-oss/is-kit/pull/671)
- bump the workspace-tooling group across 1 directory with 5 updates by @dependabot[bot] in [#672](https://github.com/necoz-oss/is-kit/pull/672)
- Release: 1.18.2 by @github-actions[bot] in [#674](https://github.com/necoz-oss/is-kit/pull/674)

### New Contributors

* @Riyanshverma made their first contribution in https://github.com/necoz-oss/is-kit/pull/604
* @ezherulutas made their first contribution in https://github.com/necoz-oss/is-kit/pull/617
* @chenxiaokeng666-prog made their first contribution in https://github.com/necoz-oss/is-kit/pull/620
* @briandicky09 made their first contribution in https://github.com/necoz-oss/is-kit/pull/626
* @AlirezaFereydoni made their first contribution in https://github.com/necoz-oss/is-kit/pull/629
* @Aarpit688 made their first contribution in https://github.com/necoz-oss/is-kit/pull/649
* @shreyanshverma7 made their first contribution in https://github.com/necoz-oss/is-kit/pull/650
* @Arjun2066 made their first contribution in https://github.com/necoz-oss/is-kit/pull/652
* @akysil made their first contribution in https://github.com/necoz-oss/is-kit/pull/653
* @kanishk-dodeja made their first contribution in https://github.com/necoz-oss/is-kit/pull/655
* @sreevatsa33 made their first contribution in https://github.com/necoz-oss/is-kit/pull/667
* @dependabot[bot] made their first contribution in https://github.com/necoz-oss/is-kit/pull/668

[v1.18.2]: https://github.com/necoz-oss/is-kit/compare/v1.18.1...v1.18.2
**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.18.1...v1.18.2

## [v1.18.1] - 2026-12-18

This release focuses on making is-kit lighter in production, improving type safety, and clarifying the guarantees behind runtime validation 🚀

### 🚀 Smaller Bundles, Less Unused Code

One of is-kit's core goals is to let developers use only what they need.

But during our integration with Schema Benchmarks, we discovered that some unused guard initializers were still included in consumer bundles.

Even when you imported just one guard, bundlers could retain initialization code for other guards.

We've improved that!

```ts
import { isString } from 'is-kit';

globalThis.__sink = isString;
```

Here are the results from our esbuild benchmark:

| Bundle size | v1.18.0 | v1.18.1 | Reduction |
| --- | ---: | ---: | ---: |
| Unminified | 5,760 B | 352 B | 93.9% |
| Minified | 2,381 B | 103 B | 95.7% |
| Minified + gzip | 1,034 B | 108 B | 89.6% |

That's a **95.7% reduction** in the minified bundle for this example! 🎉

We've added targeted purity annotations to safely eliminate unused guard initializers while preserving the initialization behavior of retained guards.

No new runtime dependencies.
No new configuration.
Just better tree-shaking.

We've also introduced reproducible benchmarks and regression tests using esbuild and Rolldown to help protect these improvements in future releases.

These measurements are specific to the benchmark configuration and imported APIs. Actual bundle sizes will vary depending on your application.

Special thanks to @EskiMojo14 for identifying the issue and sharing valuable insights during our Schema Benchmarks integration!

https://github.com/necoz-oss/is-kit/pull/584

### 🛡️ More Accurate `equalsKey()` Narrowing

A guard should only promise what it actually validates.

Previously, the generic predicate returned by `equalsKey()` could allow callers to introduce additional properties that had never been checked at runtime.

The updated predicate narrows only the property it validates.

```ts
import { equalsKey } from 'is-kit';

const isWinston = equalsKey('name', 'Winston');

declare const input: unknown;

if (isWinston(input)) {
  input.name; // 'Winston'

  // Unchecked properties are not assumed to exist.
}
```

Properties already established in the input's type are still preserved through TypeScript's control-flow narrowing.

The runtime behavior remains unchanged.

**Compatibility note:** This correction may require changes in code that explicitly supplied generics to the returned predicate or depended on its previous callable type. It is an intentional type-safety correction and a strict SemVer compatibility exception for this patch release.

Thanks to @hasan2733 for improving the reliability of our type narrowing!

https://github.com/necoz-oss/is-kit/pull/574

### 📚 Clearer Guarantees, Better Documentation

Runtime validation is useful, but understanding what it does not guarantee is equally important.

This release improves our documentation around several subtle JavaScript and TypeScript behaviors.

#### Missing Keys vs. `undefined`

The Quick Start now explains the difference between:

- `optionalKey(isString)` — the key may be absent.
- `optionalKey(optional(isString))` — the key may be absent or explicitly contain `undefined`.

A small distinction that makes a big difference when validating form data and API payloads.

Thanks to @tridev-tej!

https://github.com/necoz-oss/is-kit/pull/585

#### Choosing Between `or()` and `oneOf()`

Both APIs express alternatives with the same runtime any-match behavior.

The README now explains when each name may be more natural, while acknowledging their type-signature differences.

Thanks to @Abdullah-5603!

https://github.com/necoz-oss/is-kit/pull/583

#### Understanding Object Validation

We've clarified that `recordOf()` validates all own string-keyed properties, including non-enumerable properties.

We've also documented that is-kit observes values during a validation call. It does not create an atomic snapshot, clone the input, or prevent subsequent changes.

This distinction matters when working with mutable objects, getters, and Proxies.

Thanks to @ardaemirokutan for improving our record validation documentation!

https://github.com/necoz-oss/is-kit/pull/550
https://github.com/necoz-oss/is-kit/pull/587

#### Numeric Guards and Value Constraints

We've expanded our guidance on false-branch narrowing for numeric guards and `isDate()`.

For example, `isPositive()` rejecting a negative number does not mean that the value is no longer a number.

When migrating to a Check, preserve the original runtime condition:

```ts
import {
  and,
  constraint,
  isNumberPrimitive
} from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((n: number) => Number.isFinite(n) && n > 0)
);
```

This accepts finite positive numbers without incorrectly excluding numbers in the false branch.

Guards remain the foundation of is-kit, and Checks provide an opt-in alternative for value constraints.

The remaining review of legacy predicate declarations is tracked separately in [#591](https://github.com/necoz-oss/is-kit/issues/591) for v2.

https://github.com/necoz-oss/is-kit/pull/590

### 🧪 Stronger Tests, More Reliable Validation

Our community has also strengthened regression coverage for two important areas:

- `oneOfValues()` preserves `Object.is` equality across both lookup strategies, including `NaN`, signed zero, symbol identity, mixed primitives, and empty collections.
- `constraint()` preserves the identity of frozen callbacks without invoking or modifying them during construction.

Thanks to @TRevanth29 and @tridev-tej for helping us protect these small but important guarantees!

### 💚 Thank You, Contributors!

A big thank you to everyone who contributed to this release!

- **[@hasan2733](https://github.com/hasan2733)** — improved `equalsKey` type safety.
- **[@ardaemirokutan](https://github.com/ardaemirokutan)** — clarified non-enumerable property validation.
- **[@Abdullah-5603](https://github.com/Abdullah-5603)** — improved the explanation of `or` and `oneOf`.
- **[@tridev-tej](https://github.com/tridev-tej)** — improved the Quick Start and strengthened frozen callback regression coverage.
- **[@TRevanth29](https://github.com/TRevanth29)** — strengthened `oneOfValues` equality regression coverage.

And a special thank you to [@EskiMojo14](https://github.com/EskiMojo14) for helping us discover the tree-shaking improvement!

Every bug report, question, documentation improvement, and test helps is-kit become a little better.

Happy Type Guarding! 😸💚

### Fixed

- prevent unchecked generic narrowing by @hasan2733 in [#574](https://github.com/necoz-oss/is-kit/pull/574)

### Changed

- improve tree-shaking of unused guard initializers by @nyaomaru in [#584](https://github.com/necoz-oss/is-kit/pull/584)
  - Why: Targeted `@__PURE__` annotations so unused guard initializers drop from downstream esbuild / Rolldown bundles

### Docs

- 1.18.0 by @github-actions[bot] in [#576](https://github.com/necoz-oss/is-kit/pull/576)
- clarify when to use or vs oneOf by @Abdullah-5603 in [#583](https://github.com/necoz-oss/is-kit/pull/583)
- document non-enumerable property validation by @ardaemirokutan in [#550](https://github.com/necoz-oss/is-kit/pull/550)
- clarify missing and undefined keys in the Quick Start by @tridev-tej in [#585](https://github.com/necoz-oss/is-kit/pull/585)
- clarify single-pass observation for ordinary data by @nyaomaru in [#587](https://github.com/necoz-oss/is-kit/pull/587)
- clarify false-branch limits for numeric guards by @nyaomaru in [#590](https://github.com/necoz-oss/is-kit/pull/590)

### Test

- cover oneOfValues equality by @TRevanth29 in [#586](https://github.com/necoz-oss/is-kit/pull/586)
- cover frozen callbacks in constraint by @tridev-tej in [#588](https://github.com/necoz-oss/is-kit/pull/588)

### Chore

- Release: 1.18.1 by @github-actions[bot] in [#592](https://github.com/necoz-oss/is-kit/pull/592)

### New Contributors

* @Abdullah-5603 made their first contribution in https://github.com/necoz-oss/is-kit/pull/583
* @ardaemirokutan made their first contribution in https://github.com/necoz-oss/is-kit/pull/550
* @TRevanth29 made their first contribution in https://github.com/necoz-oss/is-kit/pull/586

[v1.18.1]: https://github.com/necoz-oss/is-kit/compare/v1.18.0...v1.18.1
**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.18.0...v1.18.1

## [v1.18.0] - 2026-12-14

Type guards are great for answering a simple question

> **What type is this value?**

But sometimes, we want to ask a slightly different question

> **Does this value satisfy a particular condition?**

A number can be negative. A string can be empty. A perfectly valid object can still fail a business rule.

With v1.18.0, we're introducing **`Check` and `constraint()`** 🚀🚀🚀

It's a new way to express runtime value constraints without making unintended promises to TypeScript.

### 🐾 1. Why Do We Need Check?

Let's say we want to validate a positive number.

Previously, you might have written something like this:

```ts
import {
  and,
  isNumberPrimitive,
  predicateToRefine
} from 'is-kit';

const isPositive = and(
  isNumberPrimitive,
  predicateToRefine<number>((n) => n > 0)
);

function describe(value: number | string) {
  if (isPositive(value)) {
    // number
  } else {
    // TypeScript thinks this is a string.
    // But what happens when value is -1?
  }
}
```

A negative number is still a number!

TypeScript's type predicates make promises about both the true and false branches. However, a runtime value constraint doesn't necessarily describe the entire type.

This can lead to what is known as **false-branch unsoundness**.

What if we could keep the successful type information without making a promise about the false branch?

That's where `Check` comes in.

### ✨ 2. Meet `constraint()`

```ts
import {
  and,
  constraint,
  isNumberPrimitive
} from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);

// Check<unknown, number>

positive(42);   // true
positive(-1);   // false
positive('42'); // false
```

Unlike a Guard, a Check returns a boolean without narrowing the original input in either branch.

```ts
function describe(value: number | string) {
  if (positive(value)) {
    // number | string
  } else {
    // number | string
  }
}
```

So how do we obtain the validated type?

### 📦 3. Successful Evidence with `safeParse()`

`safeParse()` now understands Checks!

```ts
import { safeParse } from 'is-kit';

const result = safeParse(positive, 42);

if (result.valid) {
  result.value;
  // number
}
```

```ts
safeParse(positive, 42);
// { valid: true, value: 42 }

safeParse(positive, -1);
// { valid: false }
```

The successful result carries the validated type, while the original input remains unchanged.

No transformation. No coercion.

Just validation.

#### Reusable Parsers with `safeParseWith()`

You can also turn a Check into a reusable parser.

```ts
import { safeParseWith } from 'is-kit';

const parsePositive = safeParseWith(positive);

parsePositive(100);
// { valid: true, value: 100 }

parsePositive(-100);
// { valid: false }
```

Define once, reuse anywhere.

### 🧩 4. Small Checks, Bigger Possibilities

Checks can be composed using the existing `and()` API.

#### Guard + Check

```ts
import {
  and,
  constraint,
  isString
} from 'is-kit';

const nonempty = and(
  isString,
  constraint((s: string) => s.length > 0)
);

// Check<unknown, string>
```

#### Check + Check

```ts
const shortNonempty = and(
  nonempty,
  constraint((s: string) => s.length <= 10)
);

// Check<unknown, string>

safeParse(shortNonempty, 'Winston');
// { valid: true, value: 'Winston' }

safeParse(shortNonempty, '');
// { valid: false }
```

#### Check + Guard

```ts
import { oneOfValues } from 'is-kit';

const smallNumber = and(
  positive,
  oneOfValues(1, 2, 3)
);

// Check<unknown, 1 | 2 | 3>
```

Checks also support compatible conditional validator unions, preserving their successful type information.

```ts
function validate(useNumber: boolean, input: unknown) {
  const validator = useNumber ? positive : nonempty;

  return safeParse(validator, input);
  // ParseResult<number | string>
}
```

You can choose a validator at runtime without losing its successful type.

### 🐈 5. Real-World Example: Validating a Cat

Let's validate a cat's profile!

```ts
import {
  and,
  constraint,
  isNumberPrimitive,
  isString,
  safeParseWith,
  struct
} from 'is-kit';

const isCat = struct({
  name: isString,
  age: isNumberPrimitive
});

type Cat = {
  name: string;
  age: number;
};

const validCat = and(
  isCat,
  constraint((cat: Cat) =>
    cat.name.trim().length > 0 &&
    Number.isInteger(cat.age) &&
    cat.age >= 0
  )
);

const parseCat = safeParseWith(validCat);
```

```ts
parseCat({ name: 'Winston', age: 5 });
// { valid: true, value: { name: 'Winston', age: 5 } }

parseCat({ name: '', age: 5 });
// { valid: false }

parseCat({ name: 'Winston', age: -1 });
// { valid: false }
```

Here, `struct()` validates the shape of the object, while `constraint()` validates its domain-specific rules.

A cat can have a valid TypeScript type and still fail an application rule.

By separating these responsibilities, we can keep our validation logic small, composable, and explicit.

### 🛡️ 6. Guard or Check?

Guards aren't going anywhere!

is-kit remains a **Guard-first validation library**. Check is an additional, opt-in tool.

| What do you want to do? | Use |
| --- | --- |
| Identify a type from unknown input | `Guard<T>` |
| Narrow a known type to a subtype | `Refinement<A, B>` |
| Validate a runtime value constraint | `constraint()` |
| Compose a Guard or Check with a Check | `and()` |
| Obtain the successful validated value | `safeParse()` |
| Create a reusable parser | `safeParseWith()` |

For simple, local conditions, ordinary TypeScript narrowing works perfectly well too.

```ts
if (isNumberPrimitive(input) && input > 0) {
  // input is number
}
```

You don't need to turn every condition into a Check.

And you don't need to migrate your existing Guards when they already satisfy their type-predicate contracts.

Use the smallest tool that fits your problem.

### 🪶 7. Still Small. Still Simple.

We wanted to introduce Check without building an entirely new validation engine.

- Zero new runtime dependencies.
- No runtime branding.
- No additional per-input evidence tracking.
- `constraint()` returns the original callback.
- Successful parsing preserves the original input.
- Existing Guard composition remains available.
- Compatible validator union inference.
- Declaration emit support for generically decorated Checks.

Our comparative Check benchmarks found no meaningful runtime performance regression within the tested workloads.

More possibilities, without unnecessary complexity.

That's what we want is-kit to be.

### 🔧 8. Better JavaScript Error Messages

This release also improves incorrect factory invocation handling for JavaScript users.

The following factories now throw an actionable `TypeError` when arguments are incorrectly passed to their first call:

- `discriminatedUnion()`
- `discriminatedUnionWithFallback()`
- `typedStruct()`
- `guardIn()`

For example:

```js
// Incorrect
guardIn(isString);

// Correct
guardIn()(isString);
```

Previously, the incorrect call could return a function instead of performing the intended validation.

It now immediately throws:

```text
TypeError: guardIn takes no arguments.
Call it as guardIn()(guard).
```

These checks run only during factory creation. The returned validators and their public TypeScript signatures remain unchanged.

Thanks to @noahkhomer18 for the implementation and thorough regression testing!

https://github.com/necoz-oss/is-kit/pull/572

### 📚 9. Clearer Documentation

We've also improved the documentation to help developers and AI coding agents choose the right validation tool.

This includes:

- Guard, Refinement, and Check selection.
- Migration from arbitrary boolean refinements to Checks.
- Number primitive discrimination versus finite-number validation.
- Successful type evidence and declaration emit.
- Supported composition APIs and known limitations.
- A shared API reference layout.
- Improved object Guard documentation.

Explore the guides:

- [Best Practices — Value Constraints](https://is-kit.dev/guides/best-practices#value-constraints)
- [Predicate API Reference](https://is-kit.dev/api-reference/predicate)
- [Logic API Reference](https://is-kit.dev/api-reference/logic)
- [Parsing API Reference](https://is-kit.dev/api-reference/parse)

### ⚠️ Compatibility & Known Limitations

We want to be transparent about what Check can and cannot guarantee.

- Check-aware composition and parsing are currently supported by `and()`, `safeParse()`, and `safeParseWith()`. Other Guard combinators continue to require type predicates.
- `predicateToRefine()` remains supported. Its callback must satisfy the resulting two-sided type-predicate contract.
- Independently implemented substitutes for the full exported `and` and `safeParseWith` callable types may require migration. This is an explicitly accepted strict SemVer compatibility exception for this minor release.
- An independently implemented `safeParse` substitute can still violate the expanded successful-value contract. is-kit's actual parser returns the original accepted input.
- Check evidence must not be copied onto an unrelated callable through structural type manipulation. When decorating a Check, preserve the original validating function.

We recommend forwarding the actual exported functions or defining application-specific interfaces for custom adapters.

Check provides a practical way to improve predicate soundness. It does not eliminate every limitation of TypeScript's type system.

For more details, see the [maintainer compatibility decision](https://github.com/necoz-oss/is-kit/issues/562#issuecomment-7706927627) and the [final release-readiness review](https://github.com/necoz-oss/is-kit/issues/527#issuecomment-7678048578).

### 💚 Thank You, Contributors!

A big thank you to everyone who helped improve is-kit!

- **@noahkhomer18** — improved JavaScript factory invocation safety and regression coverage.
- **@hasan2733** — introduced a shared API reference layout, making our documentation easier to maintain.
- **@flaviomartil** — improved the readability of the object Guard documentation.

And thank you to everyone who shared technical feedback, questioned our assumptions, and helped us explore the boundaries of TypeScript's type system.

This feature grew out of those conversations.

We're not trying to build the biggest validation library.
We're trying to build a small, reliable, and useful one.

**Small. Simple. Useful.**

Happy Type Guarding! 😸💚

### Added

- introduce composable success-oriented checks by @nyaomaru in [#552](https://github.com/necoz-oss/is-kit/pull/552)
- support success-oriented checks in safeParseWith by @nyaomaru in [#559](https://github.com/necoz-oss/is-kit/pull/559)

### Fixed

- preserve successful evidence for inferred Check unions by @nyaomaru in [#568](https://github.com/necoz-oss/is-kit/pull/568)
- support declaration emit for generically decorated Checks by @nyaomaru in [#570](https://github.com/necoz-oss/is-kit/pull/570)
- report incorrect factory invocation clearly in JavaScript by @noahkhomer18 in [#572](https://github.com/necoz-oss/is-kit/pull/572)
  - Why: Issue #567: fix: report incorrect discriminatedUnion factory invocation clearly in JavaScript

### Changed

- extract shared API reference layout by @hasan2733 in [#553](https://github.com/necoz-oss/is-kit/pull/553)

### Docs

- 1.17.2 by @github-actions[bot] in [#556](https://github.com/necoz-oss/is-kit/pull/556)
- improve readability of object guard documentation by @flaviomartil in [#558](https://github.com/necoz-oss/is-kit/pull/558)
- clarify Check usage and predicate soundness guidance by @nyaomaru in [#571](https://github.com/necoz-oss/is-kit/pull/571)
- clarify remaining Check and predicate soundness limitations by @nyaomaru in [#573](https://github.com/necoz-oss/is-kit/pull/573)

### Chore

- Release: 1.18.0 by @github-actions[bot] in [#575](https://github.com/necoz-oss/is-kit/pull/575)

### New Contributors

* @flaviomartil made their first contribution in https://github.com/necoz-oss/is-kit/pull/558

[v1.18.0]: https://github.com/necoz-oss/is-kit/compare/v1.17.2...v1.18.0
**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.17.2...v1.18.0

## [v1.17.2] - 2026-12-12

This release focuses on making runtime validation and TypeScript narrowing more consistent, reliable, and predictable.

We received 13 community contributions from 8 contributors, covering bug fixes, type-safety improvements, documentation, and regression tests.

It's wonderful to see our community helping is-kit become a little stronger with every contribution! 💚

### 🛡️ Safer Types, Stronger Guarantees

Type guards should provide reliable information about the values they validate.

This release addresses several subtle mismatches between runtime behavior and TypeScript's type system.

#### Safer Optional Properties in `struct` and `typedStruct`

Optional schema fields now reject inherited-only properties instead of silently skipping their validation.

```ts
import { struct, optional, isString } from 'is-kit';

const isUser = struct({
  toString: optional(isString)
});

isUser({});
// Before: inherited-only values could bypass validation
// Now: inherited-only optional fields are rejected
```

Genuinely absent optional properties remain valid, and own properties must satisfy their corresponding guards.

Inherited-only properties are rejected without reading their values.

**Compatibility note:** Objects previously accepted because inherited-only optional fields were skipped may now be rejected.

https://github.com/necoz-oss/is-kit/pull/541

#### More Accurate Optional Key Inference

`OptionalObjectKeys` now correctly identifies optional properties whose names overlap with members of `Object.prototype`.

This includes properties such as `toString` and `constructor`, while preserving the distinction between optional properties and required properties whose types include `undefined`.

Thanks to @hasan2733 for improving the consistency of our type utilities!

https://github.com/necoz-oss/is-kit/pull/548

#### Primitive Strings Are Now Iterable

`isIterable` now correctly accepts primitive strings.

```ts
import { isIterable } from 'is-kit';

isIterable('Hello, cats!');
// Before: false
// Now: true
```

This aligns runtime behavior with the declared `Iterable<unknown>` type.

The guard still does not invoke or consume the iterator. It checks whether the iterator method is callable, rather than guaranteeing that the method returns a valid iterator.

**Compatibility note:** If your application intentionally excludes primitive strings, add an explicit string check.

Thanks to @ansonlam23 for this improvement!

https://github.com/necoz-oss/is-kit/pull/544

#### More Accurate `isTypedArray` Narrowing

`isTypedArray` now preserves `DataView` in the false branch when narrowing a union of typed arrays and `DataView`.

```ts
import { isTypedArray } from 'is-kit';

function inspect(value: Uint8Array | DataView) {
  if (isTypedArray(value)) {
    // Uint8Array
  } else {
    // DataView
  }
}
```

Previously, TypeScript could incorrectly eliminate `DataView` from the false branch, even though the runtime guard rejects it.

The runtime implementation remains unchanged.

Thanks to @noahkhomer18 for carefully investigating this behavior across supported TypeScript versions!

https://github.com/necoz-oss/is-kit/pull/545

#### Better Constructor Support in `isInstanceOf`

`isInstanceOf` now accepts constructors with typed parameters without requiring unnecessary type assertions.

```ts
import { isInstanceOf } from 'is-kit';

class Cat {
  constructor(public name: string) {}
}

const isCat = isInstanceOf(Cat);

isCat(new Cat('Winston')); // true
```

Required, optional, multiple, and rest constructor parameters are supported while preserving accurate instance-type inference.

The runtime behavior remains unchanged.

Thanks to @daocuong11 for this improvement!

https://github.com/necoz-oss/is-kit/pull/546

### 🧪 Stronger Tests, More Predictable Behavior

Small runtime guarantees matter.

A validation library should not unexpectedly call a guard, replace an exception, copy an input value, or change its evaluation order.

This release strengthens regression coverage for:

- Container validation and skipped guard calls in `arrayOf`, `nonEmptyArrayOf`, `mapOf`, and `setOf`.
- Exception propagation and short-circuiting in `and` and `andAll`.
- Original thrown-value preservation in `define` and `predicateToRefine`.
- Input identity, result identity, and exception propagation in `safeParseWith`.
- Synchronous validation, original input identity, and error propagation in `toStandardSchema`.
- Inherited array element behavior.

These tests help us protect existing guarantees as is-kit continues to evolve.

Thank you to @ddingddong9, @lb1192176991-lab, @hasan2733, and @noahkhomer18 for making is-kit more reliable! 🙌

### 📚 Clearer Documentation

Understanding the limitations of a guard is just as important as understanding what it validates.

We improved the documentation for:

- `discriminatedUnion` and `discriminatedUnionWithFallback` own-property requirements.
- Inherited array elements and sparse-array validation.
- JavaScript numeric precision limits in `safeJsonParse`.
- Iterator-method validation in `isIterable` and `isAsyncIterable`.
- Contribution licensing and maintainer responsibilities.

In particular, `safeJsonParse` relies on native `JSON.parse`, meaning that numeric precision may already be lost before a guard runs.

For large identifiers or values requiring exact decimal precision, consider representing them as JSON strings.

Thanks to everyone who helped make these behaviors easier to understand!

### 🌱 Introducing the is-kit Ecosystem

Community contributions are not limited to this repository.

We're introducing a dedicated Ecosystem page to celebrate independent projects built around is-kit.

Our first featured project is the **is-kit Playground**, created by @skmoniri! 🎉

The playground is an independent, experimental project that lets developers explore is-kit interactively.

Thank you for building something useful for the community!

https://github.com/necoz-oss/is-kit/pull/512

We're excited to see what else our community creates in the future. 🐈

### 💚 Thank You, Contributors!

A big thank you to everyone who contributed to this release!

- **@noahkhomer18** — improved typed-array narrowing and strengthened the contracts of `safeParseWith` and `toStandardSchema`.
- **@hasan2733** — improved optional key inference, documented inherited array behavior, and added exception-propagation tests.
- **@ansonlam23** — corrected primitive-string validation in `isIterable` and clarified iterator-method limitations.
- **@daocuong11** — improved typed constructor support in `isInstanceOf`.
- **@ddingddong9** — strengthened container-level validation tests.
- **@lb1192176991-lab** — added exception-propagation and short-circuit regression tests.
- **@kalongol** — clarified discriminated-union property requirements.
- **@Phantom6Paradise7** — documented numeric precision limitations in `safeJsonParse`.
- **@naheel0** — clarified contribution licensing and maintainer responsibilities.

And a special thank you to **@skmoniri** for creating the independent is-kit Playground!

Whether you're reporting subtle type-safety issues, improving documentation, writing regression tests, or building something new around is-kit, every contribution matters.

Thank you for spending your time and sharing your knowledge with us. 😸💚

### Fixed

- reject inherited optional properties by @nyaomaru in [#541](https://github.com/necoz-oss/is-kit/pull/541)
  - Why: Issue #530: fix: prevent unvalidated inherited optional properties in struct
- accept primitive strings in isIterable and document iterator-method limits by @ansonlam23 in [#544](https://github.com/necoz-oss/is-kit/pull/544)
  - Why: Issue #533: fix: align isIterable runtime behavior with its declared type
- support constructors with typed parameters in isInstanceOf (#534) by @daocuong11 in [#546](https://github.com/necoz-oss/is-kit/pull/546)
  - Why: Since `isInstanceOf` only uses the constructor for an `instanceof` check and never invokes it, this restriction is unnecessarily strict.
- keep DataView in the isTypedArray false branch by @noahkhomer18 in [#545](https://github.com/necoz-oss/is-kit/pull/545)
  - Why: This mismatch can cause unsound type narrowing in the false branch.
- optional keys overlapping Object.prototype by @hasan2733 in [#548](https://github.com/necoz-oss/is-kit/pull/548)

### Docs

- 1.17.1 by @github-actions[bot] in [#507](https://github.com/necoz-oss/is-kit/pull/507)
- clarify contribution licensing and maintainer responsibilities by @naheel0 in [#511](https://github.com/necoz-oss/is-kit/pull/511)
- introduce ecosystem page for community-built projects by @nyaomaru in [#512](https://github.com/necoz-oss/is-kit/pull/512)
- clarify discriminatedUnion own-property requirements by @kalongol in [#521](https://github.com/necoz-oss/is-kit/pull/521)
- clarify numeric precision limits of safeJsonParse by @Phantom6Paradise7 in [#538](https://github.com/necoz-oss/is-kit/pull/538)
- clarify inherited array element semantics by @hasan2733 in [#547](https://github.com/necoz-oss/is-kit/pull/547)

### Test

- strengthen adapter contract coverage by @noahkhomer18 in [#509](https://github.com/necoz-oss/is-kit/pull/509)
- verify and and andAll propagate guard errors unchanged (#513) by @lb1192176991-lab in [#514](https://github.com/necoz-oss/is-kit/pull/514)
- verify define and predicateToRefine propagate thrown values (#515) by @hasan2733 in [#518](https://github.com/necoz-oss/is-kit/pull/518)
- verify invalid and empty containers skip guard calls by @ddingddong9 in [#524](https://github.com/necoz-oss/is-kit/pull/524)
- pin safeParseWith input, result and throw behaviour by @noahkhomer18 in [#523](https://github.com/necoz-oss/is-kit/pull/523)

### Chore

- Release: 1.17.2 by @github-actions[bot] in [#555](https://github.com/necoz-oss/is-kit/pull/555)

### New Contributors

* @noahkhomer18 made their first contribution in https://github.com/necoz-oss/is-kit/pull/509
* @naheel0 made their first contribution in https://github.com/necoz-oss/is-kit/pull/511
* @lb1192176991-lab made their first contribution in https://github.com/necoz-oss/is-kit/pull/514
* @hasan2733 made their first contribution in https://github.com/necoz-oss/is-kit/pull/518
* @kalongol made their first contribution in https://github.com/necoz-oss/is-kit/pull/521
* @ddingddong9 made their first contribution in https://github.com/necoz-oss/is-kit/pull/524
* @Phantom6Paradise7 made their first contribution in https://github.com/necoz-oss/is-kit/pull/538

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.17.1...v1.17.2

[v1.17.2]: https://github.com/necoz-oss/is-kit/compare/v1.17.1...v1.17.2

## [v1.17.1] - 2026-12-04

is-kit v1.17.1 is out! 🎉😸

This release focuses on making is-kit more reliable, predictable, and easier to understand.

We received 10 community contributions from 7 contributors, including 6 new contributors joining us for the first time! 🙌

It's wonderful to see more developers helping us improve is-kit, one small contribution at a time.

### Fixed

- validate non-enumerable own properties in recordOf by @tylrcc in [#429](https://github.com/necoz-oss/is-kit/pull/429)
  - Why: recordOf` now validates every own string-keyed property of a plain object, including non-enumerable ones, so the record type it narrows to can no longer permit reading a property t

### Docs

- 1.17.0 by @github-actions[bot] in [#487](https://github.com/necoz-oss/is-kit/pull/487)
- improve contributor onboarding and type-check guide examples by @ACatNight in [#488](https://github.com/necoz-oss/is-kit/pull/488)
- document oneOf evaluation behavior by @nyaomaru in [#489](https://github.com/necoz-oss/is-kit/pull/489)
- clarify hasKey and hasKeys presence-only checks by @s1reyash in [#490](https://github.com/necoz-oss/is-kit/pull/490)
- clarify assert failure and guard-error behavior by @s1reyash in [#491](https://github.com/necoz-oss/is-kit/pull/491)
- clarify and and andAll short-circuit behavior by @s1reyash in [#492](https://github.com/necoz-oss/is-kit/pull/492)
- document typedStruct exact option by @Divyanshgupta2580 in [#501](https://github.com/necoz-oss/is-kit/pull/501)
- clarify guard error propagation in safeParse and safeParseWith by @chsousaa in [#502](https://github.com/necoz-oss/is-kit/pull/502)
- clarify isPlainObject prototype and cross-realm behavior by @s1reyash in [#505](https://github.com/necoz-oss/is-kit/pull/505)

### Test

- verify nullish wrappers propagate inner guard errors unchanged by @ansonlam23 in [#503](https://github.com/necoz-oss/is-kit/pull/503)

### Chore

- remove obsolete Prettier formatting skill by @nyaomaru in [#496](https://github.com/necoz-oss/is-kit/pull/496)
- Added a small script to measure reproducible bundle size by @geekgod382 in [#504](https://github.com/necoz-oss/is-kit/pull/504)
- Release: 1.17.1 by @github-actions[bot] in [#506](https://github.com/necoz-oss/is-kit/pull/506)

### 🛠️ More Reliable Record Validation

`recordOf` now validates all own string-keyed properties, including non-enumerable properties.

```ts
import { isString, isNumber, recordOf } from 'is-kit';

const isNumberRecord = recordOf(isString, isNumber);

const value = { id: 1 };

Object.defineProperty(value, 'hidden', {
  value: 'not a number',
  enumerable: false
});

isNumberRecord(value);
// Before: true
// Now: false
```

Previously, non-enumerable properties could bypass validation even though they remained accessible through the narrowed record type.

This fix makes runtime validation more consistent with the type contract.

**Compatibility note:** Objects containing non-enumerable string-keyed properties that fail either guard are now rejected. Symbol-keyed properties remain outside the validation scope.

Thanks to @tylrcc for continuing to improve the reliability of is-kit! 😸💚

https://github.com/necoz-oss/is-kit/pull/429

### 📦 Understanding Our Bundle Size

How much does importing an is-kit guard actually add to your production bundle?

Thanks to @geekgod382, we now have reproducible bundle-size measurements for common import patterns using esbuild and Rollup + Terser.

Here are some of the measured results for is-kit v1.17.0:

| Import pattern | esbuild (gzip) | Rollup + Terser (gzip) |
| --- | ---: | ---: |
| `isString` | 1,023 B | 338 B |
| `or(isString, isNumber)` | 1,026 B | 417 B |
| `refineKey('value', isString)` | 1,041 B | 370 B |
| `struct` + `safeParse` | 1,559 B | 920 B |
| All runtime exports | 3,614 B | 3,350 B |

These are measured fixture bundle sizes, not package download sizes. Actual application bundle sizes may vary depending on your bundler, configuration, target, and usage.

The investigation also identified interesting opportunities to improve tree-shaking, which we can explore in future releases.

Small. Simple. Useful. And hopefully even smaller in the future! 🐈

- [Bundle size measurements and reproduction instructions](https://github.com/necoz-oss/is-kit/blob/main/bench/bundle-size/MEASURE-BUNDLE-SIZE-README.md)
- https://github.com/necoz-oss/is-kit/pull/504

### 📚 Clearer Documentation and Stronger Tests

Small runtime guarantees matter.

Knowing when a guard runs, when validation stops, and how exceptions propagate helps developers use is-kit with confidence.

This release improves documentation and regression coverage for:

- `hasKey` and `hasKeys` property-presence semantics.
- `assert` validation failures and guard exceptions.
- `and`, `andAll`, and `oneOf` evaluation behavior.
- `typedStruct` and its exact option.
- `safeParse` and `safeParseWith` exception propagation.
- `isPlainObject` prototype and cross-realm behavior.
- Error propagation across all five nullish wrappers.

We also improved our contributor onboarding guide and introduced automated type-checking for a selected documentation example.

### Welcome, New Contributors! 🎉😸

A very warm welcome to our 6 new contributors!

- **@ACatNight** improved our contributor onboarding experience and introduced automated type-checking for a documentation example.

  Thank you for making it easier for future contributors to get started!

  https://github.com/necoz-oss/is-kit/pull/488

- **@s1reyash** contributed an amazing 4 documentation improvements, making several important runtime behaviors much easier to understand!

  - `hasKey` and `hasKeys`: https://github.com/necoz-oss/is-kit/pull/490
  - `assert`: https://github.com/necoz-oss/is-kit/pull/491
  - `and` and `andAll`: https://github.com/necoz-oss/is-kit/pull/492
  - `isPlainObject`: https://github.com/necoz-oss/is-kit/pull/505

- **@Divyanshgupta2580** documented the `typedStruct` exact option with clear examples of default and exact validation behavior.

  https://github.com/necoz-oss/is-kit/pull/501

- **@chsousaa** clarified the distinction between validation failures and guard exceptions in `safeParse` and `safeParseWith`.

  https://github.com/necoz-oss/is-kit/pull/502

- **@ansonlam23** added regression tests for all five nullish wrappers, carefully verifying that the original error instance propagates unchanged.

  https://github.com/necoz-oss/is-kit/pull/503

- **@geekgod382** investigated production bundle impact and tree-shaking behavior, giving us reproducible measurements and valuable insights for future improvements.

  https://github.com/necoz-oss/is-kit/pull/504

And a big thank you to our returning contributor, **@tylrcc**, for the `recordOf` bug fix and regression tests!

https://github.com/necoz-oss/is-kit/pull/429

Whether you're improving documentation, writing tests, fixing bugs, or investigating performance, every contribution matters.

Thank you for spending your time and sharing your knowledge with us.

Welcome to is-kit and the Necoz-OSS community! 🐈💚

We're happy to have you here, and we look forward to building more small, simple, and useful things together!

### New Contributors

* @ACatNight made their first contribution in https://github.com/necoz-oss/is-kit/pull/488
* @s1reyash made their first contribution in https://github.com/necoz-oss/is-kit/pull/490
* @Divyanshgupta2580 made their first contribution in https://github.com/necoz-oss/is-kit/pull/501
* @chsousaa made their first contribution in https://github.com/necoz-oss/is-kit/pull/502
* @ansonlam23 made their first contribution in https://github.com/necoz-oss/is-kit/pull/503
* @geekgod382 made their first contribution in https://github.com/necoz-oss/is-kit/pull/504

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.17.0...v1.17.1

[v1.17.1]: https://github.com/necoz-oss/is-kit/compare/v1.17.0...v1.17.1

### Docs

- make the contribution guide discoverable and clarify the first-contribution workflow

### Test

- type-check the nullish-filtering guide example against the built package

## [v1.17.0] - 2026-11-27

### Added

- add Standard Schema adapter by @nyaomaru in [#485](https://github.com/necoz-oss/is-kit/pull/485)
  - Why: Adding Standard Schema interoperability would let existing is-kit guards integrate with a wider ecosystem without turning is-kit into a schema-first library.

### Docs

- 1.16.6 by @github-actions[bot] in [#463](https://github.com/necoz-oss/is-kit/pull/463)
- note narrowKeyTo base-guard short-circuit behavior (#475) by @daocuong11 in [#476](https://github.com/necoz-oss/is-kit/pull/476)
- document sparse-array and short-circuit behavior (#464) by @daocuong11 in [#477](https://github.com/necoz-oss/is-kit/pull/477)
- document iteration order and short-circuit behavior (#466) by @daocuong11 in [#478](https://github.com/necoz-oss/is-kit/pull/478)
- document boolean coercion semantics (#473) by @daocuong11 in [#480](https://github.com/necoz-oss/is-kit/pull/480)
- clarify caching after predicate invocation errors by @daocuong11 in [#482](https://github.com/necoz-oss/is-kit/pull/482)
- document wrapper short-circuit behavior by @daocuong11 in [#483](https://github.com/necoz-oss/is-kit/pull/483)
- document or evaluation order and short-circuit behavior (#467) by @daocuong11 in [#479](https://github.com/necoz-oss/is-kit/pull/479)
- document key/value evaluation and short-circuit behavior by @daocuong11 in [#484](https://github.com/necoz-oss/is-kit/pull/484)

### Test

- cover equalsKey missing-key behavior with undefined target by @Lil-Clanky in [#458](https://github.com/necoz-oss/is-kit/pull/458)

### Chore

- Release: 1.17.0 by @github-actions[bot] in [#486](https://github.com/necoz-oss/is-kit/pull/486)

### 🔥 Introducing `toStandardSchema`

[[Standard Schema](https://standardschema.dev/schema)](https://standardschema.dev/schema) is a common interface designed to make TypeScript validation libraries interoperable.

Instead of requiring ecosystem tools to support every validation library individually, Standard Schema provides a shared validation contract.

Starting with v1.17.0, you can turn any existing is-kit guard into a Standard Schema-compatible validator.

#### Getting started

```ts
import { isString, toStandardSchema } from 'is-kit';

const schema = toStandardSchema(isString);

schema['~standard'].validate('hello');
// { value: 'hello' }

schema['~standard'].validate(42);
// { issues: [{ message: 'Invalid value' }] }
```

Input and output types are preserved, too!

```ts
type SchemaTypes = NonNullable<
  typeof schema['~standard']['types']
>;

type Input = SchemaTypes['input'];   // string
type Output = SchemaTypes['output']; // string
```

#### Small implementation, wider possibilities

The adapter itself is intentionally simple.

```ts
export function toStandardSchema<T>(
  guard: Guard<T>
): GuardSchema<T> {
  return {
    '~standard': {
      version: 1,
      vendor: 'is-kit',
      validate: (value) =>
        guard(value)
          ? { value }
          : { issues: [{ message: 'Invalid value' }] }
    }
  };
}
```

- Zero additional dependencies.
- Synchronous validation.
- Original values are preserved.
- Input and output types are inferred.
- Exceptions thrown by guards propagate unchanged.
- Validation failures return a generic issue without a field path.

No new schema system. No transformation pipeline. Just a small bridge between existing is-kit guards and the Standard Schema ecosystem. 🐈

#### Example: TanStack Form

You can now use existing is-kit guards with tools such as TanStack Form.

```ts
import { useForm } from '@tanstack/react-form';
import {
  isString,
  struct,
  toStandardSchema
} from 'is-kit';

const isUser = struct({
  name: isString
});

const userSchema = toStandardSchema(isUser);

function useUserForm() {
  return useForm({
    defaultValues: {
      name: ''
    },
    validators: {
      onChange: userSchema
    },
    onSubmit: async ({ value }) => {
      console.log(value);
    }
  });
}
```

And your original guard remains available for ordinary TypeScript narrowing, filtering, and composition.

```ts
if (isUser(input)) {
  input.name; // string
}

const validUsers = users.filter(isUser);
```

Use guards where guards make sense, and Standard Schema where interoperability matters.

#### Learn more

- [[is-kit: toStandardSchema API Reference](https://is-kit.dev/api-reference/standard-schema)](https://is-kit.dev/api-reference/standard-schema)
- [[Standard Schema specification](https://standardschema.dev/schema)](https://standardschema.dev/schema)
- [[TanStack Form: Validation](https://tanstack.com/form/latest/docs/framework/react/guides/validation)](https://tanstack.com/form/latest/docs/framework/react/guides/validation)
- Implementation: https://github.com/necoz-oss/is-kit/pull/485

### Thank You, Contributors! 🎉

It's always exciting to see contributors return and continue improving is-kit.

- **@daocuong11** contributed an incredible 8 documentation improvements in this release! 🙌

  - `narrowKeyTo` base-guard short-circuit behavior: https://github.com/necoz-oss/is-kit/pull/476
  - `arrayOf` sparse-array and short-circuit behavior: https://github.com/necoz-oss/is-kit/pull/477
  - `setOf` iteration order and short-circuit behavior: https://github.com/necoz-oss/is-kit/pull/478
  - `or` evaluation order and error propagation: https://github.com/necoz-oss/is-kit/pull/479
  - `define` boolean coercion semantics: https://github.com/necoz-oss/is-kit/pull/480
  - `lazy` caching after predicate invocation errors: https://github.com/necoz-oss/is-kit/pull/482
  - Nullish wrapper short-circuit behavior: https://github.com/necoz-oss/is-kit/pull/483
  - `mapOf` key/value evaluation order: https://github.com/necoz-oss/is-kit/pull/484

  Thank you for making so many of our small runtime guarantees easier to discover and understand! 😸💚

- **@Lil-Clanky** returned with additional regression coverage and documentation for `equalsKey`, clarifying missing-key behavior, own-property checks, and support for null-prototype objects.

  https://github.com/necoz-oss/is-kit/pull/458

  Thank you for continuing to help make is-kit more predictable and reliable! 🐈🙌

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.16.6...v1.17.0

[v1.17.0]: https://github.com/necoz-oss/is-kit/compare/v1.16.6...v1.17.0

## [v1.16.6] - 2026-11-21

### Fixed

- serve default locale from root by @nyaomaru in [#453](https://github.com/necoz-oss/is-kit/pull/453)

### Docs

- 1.16.5 by @github-actions[bot] in [#428](https://github.com/necoz-oss/is-kit/pull/428)
- welcome contributors and clarify contribution workflow by @nyaomaru in [#448](https://github.com/necoz-oss/is-kit/pull/448)
- clarify safeJsonParse error boundaries (#437) by @agenticsymphony-tech in [#446](https://github.com/necoz-oss/is-kit/pull/446)
- add contributor checklist to PR template (#444) by @daocuong11 in [#447](https://github.com/necoz-oss/is-kit/pull/447)
- update stale tsup references to tsdown (#439) by @daocuong11 in [#456](https://github.com/necoz-oss/is-kit/pull/456)
- compare optional, optionalKey and optionalKey(optional) in struct docs by @atokim4 in [#457](https://github.com/necoz-oss/is-kit/pull/457)
- document oneOfValues equality, input forms and snapshot behavior by @deba2k5 in [#459](https://github.com/necoz-oss/is-kit/pull/459)
- clarify tupleOf length, sparse tuple, and evaluation behavior by @Lil-Clanky in [#460](https://github.com/necoz-oss/is-kit/pull/460)
- clarify discriminated-union narrowing semantics by @ArnabOPP in [#461](https://github.com/necoz-oss/is-kit/pull/461)

### Test

- verify or evaluation order and short-circuit behavior by @tylrcc in [#423](https://github.com/necoz-oss/is-kit/pull/423)
- assert safeJsonParse guard errors propagate unchanged by @tridev-tej in [#431](https://github.com/necoz-oss/is-kit/pull/431)
- cover object reference identity by @chirag-gupta7 in [#445](https://github.com/necoz-oss/is-kit/pull/445)
- verify guardIn forwarding behavior by @chirag-gupta7 in [#449](https://github.com/necoz-oss/is-kit/pull/449)
- verify hasKey and hasKeys do not read property values by @wathsalaggg in [#454](https://github.com/necoz-oss/is-kit/pull/454)
- strengthen not forwarding and error behavior (#435) by @daocuong11 in [#455](https://github.com/necoz-oss/is-kit/pull/455)

### Chore

- Release: 1.16.6 by @github-actions[bot] in [#462](https://github.com/necoz-oss/is-kit/pull/462)

### Welcome, New Contributors! 🎉

- **@tridev-tej** strengthened `safeJsonParse` regression coverage, making sure guard errors propagate unchanged.  
  https://github.com/necoz-oss/is-kit/pull/431  
  - Thank you for helping lock down an important error-handling contract! 😸🙌

- **@chirag-gupta7** added coverage for object reference identity in `equals` and came back with another contribution covering `guardIn` forwarding behavior.  
  https://github.com/necoz-oss/is-kit/pull/445  
  https://github.com/necoz-oss/is-kit/pull/449  
  - Two contributions in one release! Thanks for helping make these small runtime contracts more explicit and reliable. 🐈💚

- **@agenticsymphony-tech** improved the `safeJsonParse` documentation by clarifying its error boundaries and what it does — and does not — catch.  
  https://github.com/necoz-oss/is-kit/pull/446  
  - Thanks for making the behavior easier for users to understand at runtime boundaries! 🙌

- **@daocuong11** jumped into several parts of the project — improving the PR contribution checklist, strengthening `not` runtime coverage, and updating stale `tsup` documentation to `tsdown`.  
  https://github.com/necoz-oss/is-kit/pull/447  
  https://github.com/necoz-oss/is-kit/pull/455  
  https://github.com/necoz-oss/is-kit/pull/456  
  - Three contributions in one release! Thank you for helping with both contributor experience and library reliability. 🎉🐈

- **@wathsalaggg** added focused regression tests proving that `hasKey` and `hasKeys` check property presence without reading property values.  
  https://github.com/necoz-oss/is-kit/pull/454  
  - Thank you for helping protect this subtle but important runtime behavior! 😸🙌

- **@atokim4** made the difference between `optional`, `optionalKey`, and `optionalKey(optional(...))` much easier to understand, including real API / JSON payload examples.  
  https://github.com/necoz-oss/is-kit/pull/457  
  - Thanks for turning a subtle API distinction into documentation that is much easier to use in practice! 🐈💚

- **@deba2k5** documented the runtime contract of `oneOfValues`, including `Object.is` equality, argument and array forms, and snapshot behavior.  
  https://github.com/necoz-oss/is-kit/pull/459  
  - Thank you for making these edge cases visible and predictable for users! 🙌

- **@Lil-Clanky** documented `tupleOf` behavior around exact lengths, sparse arrays, evaluation order, and short-circuiting.  
  https://github.com/necoz-oss/is-kit/pull/460  
  - Thanks for helping expose the small runtime guarantees that make composable guards easier to trust! 😸🐈

- **@ArnabOPP** expanded the `oneOf` documentation around discriminated-union narrowing, explicit input domains with `not`, and overlapping structural unions.  
  https://github.com/necoz-oss/is-kit/pull/461  
  - Thank you for helping make some of the deeper TypeScript narrowing behavior much easier to understand! 🎉🙌

Thank you so much to everyone who contributed to v1.16.6!

Seeing more people jump into is-kit, improve different parts of the project, and help make its behavior clearer and more reliable is really exciting. 😸💚

Welcome to is-kit, and welcome to Necoz!

### New Contributors

* @tridev-tej made their first contribution in https://github.com/necoz-oss/is-kit/pull/431
* @chirag-gupta7 made their first contribution in https://github.com/necoz-oss/is-kit/pull/445
* @agenticsymphony-tech made their first contribution in https://github.com/necoz-oss/is-kit/pull/446
* @daocuong11 made their first contribution in https://github.com/necoz-oss/is-kit/pull/447
* @wathsalaggg made their first contribution in https://github.com/necoz-oss/is-kit/pull/454
* @atokim4 made their first contribution in https://github.com/necoz-oss/is-kit/pull/457
* @deba2k5 made their first contribution in https://github.com/necoz-oss/is-kit/pull/459
* @Lil-Clanky made their first contribution in https://github.com/necoz-oss/is-kit/pull/460
* @ArnabOPP made their first contribution in https://github.com/necoz-oss/is-kit/pull/461

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.16.5...v1.16.6

[v1.16.6]: https://github.com/necoz-oss/is-kit/compare/v1.16.5...v1.16.6

## [v1.16.5] - 2026-11-13

### Fixed

- snapshot oneOfValues array inputs to preserve literal narrowing by @painbaba in [#400](https://github.com/necoz-oss/is-kit/pull/400)
  - Why: oneOfValues` now captures a stable snapshot of the accepted values when the guard is created, so mutating the original single-array input afterwards no longer changes the guard's a
- reject unknown and repeated init-agent options by @lanangptraa in [#403](https://github.com/necoz-oss/is-kit/pull/403)
- reject custom null-prototype parents in isPlainObject by @saimskywalker in [#406](https://github.com/necoz-oss/is-kit/pull/406)

### Docs

- 1.16.4 by @github-actions[bot] in [#396](https://github.com/necoz-oss/is-kit/pull/396)
- design principles and best practices by @nyaomaru in [#405](https://github.com/necoz-oss/is-kit/pull/405)
- clarify runtime compatibility requirements by @tylrcc in [#422](https://github.com/necoz-oss/is-kit/pull/422)
- add real-world trust boundary examples by @nyaomaru in [#421](https://github.com/necoz-oss/is-kit/pull/421)

### Test

- cover nested unknown and readonly refinement boundaries by @diyaryavuz in [#397](https://github.com/necoz-oss/is-kit/pull/397)
- cover array guard short-circuiting by @GyulianoDev in [#414](https://github.com/necoz-oss/is-kit/pull/414)
- cover mapOf short-circuit guard behavior by @BoteroAlejandro11 in [#416](https://github.com/necoz-oss/is-kit/pull/416)
- strengthen assert runtime guard behavior by @srijavuppala in [#417](https://github.com/necoz-oss/is-kit/pull/417)
- cover narrowKeyTo base-guard short-circuit behavior by @tylrcc in [#424](https://github.com/necoz-oss/is-kit/pull/424)
- cover setOf short-circuit behavior by @tylrcc in [#425](https://github.com/necoz-oss/is-kit/pull/425)
- strengthen define runtime regression coverage by @tylrcc in [#426](https://github.com/necoz-oss/is-kit/pull/426)

### Chore

- assign pull request authors automatically by @nyaomaru in [#407](https://github.com/necoz-oss/is-kit/pull/407)
- Release: 1.16.5 by @github-actions[bot] in [#427](https://github.com/necoz-oss/is-kit/pull/427)

### Welcome, New Contributors! 🎉

- **painbaba** fixed a subtle soundness issue in `oneOfValues`, making array inputs stable even if the original array is mutated later.  
https://github.com/necoz-oss/is-kit/pull/400
  - Thank you for finding and fixing such an important edge case! 🙌
- **saimskywalker** improved `isPlainObject` so objects with custom null-prototype parents are no longer incorrectly accepted.  
https://github.com/necoz-oss/is-kit/pull/406
  - Thanks for helping make the runtime behavior more trustworthy! 😸
- **GyulianoDev** added regression coverage for short-circuit behavior in `arrayOf` and `nonEmptyArrayOf`.  
https://github.com/necoz-oss/is-kit/pull/414
  - Thank you for helping us lock down predictable evaluation behavior! 🙌
- **BoteroAlejandro11** added focused short-circuit tests for `mapOf`, covering both key and value guard failures.  
https://github.com/necoz-oss/is-kit/pull/416
  - Thanks for making the collection guard behavior even more robust! 🐈
- **srijavuppala** strengthened the runtime tests for `assert`, including exact input forwarding, single guard evaluation, and unchanged error propagation.  
https://github.com/necoz-oss/is-kit/pull/417
  - Thank you for helping us make these small but important runtime contracts explicit! 😸🙌
- **tylrcc** jumped into several areas at once — documenting runtime compatibility and adding regression coverage for `narrowKeyTo`, `setOf`, and `define`.  
https://github.com/necoz-oss/is-kit/pull/422  
https://github.com/necoz-oss/is-kit/pull/424  
https://github.com/necoz-oss/is-kit/pull/425  
https://github.com/necoz-oss/is-kit/pull/426
  - Four contributions in one release! Thank you so much for jumping in and helping strengthen both the docs and runtime behavior. 🎉🐈

### 😸 And thanks again!

- **diyaryavuz** came back with another contribution, adding detailed runtime and type-level coverage for nested unknown and readonly refinement boundaries.  
https://github.com/necoz-oss/is-kit/pull/397
  - Really appreciate you contributing again and continuing to make the refinement APIs more reliable! 🙌

Thank you so much to everyone who contributed to v1.16.5!

I’m really happy to see is-kit becoming something more people are helping to build together. 😸💚

Stay a Good Cat! 🐈

### New Contributors

* @painbaba made their first contribution in https://github.com/necoz-oss/is-kit/pull/400
* @lanangptraa made their first contribution in https://github.com/necoz-oss/is-kit/pull/403
* @saimskywalker made their first contribution in https://github.com/necoz-oss/is-kit/pull/406
* @GyulianoDev made their first contribution in https://github.com/necoz-oss/is-kit/pull/414
* @BoteroAlejandro11 made their first contribution in https://github.com/necoz-oss/is-kit/pull/416
* @srijavuppala made their first contribution in https://github.com/necoz-oss/is-kit/pull/417
* @tylrcc made their first contribution in https://github.com/necoz-oss/is-kit/pull/422

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.16.4...v1.16.5

[v1.16.5]: https://github.com/necoz-oss/is-kit/compare/v1.16.4...v1.16.5

## [v1.16.4] - 2026-11-06

### Fixed

- support TypeScript 5.4 declarations by @nyaomaru in [#391](https://github.com/necoz-oss/is-kit/pull/391)

### Docs

- 1.16.3 by @github-actions[bot] in [#375](https://github.com/necoz-oss/is-kit/pull/375)

### Test

- cover tupleOf edge cases and guard evaluation by @diyaryavuz in [#377](https://github.com/necoz-oss/is-kit/pull/377)
- expand safeParse and safeParseWith edge-case coverage by @Pratham2511 in [#384](https://github.com/necoz-oss/is-kit/pull/384)
- verify oneOf evaluation order and short-circuiting by @Aaqibhafeezkhan in [#385](https://github.com/necoz-oss/is-kit/pull/385)
- cover predicateToRefine call behavior by @crims0n in [#386](https://github.com/necoz-oss/is-kit/pull/386)
- preserve cached predicate after invocation errors by @Doomguy-BFG9000 in [#392](https://github.com/necoz-oss/is-kit/pull/392)
- cover sparse arrays with undefined-accepting guards by @Pratham2511 in [#393](https://github.com/necoz-oss/is-kit/pull/393)
- improve define predicate coverage by @psjdeveloper in [#394](https://github.com/necoz-oss/is-kit/pull/394)

### Chore

- Release: 1.16.4 by @github-actions[bot] in [#395](https://github.com/necoz-oss/is-kit/pull/395)

### Welcome, New Contributors! 🎉

A big welcome and thank you to our new contributors in this release! 😸

- **@diyaryavuz** strengthened `tupleOf` with additional edge-case and guard-evaluation coverage in [[#377](https://github.com/necoz-oss/is-kit/pull/377)](https://github.com/necoz-oss/is-kit/pull/377). Thanks for helping make tuple validation behavior more robust and predictable! 🙌

- **@Pratham2511** expanded the regression coverage for `safeParse` and `safeParseWith` in [[#384](https://github.com/necoz-oss/is-kit/pull/384)](https://github.com/necoz-oss/is-kit/pull/384), then came back with additional sparse-array coverage for `arrayOf` and `nonEmptyArrayOf` in [[#393](https://github.com/necoz-oss/is-kit/pull/393)](https://github.com/necoz-oss/is-kit/pull/393). Really happy to see you jumping in again! 🐈

- **@Aaqibhafeezkhan** added focused tests for `oneOf` evaluation order, short-circuiting, and error propagation in [[#385](https://github.com/necoz-oss/is-kit/pull/385)](https://github.com/necoz-oss/is-kit/pull/385). Thanks for helping lock down these important runtime semantics! 👍

- **@crims0n** strengthened `predicateToRefine` runtime coverage in [[#386](https://github.com/necoz-oss/is-kit/pull/386)](https://github.com/necoz-oss/is-kit/pull/386), including predicate calls and composition with `and`. Thanks for improving the reliability of this small but useful building block! 🙌

- **@Doomguy-BFG9000** added regression coverage for `lazy` to ensure initialized predicates remain cached even when predicate evaluation throws in [[#392](https://github.com/necoz-oss/is-kit/pull/392)](https://github.com/necoz-oss/is-kit/pull/392). Thanks for the thoughtful test coverage and careful validation! 😸

- **@psjdeveloper** improved the runtime coverage for `define` in [[#394](https://github.com/necoz-oss/is-kit/pull/394)](https://github.com/necoz-oss/is-kit/pull/394), covering boolean coercion, input forwarding, and predicate invocation behavior. Thanks for taking the initiative and contributing! 🎉

We're really happy to have all of you contributing to `is-kit` and the Necoz community.

Thanks and we hope to see you around again! 😸

### New Contributors

* @diyaryavuz made their first contribution in https://github.com/necoz-oss/is-kit/pull/377
* @Pratham2511 made their first contribution in https://github.com/necoz-oss/is-kit/pull/384
* @Aaqibhafeezkhan made their first contribution in https://github.com/necoz-oss/is-kit/pull/385
* @crims0n made their first contribution in https://github.com/necoz-oss/is-kit/pull/386
* @Doomguy-BFG9000 made their first contribution in https://github.com/necoz-oss/is-kit/pull/392
* @psjdeveloper made their first contribution in https://github.com/necoz-oss/is-kit/pull/394

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.16.3...v1.16.4

[v1.16.4]: https://github.com/necoz-oss/is-kit/compare/v1.16.3...v1.16.4

## [v1.16.3] - 2026-11-01

### Docs

- 1.16.2 by @github-actions[bot] in [#369](https://github.com/necoz-oss/is-kit/pull/369)
- clarify safeParse tagged-result semantics (#359) by @guhcostan in [#370](https://github.com/necoz-oss/is-kit/pull/370)
- clarify isNumber finite-number semantics by @nuriadevs in [#371](https://github.com/necoz-oss/is-kit/pull/371)

### Test

- strengthen refineKey type-level regression coverage by @AmirAbaris in [#372](https://github.com/necoz-oss/is-kit/pull/372)

### Chore

- point GitHub links at necoz-oss by @nyaomaru in [#373](https://github.com/necoz-oss/is-kit/pull/373)
- Release: 1.16.3 by @github-actions[bot] in [#374](https://github.com/necoz-oss/is-kit/pull/374)

### What's new 🚀

This release includes documentation improvements, stronger type-level regression coverage, and our move to the **Necoz** organization! 😸

### Welcome, New Contributors! 🎉

A big welcome and thank you to our three new contributors!

- **@guhcostan** improved the documentation for `safeParse`, making tagged-result semantics easier to understand. Thank you for helping make is-kit clearer! 😸
- **@nuriadevs** clarified the finite-number semantics of `isNumber`, helping developers better understand its behavior. Thanks for the thoughtful documentation improvement! 🙌
- **@AmirAbaris** strengthened the type-level regression tests for `refineKey`, helping us keep TypeScript inference reliable. Thank you for improving is-kit's robustness! 💪

We're happy to have you contributing to `is-kit` and the Necoz community!

**Stay a Good Cat! 😸**

### New Contributors

* @guhcostan made their first contribution in https://github.com/necoz-oss/is-kit/pull/370
* @nuriadevs made their first contribution in https://github.com/necoz-oss/is-kit/pull/371
* @AmirAbaris made their first contribution in https://github.com/necoz-oss/is-kit/pull/372

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.16.2...v1.16.3

[v1.16.3]: https://github.com/necoz-oss/is-kit/compare/v1.16.2...v1.16.3

## [v1.16.2] - 2026-10-31

### Fixed

- use patched runtimes for eMudhra CA mitigation by @nyaomaru in [#364](https://github.com/necoz-oss/is-kit/pull/364)
  - Why: Use patched runtimes for eMudhra CA mitigation.

### Changed

- streamline field validation loops by @nyaomaru in [#365](https://github.com/necoz-oss/is-kit/pull/365)
- share API catalog and card navigation by @nyaomaru in [#367](https://github.com/necoz-oss/is-kit/pull/367)

### Docs

- 1.16.1 by @github-actions[bot] in [#363](https://github.com/necoz-oss/is-kit/pull/363)

### Test

- cover nested object type inference by @nyaomaru in [#366](https://github.com/necoz-oss/is-kit/pull/366)

### Chore

- Release: 1.16.2 by @github-actions[bot] in [#368](https://github.com/necoz-oss/is-kit/pull/368)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.16.1...v1.16.2

[v1.16.2]: https://github.com/necoz-oss/is-kit/compare/v1.16.1...v1.16.2

## [v1.16.1] - 2026-10-24

### Changed

- decouple combinators from deprecated helpers by @nyaomaru in [#361](https://github.com/necoz-oss/is-kit/pull/361)

### Docs

- 1.16.0 by @github-actions[bot] in [#352](https://github.com/necoz-oss/is-kit/pull/352)
- reframe homepage around type-safe runtime boundaries by @nyaomaru in [#356](https://github.com/necoz-oss/is-kit/pull/356)

### Chore

- pin Node.js 22.23.4 for the October 2026 security release by @nyaomaru in [#353](https://github.com/necoz-oss/is-kit/pull/353)
- Release: 1.16.1 by @github-actions[bot] in [#362](https://github.com/necoz-oss/is-kit/pull/362)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.16.0...v1.16.1

[v1.16.1]: https://github.com/necoz-oss/is-kit/compare/v1.16.0...v1.16.1

## [v1.16.0] - 2026-10-20

### Added

- add explicit fallback variants for discriminated union by @nyaomaru in [#349](https://github.com/necoz-oss/is-kit/pull/349)

### Fixed

- allow freshly published JSR smoke tests by @nyaomaru in [#344](https://github.com/necoz-oss/is-kit/pull/344)
  - Why: The post-publish Deno smoke test fails when the newly published JSR version is younger than Deno's minimum dependency age. Add `--minimum-dependency-age=0` to this invocation so th
- reject invalid struct schema fields by @nyaomaru in [#346](https://github.com/necoz-oss/is-kit/pull/346)
- use dedicated OGP image by @nyaomaru in [#350](https://github.com/necoz-oss/is-kit/pull/350)

### Changed

- iterate array guards by index by @nyaomaru in [#347](https://github.com/necoz-oss/is-kit/pull/347)

### Docs

- 1.15.3 by @github-actions[bot] in [#343](https://github.com/necoz-oss/is-kit/pull/343)

### Test

- add packed package compatibility matrix by @nyaomaru in [#348](https://github.com/necoz-oss/is-kit/pull/348)

### Chore

- Release: 1.16.0 by @github-actions[bot] in [#351](https://github.com/necoz-oss/is-kit/pull/351)

### What's new 🚀

#### Classify future discriminant values with an explicit fallback

`discriminatedUnionWithFallback` adds an explicit fallback path for discriminated unions whose input may contain variants that the current application does not know about yet.

This is useful at open boundaries such as:

- versioned APIs that may introduce new event types
- webhook or event-stream consumers
- plugin or protocol messages
- AST or schema versions where newer node kinds may appear

Known variants are still validated exhaustively with their existing guards. If an input uses a known discriminant but has an invalid shape, validation fails as usual.

Only an undeclared discriminant reaches the fallback factory.

The fallback is then transformed into one canonical variant, keeping the resulting union closed enough for an exhaustive `switch`.

```ts
import {
  discriminatedUnionWithFallback,
  isNumber,
  oneOfValues,
  typedStruct
} from 'is-kit';

type Event =
  | { kind: 'click'; x: number; y: number }
  | { kind: 'scroll'; delta: number };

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
    create: (input, originalKind) => ({
      input,
      originalKind
    })
  }
);

const result = classifyEvent({
  kind: 'hover',
  target: 'button'
});

if (result.valid) {
  switch (result.value.kind) {
    case 'click':
      result.value.x;
      break;

    case 'scroll':
      result.value.delta;
      break;

    case 'unknown':
      result.value.originalKind; // 'hover'
      result.value.input;
      break;
  }
}
```

For an undeclared input such as

```ts
{ kind: 'hover', target: 'button' }
```

the decoder produces a canonical fallback variant

```ts
{
  kind: 'unknown',
  originalKind: 'hover',
  input: { kind: 'hover', target: 'button' }
}
```

This differs from silently accepting an open union, downstream code still sees a finite set of variants `click`, `scroll`, or `unknown`.

A malformed known branch does not fall through to `unknown`

```ts
classifyEvent({
  kind: 'click',
  x: 'invalid',
  y: 24
});
// { valid: false }
```

The fallback factory can also reject an undeclared variant explicitly by returning `undefined`.

```ts
const classifyEvent = discriminatedUnionWithFallback<Event>()(
  'kind',
  ['click', 'scroll'],
  guards,
  {
    tag: 'unknown',
    create: (_input, originalKind) =>
      originalKind === 'experimental'
        ? undefined
        : { originalKind }
  }
);
```

Because fallback handling transforms the original input into a new canonical variant, 

`discriminatedUnionWithFallback` returns a `ParseResult` decoder rather than a type guard. 👍

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.15.3...v1.16.0

[v1.16.0]: https://github.com/necoz-oss/is-kit/compare/v1.15.3...v1.16.0

## [v1.15.3] - 2026-10-12

### Fixed

- use Jev for changelog WHY selection by @nyaomaru in [#332](https://github.com/necoz-oss/is-kit/pull/332)
- align recordOf literal-key narrowing by @nyaomaru in [#333](https://github.com/necoz-oss/is-kit/pull/333)
  - Why: Return `Readonly<Partial<Record<K, V>>>` for literal and template-literal key domains, because matching keys may be absent.
- use native Error brand checks by @nyaomaru in [#336](https://github.com/necoz-oss/is-kit/pull/336)

### Changed

- optimize required-only exact validation by @nyaomaru in [#341](https://github.com/necoz-oss/is-kit/pull/341)
  - Why: Required-only `struct(..., { exact: true })` schemas currently check every enumerable key with `Set.has` after validating their required fields. This adds a fast path that skips th

### Docs

- 1.15.2 by [bot] by @github-actions in [#331](https://github.com/necoz-oss/is-kit/pull/331)

### Test

- add Deno JSR smoke test by @nyaomaru in [#335](https://github.com/necoz-oss/is-kit/pull/335)

### Chore

- Release: 1.15.3 by [bot] by @github-actions in [#342](https://github.com/necoz-oss/is-kit/pull/342)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.15.2...v1.15.3

[v1.15.3]: https://github.com/necoz-oss/is-kit/compare/v1.15.2...v1.15.3

## [v1.15.2] - 2026-10-10

### Fixed

- reject symbol-keyed struct schemas by @nyaomaru in [#329](https://github.com/necoz-oss/is-kit/pull/329)
  - Why: Reject symbol-keyed struct schemas.

### Docs

- 1.15.1 by [bot] by @github-actions in [#321](https://github.com/necoz-oss/is-kit/pull/321)
- note cloud agent toolchain and docs host by @nyaomaru in [#326](https://github.com/necoz-oss/is-kit/pull/326)

### Test

- typecheck the packed package from ESM and CJS by @nyaomaru in [#327](https://github.com/necoz-oss/is-kit/pull/327)

### Chore

- Release: 1.15.2 by [bot] by @github-actions in [#330](https://github.com/necoz-oss/is-kit/pull/330)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.15.1...v1.15.2

[v1.15.2]: https://github.com/necoz-oss/is-kit/compare/v1.15.1...v1.15.2

## [v1.15.1] - 2026-10-03

### Fixed

- avoid overridden iterators in array guards by @nyaomaru in [#319](https://github.com/necoz-oss/is-kit/pull/319)
  - Why: Avoid overridden iterators in array guards.

### Changed

- Release: 1.15.1 by [bot] by @github-actions in [#320](https://github.com/necoz-oss/is-kit/pull/320)

### Docs

- 1.15.0 by [bot] by @github-actions in [#313](https://github.com/necoz-oss/is-kit/pull/313)
- add documentation button in readme by @nyaomaru in [#316](https://github.com/necoz-oss/is-kit/pull/316)
- update README more understandable by @nyaomaru in [#317](https://github.com/necoz-oss/is-kit/pull/317)
- clarify is-kit landing page positioning by @nyaomaru in [#318](https://github.com/necoz-oss/is-kit/pull/318)

### Chore

- update non-major dependencies by @nyaomaru in [#315](https://github.com/necoz-oss/is-kit/pull/315)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.15.0...v1.15.1

[v1.15.1]: https://github.com/necoz-oss/is-kit/compare/v1.15.0...v1.15.1

## [v1.15.0] - 2026-09-27

### Added

- exhaustive discriminated union guards by @nyaomaru in [#311](https://github.com/necoz-oss/is-kit/pull/311)
  - Why: Require every discriminant branch and reject extra or incompatible branches at compile time.

### Changed

- Release: 1.15.0 by [bot] by @github-actions in [#312](https://github.com/necoz-oss/is-kit/pull/312)

### Docs

- 1.14.3 by [bot] by @github-actions in [#307](https://github.com/necoz-oss/is-kit/pull/307)

### Chore

- Update README.md by @nyaomaru in [#308](https://github.com/necoz-oss/is-kit/pull/308)
- Update README.md by @nyaomaru in [#309](https://github.com/necoz-oss/is-kit/pull/309)

### What's new 🚀

#### Exhaustively validate discriminated unions

`discriminatedUnion` creates one type guard from a finite discriminated union. It requires every discriminant value in both the values tuple and branch map, so TypeScript catches missing, extra, or mismatched branches before runtime.

```ts
import {
  discriminatedUnion,
  isString,
  oneOfValues,
  typedStruct
} from 'is-kit';

type Result =
  | { ok: true; value: string }
  | { ok: false; error: string };

const resultUnion = discriminatedUnion<Result>();

export const isResult = resultUnion('ok', [true, false], {
  true: typedStruct<Extract<Result, { ok: true }>>()({
    ok: oneOfValues(true),
    value: isString
  }),
  false: typedStruct<Extract<Result, { ok: false }>>()({
    ok: oneOfValues(false),
    error: isString
  })
});

declare const input: unknown;

if (isResult(input)) {
  const message = input.ok ? input.value : input.error;
}
```

It supports string, number, symbol, and boolean literal discriminants, rejects non-exhaustive domains, and prevents values that would collide as JavaScript object keys—such as 1 and '1'.

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.14.3...v1.15.0

[v1.15.0]: https://github.com/necoz-oss/is-kit/compare/v1.14.3...v1.15.0

## [v1.14.3] - 2026-09-19

### Docs

- 1.14.2 by [bot] by @github-actions in [#302](https://github.com/necoz-oss/is-kit/pull/302)
- add recursive type guards by @nyaomaru in [#304](https://github.com/necoz-oss/is-kit/pull/304)

### Chore

- add core performance workloads by @nyaomaru in [#303](https://github.com/necoz-oss/is-kit/pull/303)
- migrate build from tsup to tsdown by @nyaomaru in [#305](https://github.com/necoz-oss/is-kit/pull/305)
- Release: 1.14.3 by [bot] by @github-actions in [#306](https://github.com/necoz-oss/is-kit/pull/306)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.14.2...v1.14.3

[v1.14.3]: https://github.com/necoz-oss/is-kit/compare/v1.14.2...v1.14.3

## [v1.14.2] - 2026-09-12

### Fixed

- export lazy from core barrel by @nyaomaru in [#299](https://github.com/necoz-oss/is-kit/pull/299)

### Changed

- center generic property refinement guidance by @nyaomaru in [#293](https://github.com/necoz-oss/is-kit/pull/293)
  - Why: Reframe the Compiler API guide around the verified TypeScript 7 behavior to clarify necessary predicates.
- cover practical property refinement composition by @nyaomaru in [#300](https://github.com/necoz-oss/is-kit/pull/300)

### Docs

- 1.14.1 by [bot] by @github-actions in [#297](https://github.com/necoz-oss/is-kit/pull/297)
- add eslint-plugin-is-kit integration by @nyaomaru in [#298](https://github.com/necoz-oss/is-kit/pull/298)
- Release: 1.14.2 by [bot] by @github-actions in [#301](https://github.com/necoz-oss/is-kit/pull/301)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.14.1...v1.14.2

[v1.14.2]: https://github.com/necoz-oss/is-kit/compare/v1.14.1...v1.14.2

## [v1.14.1] - 2026-09-05

### Fixed

- preserve strict nullish combinator semantics by @nyaomaru in [#294](https://github.com/necoz-oss/is-kit/pull/294)

### Changed

- simplify nullish guards by @nyaomaru in [#292](https://github.com/necoz-oss/is-kit/pull/292)
- avoid exception-driven typed array checks by @nyaomaru in [#295](https://github.com/necoz-oss/is-kit/pull/295)

### Docs

- 1.14.0 by [bot] by @github-actions in [#288](https://github.com/necoz-oss/is-kit/pull/288)
- validate hey-api types by @nyaomaru in [#289](https://github.com/necoz-oss/is-kit/pull/289)
- clarify TypeScript 7 Compiler API compatibility by @nyaomaru in [#290](https://github.com/necoz-oss/is-kit/pull/290)
- clarify when to compose Compiler API guards by @nyaomaru in [#291](https://github.com/necoz-oss/is-kit/pull/291)

### Chore

- Release: 1.14.1 by [bot] by @github-actions in [#296](https://github.com/necoz-oss/is-kit/pull/296)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.14.0...v1.14.1

[v1.14.1]: https://github.com/necoz-oss/is-kit/compare/v1.14.0...v1.14.1

## [v1.14.0] - 2026-08-29

### Added

- add guide thumbnail by @nyaomaru in [#279](https://github.com/necoz-oss/is-kit/pull/279)
- add property refinement helpers by @nyaomaru in [#280](https://github.com/necoz-oss/is-kit/pull/280)
  - Why: These helpers cover required properties, optional properties, and indexed elements without conflating their different semantics.

### Fixed

- use OIDC for npm publishing by @nyaomaru in [#278](https://github.com/necoz-oss/is-kit/pull/278)
  - Why: The workflow now uses Node.js 24 and npm publish, removing the long-lived NPM_TOKEN fallback.
- require own elements in refineIndex by @nyaomaru in [#283](https://github.com/necoz-oss/is-kit/pull/283)
- prevent key helpers from over-narrowing union key by @nyaomaru in [#284](https://github.com/necoz-oss/is-kit/pull/284)
- use guide images in social metadata by @nyaomaru in [#286](https://github.com/necoz-oss/is-kit/pull/286)

### Changed

- document property refinements and lazy by @nyaomaru in [#281](https://github.com/necoz-oss/is-kit/pull/281)
- separate key guards from property refinements by @nyaomaru in [#285](https://github.com/necoz-oss/is-kit/pull/285)

### Docs

- 1.13.0 by [bot] by @github-actions in [#277](https://github.com/necoz-oss/is-kit/pull/277)

### Test

- add TypeScript compatibility matrix by @nyaomaru in [#282](https://github.com/necoz-oss/is-kit/pull/282)

### Chore

- Release: 1.14.0 by [bot] by @github-actions in [#287](https://github.com/necoz-oss/is-kit/pull/287)

### What's new 🚀

#### Refine nested properties with reusable type guards

is-kit now provides three helpers for lifting an existing refinement onto an object property or array element:

- `refineKey`:  refine a required property
- `refineDefinedKey`: refine an optional property when defined and make it required in the narrowed type
- `refineIndex`: require and refine a defined own array element

They work with any compatible TypeScript type guard, including the TypeScript Compiler API, without adding a runtime or peer dependency on TypeScript.

```ts
import * as ts from 'typescript';
import {
  and,
  refineDefinedKey,
  refineIndex,
  refineKey
} from 'is-kit';

const isIdentifierCall = and(
  ts.isCallExpression,
  refineKey('expression', ts.isIdentifier)
);

const isVariableWithCallInitializer = and(
  ts.isVariableDeclaration,
  refineDefinedKey('initializer', ts.isCallExpression)
);

const isCallWithStringFirstArgument = and(
  ts.isCallExpression,
  refineKey('arguments', refineIndex(0, ts.isStringLiteral))
);

declare const node: ts.Node;

if (isIdentifierCall(node)) {
  node.expression.text;
  // node.expression is ts.Identifier
}

if (isVariableWithCallInitializer(node)) {
  node.initializer.expression;
  // node.initializer is present and is ts.CallExpression
}

if (isCallWithStringFirstArgument(node)) {
  node.arguments[0].text;
  // node.arguments[0] is present and is ts.StringLiteral
}
```

The helpers preserve the original parent type while narrowing only the property or element checked at runtime.

`refineDefinedKey` returns false for missing or undefined properties without passing those values to the supplied refinement. `refineIndex` does the same for out-of-bounds indices, sparse holes, inherited indexed values, and explicitly undefined elements.

For these property-refinement helpers, keys must identify one concrete property, and indices must be non-negative integer literals. Broad keys, unions, template-literal patterns, and branded multi-value key domains are rejected at compile time so one runtime lookup cannot incorrectly narrow multiple locations.

#### Safer narrowing for dynamic keys

`hasKey`, `hasKeys`, `equalsKey`, and `narrowKeyTo` now provide key-specific narrowing only when the key identifies one concrete property.

Union and broad keys remain usable as runtime checks, but safely fall back to object-only narrowing—or preserve the base guard type for `narrowKeyTo` because checking one runtime-selected key cannot prove that every possible key was checked.

The published declarations are tested with TypeScript 5.7 through 7.0.

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.13.0...v1.14.0

[v1.14.0]: https://github.com/necoz-oss/is-kit/compare/v1.13.0...v1.14.0

## [v1.13.0] - 2026-08-22

### Added

- support known-domain refinement composition by @nyaomaru in [#274](https://github.com/necoz-oss/is-kit/pull/274)
  - Why: Support known-domain refinement composition to enhance type safety and flexibility in type definitions.

### Docs

- 1.12.1 by [bot] by @github-actions in [#269](https://github.com/necoz-oss/is-kit/pull/269)
- add guide for keeping type guards in sync by @nyaomaru in [#270](https://github.com/necoz-oss/is-kit/pull/270)
- add guide for validating unknown values by @nyaomaru in [#271](https://github.com/necoz-oss/is-kit/pull/271)
- migrate documentation URLs to is-kit.dev by @nyaomaru in [#272](https://github.com/necoz-oss/is-kit/pull/272)
- use PNG image for social previews by @nyaomaru in [#273](https://github.com/necoz-oss/is-kit/pull/273)
- extract shared guide components by @nyaomaru in [#275](https://github.com/necoz-oss/is-kit/pull/275)

### What's new 🚀

#### Compose refinements while preserving their input domain

`and`, `andAll`, `or`, and `oneOf` now preserve the original input domain when composing refinements.

Previously, composing type predicates could widen the resulting function back to a guard accepting `unknown`. The returned predicate now remains a `Refine<A, B>`, retaining both its known input type and final narrowed output.

```ts
import { and, andAll, oneOf, or } from 'is-kit';
import type { Refine } from 'is-kit';

type AstNode =
  | { kind: 'identifier'; text: string }
  | { kind: 'literal'; value: string }
  | { kind: 'call'; expression: AstNode };

type Identifier = Extract<AstNode, { kind: 'identifier' }>;
type Literal = Extract<AstNode, { kind: 'literal' }>;
type Call = Extract<AstNode, { kind: 'call' }>;

type IdentifierCall = Call & {
  expression: Identifier;
};

type NamedIdentifierCall = IdentifierCall & {
  expression: Identifier & { text: 'run' };
};

const isIdentifier = (node: AstNode): node is Identifier =>
  node.kind === 'identifier';

const isLiteral = (node: AstNode): node is Literal =>
  node.kind === 'literal';

const hasIdentifierExpression = (
  node: Call
): node is IdentifierCall => isIdentifier(node.expression);

const hasRunExpression = (
  node: IdentifierCall
): node is NamedIdentifierCall => node.expression.text === 'run';

const identifierCall = and(isCall, hasIdentifierExpression);
// Refine<AstNode, IdentifierCall>

const namedIdentifierCall = andAll(
  isCall,
  hasIdentifierExpression,
  hasRunExpression
);
// Refine<AstNode, NamedIdentifierCall>

const identifierOrLiteral = or(isIdentifier, isLiteral);
// Refine<AstNode, Identifier | Literal>

const leafNode = oneOf(isIdentifier, isLiteral);
// Refine<AstNode, Identifier | Literal>
```

The refinements can be reused directly with values whose domain is already known:

```ts
declare const node: AstNode;

if (namedIdentifierCall(node)) {
  node.expression.text;
  // 'run'
}
```

#### Forward generic refinement chains to `andAll`

Higher-order helpers can now forward generically constrained refinements without losing their narrowing.

This includes:

- generically constrained individual refinements;
- homogeneous refinement arrays and rest tuples;
- progressive heterogeneous refinement chains;
- concrete tuples whose refinements accept a broader input domain.

```ts
import { andAll } from 'is-kit';
import type { Refine } from 'is-kit';

function composeChain<
  A,
  B extends A,
  C extends B,
  D extends C,
  E extends D,
  F extends Refine<A, B>,
  Steps extends [
    Refine<B, C>,
    Refine<C, D>,
    Refine<D, E>
  ]
>(precondition: F, steps: Steps) {
  return andAll(precondition, ...steps);
  // Refine<A, E>
}
```

For a generic readonly tuple, pass the tuple directly instead of spreading it:

```ts
function composeReadonlyChain<
  A,
  B extends A,
  C extends B,
  D extends C,
  E extends D,
  F extends Refine<A, B>,
  Steps extends readonly [
    Refine<B, C>,
    Refine<C, D>,
    Refine<D, E>
  ]
>(precondition: F, steps: Steps) {
  return andAll(precondition, steps);
  // Refine<A, E>
}
```

Existing spread calls remain supported:

```ts
const namedIdentifierCall = andAll(
  isCall,
  hasIdentifierExpression,
  hasRunExpression
);
```

#### Safer refinement constraints

Refinement combinators now reject ordinary boolean-returning functions where a type predicate is required.

```ts
andAll(isPositive);
```

This prevents a boolean callback from being treated as proof of type narrowing. Invalid refinement chains whose output does not extend the preceding input are also rejected.

#### Improved public refinement types

`Predicate<T>` is now defined in terms of `Refinement<unknown, T>`, establishing `Refinement<A, B>` as the common representation for both unknown-input guards and known-domain refinements.

`GuardedOf<F>` can now extract the narrowed output from either form.

```ts
import type {
  GuardedOf,
  Predicate,
  Refinement
} from 'is-kit';

type StringPredicate = Predicate<string>;
type StringRefinement = Refinement<string | number, string>;

type PredicateOutput = GuardedOf<StringPredicate>;
// string

type RefinementOutput = GuardedOf<StringRefinement>;
// string
```

#### 📄 Documentation improvements 

The documentation is now available at [is-kit.dev](https://is-kit.dev/).

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.12.1...v1.13.0

[v1.13.0]: https://github.com/necoz-oss/is-kit/compare/v1.12.1...v1.13.0

## [v1.12.1] - 2026-08-15

### Added

- add vlt installation support by @nyaomaru in [#266](https://github.com/necoz-oss/is-kit/pull/266)

### Docs

- 1.12.0 by [bot] by @github-actions in [#261](https://github.com/necoz-oss/is-kit/pull/261)
- add API reference metadata by @nyaomaru in [#264](https://github.com/necoz-oss/is-kit/pull/264)
- add nullish array filtering guide by @nyaomaru in [#267](https://github.com/necoz-oss/is-kit/pull/267)

### Chore

- update README by @nyaomaru in [#262](https://github.com/necoz-oss/is-kit/pull/262)
- add issue forms by @nyaomaru in [#263](https://github.com/necoz-oss/is-kit/pull/263)
- add Google site verification file by @nyaomaru in [#265](https://github.com/necoz-oss/is-kit/pull/265)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.12.0...v1.12.1

[v1.12.1]: https://github.com/necoz-oss/is-kit/compare/v1.12.0...v1.12.1

## [v1.12.0] - 2026-08-08

### Added

- add internal decoder by @nyaomaru in [#256](https://github.com/necoz-oss/is-kit/pull/256)
- add Codex Marketplace skill by @nyaomaru in [#258](https://github.com/necoz-oss/is-kit/pull/258)
- add isNotNil guard by @nyaomaru in [#259](https://github.com/necoz-oss/is-kit/pull/259)
  - Why: Add `isNotNil` as a dedicated generic guard for excluding `null` and `undefined` values.

### Docs

- 1.11.7 by [bot] by @github-actions in [#254](https://github.com/necoz-oss/is-kit/pull/254)
- document public type exports by @nyaomaru in [#255](https://github.com/necoz-oss/is-kit/pull/255)

### Test

- add packed package smoke coverage by @nyaomaru in [#257](https://github.com/necoz-oss/is-kit/pull/257)

### Chore

- Release: 1.12.0 by [bot] by @github-actions in [#260](https://github.com/necoz-oss/is-kit/pull/260)

### What's new 🚀

#### Add `isNotNil`

`isNotNil` checks whether a value is neither `null` nor `undefined`.

It is the inverse of `isNil` and narrows the input to `NonNullable<T>`. This makes it especially useful with `Array.prototype.filter`, where nullish entries can be removed without a type assertion.

```ts
import { isNotNil } from 'is-kit';

const values: Array<string | null | undefined> = [
  'Ada',
  null,
  'Neko',
  undefined
];

const names = values.filter(isNotNil);
// string[]
```

Unlike a truthiness check,`isNotNil` preserves other falsy values and rejects only null and undefined.

```ts
isNotNil(null); // false
isNotNil(undefined); // false

isNotNil(0); // true
isNotNil(''); // true
isNotNil(false); // true
isNotNil(Number.NaN); // true
```

Use `isNil` when detecting nullish values and `isNotNil` when requiring a present value or filtering nullish entries.

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.11.7...v1.12.0

[v1.12.0]: https://github.com/necoz-oss/is-kit/compare/v1.11.7...v1.12.0

## [v1.11.7] - 2026-08-01

### Changed

- improve metadata and search indexing by @nyaomaru in [#251](https://github.com/necoz-oss/is-kit/pull/251)

### Docs

- 1.11.6 by [bot] by @github-actions in [#250](https://github.com/necoz-oss/is-kit/pull/250)

### Chore

- deprecate utility exports v2 by @nyaomaru in [#252](https://github.com/necoz-oss/is-kit/pull/252)

### Deprecated utility exports

The following low-level utility exports are now deprecated and will be removed from the package root in `is-kit` v2:

- `everyArrayValue`
- `everyTupleValue`
- `everySetValue`
- `everyMapEntry`
- `everyOwnEnumerableEntry`
- `toBooleanPredicates`

They remain available throughout v1, so this release introduces no runtime or type compatibility break.

Use native iteration for boolean checks, or the corresponding narrowing guards:

`arrayOf`, `tupleOf`, `setOf`, `mapOf`, and `recordOf`.`toBooleanPredicates` can be replaced with the original predicate array.

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.11.6...v1.11.7

[v1.11.7]: https://github.com/necoz-oss/is-kit/compare/v1.11.6...v1.11.7

## [v1.11.6] - 2026-07-25

### Changed

- use direct imports for internal utilities by @nyaomaru in [#246](https://github.com/necoz-oss/is-kit/pull/246)

### Docs

- 1.11.5 by [bot] by @github-actions in [#244](https://github.com/necoz-oss/is-kit/pull/244)
- add security policy by @nyaomaru in [#245](https://github.com/necoz-oss/is-kit/pull/245)

### Test

- verify root entrypoint exports by @nyaomaru in [#247](https://github.com/necoz-oss/is-kit/pull/247)
- enforce exact root export contract by @nyaomaru in [#248](https://github.com/necoz-oss/is-kit/pull/248)

### Chore

- Release: 1.11.6 by [bot] by @github-actions in [#249](https://github.com/necoz-oss/is-kit/pull/249)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.11.5...v1.11.6

[v1.11.6]: https://github.com/necoz-oss/is-kit/compare/v1.11.5...v1.11.6

## [v1.11.5] - 2026-07-20

### Fixed

- use latest package for agent setup commands by @nyaomaru in [#241](https://github.com/necoz-oss/is-kit/pull/241)
- use intrinsic brand checks for built-ins by @nyaomaru in [#242](https://github.com/necoz-oss/is-kit/pull/242)

### Docs

- 1.11.4 by [bot] by @github-actions in [#240](https://github.com/necoz-oss/is-kit/pull/240)

### Chore

- Release: 1.11.5 by [bot] by @github-actions in [#243](https://github.com/necoz-oss/is-kit/pull/243)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.11.4...v1.11.5

[v1.11.5]: https://github.com/necoz-oss/is-kit/compare/v1.11.4...v1.11.5

## [v1.11.4] - 2026-07-19

### Added

- add AI agent discovery and setup by @nyaomaru in [#238](https://github.com/necoz-oss/is-kit/pull/238)

### Docs

- 1.11.3 by [bot] by @github-actions in [#237](https://github.com/necoz-oss/is-kit/pull/237)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.11.3...v1.11.4

[v1.11.4]: https://github.com/necoz-oss/is-kit/compare/v1.11.3...v1.11.4

## [v1.11.3] - 2026-07-18

### Added

- export shared struct options type by @nyaomaru in [#235](https://github.com/necoz-oss/is-kit/pull/235)

### Docs

- 1.11.2 by [bot] by @github-actions in [#233](https://github.com/necoz-oss/is-kit/pull/233)

### Chore

- upgrade docs toolcha by @nyaomaru in [#234](https://github.com/necoz-oss/is-kit/pull/234)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.11.2...v1.11.3

[v1.11.3]: https://github.com/necoz-oss/is-kit/compare/v1.11.2...v1.11.3

## [v1.11.2] - 2026-07-11

### Changed

- expose typed struct schema types by @nyaomaru in [#231](https://github.com/necoz-oss/is-kit/pull/231)

### Docs

- 1.11.1 by [bot] by @github-actions in [#230](https://github.com/necoz-oss/is-kit/pull/230)

### Chore

- Release: 1.11.2 by [bot] by @github-actions in [#232](https://github.com/necoz-oss/is-kit/pull/232)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.11.1...v1.11.2

[v1.11.2]: https://github.com/necoz-oss/is-kit/compare/v1.11.1...v1.11.2

## [v1.11.1] - 2026-07-05

### Changed

- centralize own property checks by @nyaomaru in [#228](https://github.com/necoz-oss/is-kit/pull/228)

### Docs

- 1.11.0 by [bot] by @github-actions in [#226](https://github.com/necoz-oss/is-kit/pull/226)
- guide AI guard composition by @nyaomaru in [#227](https://github.com/necoz-oss/is-kit/pull/227)

### Chore

- Release: 1.11.1 by [bot] by @github-actions in [#229](https://github.com/necoz-oss/is-kit/pull/229)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.11.0...v1.11.1

[v1.11.1]: https://github.com/necoz-oss/is-kit/compare/v1.11.0...v1.11.1

## [v1.11.0] - 2026-07-04

### Added

- add isFile guard by @nyaomaru in [#222](https://github.com/necoz-oss/is-kit/pull/222)
  - Why: Add `isFile` as a platform guard for `File` objects to ensure compatibility across different environments.
- is-nil by @nyaomaru in [#223](https://github.com/necoz-oss/is-kit/pull/223)

### Changed

- utils internals by @nyaomaru in [#224](https://github.com/necoz-oss/is-kit/pull/224)

### Docs

- 1.10.0 by [bot] by @github-actions in [#221](https://github.com/necoz-oss/is-kit/pull/221)

### Chore

- Release: 1.11.0 by [bot] by @github-actions in [#225](https://github.com/necoz-oss/is-kit/pull/225)

### What's new 🚀

#### Add `isFile`

`isFile` checks whether a value is a `File` object and narrows it to `File`.

This is useful when validating values from file inputs, drag-and-drop handlers, or upload boundaries before reading file metadata.

```ts
import { isFile } from 'is-kit';

const value: unknown = new File(['hello'], 'hello.txt', {
  type: 'text/plain'
});

if (isFile(value)) {
  value.name; // string
  value.size; // number
  value.type; // string
}
```

`isFile` only accepts actual File instances. A Blob is not treated as a File.

```ts
import { isFile } from 'is-kit';

isFile(new File(['hello'], 'hello.txt')); // true
isFile(new Blob(['hello'])); // false
isFile({ name: 'hello.txt' }); // false
```

#### Add isNil

`isNil` checks whether a value is null or undefined.

Use it when you want to reject only nullish values while keeping other falsy values such as 0, '', and false.

```ts
import { isNil } from 'is-kit';

isNil(null); // true
isNil(undefined); // true

isNil(0); // false
isNil(''); // false
isNil(false); // false
```

It also works as a type guard for narrowing nullable values.

```ts
import { isNil } from 'is-kit';

function displayName(name: string | null | undefined) {
  if (isNil(name)) {
    return 'Guest';
  }

  return name.toUpperCase(); // name is string
}
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.10.0...v1.11.0

[v1.11.0]: https://github.com/necoz-oss/is-kit/compare/v1.10.0...v1.11.0

## [v1.10.0] - 2026-06-27

### Added

- add lazy guard for recursive structures by @nyaomaru in [#219](https://github.com/necoz-oss/is-kit/pull/219)

### Docs

- 1.9.0 by [bot] by @github-actions in [#218](https://github.com/necoz-oss/is-kit/pull/218)

### Chore

- Release: 1.10.0 by [bot] by @github-actions in [#220](https://github.com/necoz-oss/is-kit/pull/220)

### What’s new 🚀

Added lazy for defining guards for recursive data structures. The guard is initialized on first use and cached for subsequent validations.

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

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.9.0...v1.10.0

[v1.10.0]: https://github.com/necoz-oss/is-kit/compare/v1.9.0...v1.10.0

## [v1.9.0] - 2026-06-21

### Added

- add safeJsonParse by @nyaomaru in [#215](https://github.com/necoz-oss/is-kit/pull/215)
  - Why: To provide a type-safe decode-then-guard boundary for JSON parsing.

### Fixed

- enable WHY extraction in changelog workflow by @nyaomaru in [#216](https://github.com/necoz-oss/is-kit/pull/216)

### Docs

- 1.8.2 by [bot] by @github-actions in [#214](https://github.com/necoz-oss/is-kit/pull/214)

### Chore

- Release: 1.9.0 by [bot] by @github-actions in [#217](https://github.com/necoz-oss/is-kit/pull/217)

### What's new 🚀

#### Add `safeJsonParse`

`safeJsonParse` provides a type-safe boundary for parsing and validating JSON input.

`JSON.parse` returns `any`, which can allow unvalidated data to enter typed code. `safeJsonParse` instead decodes JSON as `unknown` and returns the value only when it passes the supplied type guard.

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

const result = safeJsonParse(
  '{"id":"user-1","name":"Neko"}',
  isUser
);

if (result.valid) {
  result.value.id; // string
  result.value.name; // string
}
```

Invalid JSON and values that do not satisfy the guard both return `{ valid: false }`:

```ts
safeJsonParse('{"id":', isUser);
// { valid: false }

safeJsonParse('{"id":1,"name":"Neko"}', isUser);
// { valid: false }
```

`safeJsonParse` does not coerce values or depend on HTTP, OpenAPI, or another schema format. It is a small decode-then-guard helper built on the existing `ParseResult<T>` contract.

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.8.2...v1.9.0

[v1.9.0]: https://github.com/necoz-oss/is-kit/compare/v1.8.2...v1.9.0

## [v1.8.2] - 2026-06-20

### Changed

- stabilize struct and typedStruct contracts by @nyaomaru in [#210](https://github.com/necoz-oss/is-kit/pull/210)

### Docs

- 1.8.1 by [bot] by @github-actions in [#209](https://github.com/necoz-oss/is-kit/pull/209)

### Test

- cover Set rejection in struct by @nyaomaru in [#211](https://github.com/necoz-oss/is-kit/pull/211)

### Chore

- update development dependencies by @nyaomaru in [#212](https://github.com/necoz-oss/is-kit/pull/212)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.8.1...v1.8.2

[v1.8.2]: https://github.com/necoz-oss/is-kit/compare/v1.8.1...v1.8.2

## [v1.8.1] - 2026-06-13

### Changed

- remove typedStruct schema casts by @nyaomaru in [#207](https://github.com/necoz-oss/is-kit/pull/207)

### Docs

- 1.8.0 by [bot] by @github-actions in [#206](https://github.com/necoz-oss/is-kit/pull/206)

### Chore

- Release: 1.8.1 by [bot] by @github-actions in [#208](https://github.com/necoz-oss/is-kit/pull/208)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.8.0...v1.8.1

[v1.8.1]: https://github.com/necoz-oss/is-kit/compare/v1.8.0...v1.8.1

## [v1.8.0] - 2026-06-06

### Added

- add typedStruct combinator by @nyaomaru in [#204](https://github.com/necoz-oss/is-kit/pull/204)

### Fixed

- fix primary color token by @nyaomaru in [#203](https://github.com/necoz-oss/is-kit/pull/203)

### Docs

- 1.7.4 by [bot] by @github-actions in [#202](https://github.com/necoz-oss/is-kit/pull/202)

### What's new 🚀

### Add `typedStruct`

`typedStruct<T>()` is a typed wrapper around `struct` for keeping hand-written object guards aligned with an existing TypeScript object type.

`struct(...)` infers a type from the fields you provide, which is useful for small local guards. But when a type already exists elsewhere, a hand-written guard can drift from that type without TypeScript noticing.

```ts
import { isNumber, isString, optionalKey, typedStruct } from 'is-kit';

type User = {
  id: number;
  name: string;
  nickname?: string;
};

const isUser = typedStruct<User>()({
  id: isNumber,
  name: isString,
  nickname: optionalKey(isString)
});

isUser({ id: 1, name: 'Neko' }); // true
isUser({ id: 1, name: 'Neko', nickname: 'nya' }); // true
isUser({ id: 1, name: 'Neko', nickname: 123 }); // false
```

This catches drift at compile time:

```ts
typedStruct<User>()({
  id: isNumber
  // TypeScript error:
  // missing name and nickname fields
});

typedStruct<User>()({
  id: isNumber,
  name: isNumber,
  // TypeScript error:
  // name must use a string guard
  nickname: optionalKey(isString)
});
```

This is useful when you already have a domain DTO or generated API type and want an explicit runtime guard to stay in sync with it. It does not generate validators from types, and it does not change struct runtime behavior.

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.7.4...v1.8.0

[v1.8.0]: https://github.com/necoz-oss/is-kit/compare/v1.7.4...v1.8.0

## [v1.7.4] - 2026-05-30

### Fixed

- fix mise config by @nyaomaru in [#196](https://github.com/necoz-oss/is-kit/pull/196)
- fix version bump by @nyaomaru in [#200](https://github.com/necoz-oss/is-kit/pull/200)

### Changed

- update pnpm v11.2.2 by @nyaomaru in [#195](https://github.com/necoz-oss/is-kit/pull/195)
- migrate linting and formatting to oxc by @nyaomaru in [#197](https://github.com/necoz-oss/is-kit/pull/197)
- consolidate GitHub Actions setup by @nyaomaru in [#198](https://github.com/necoz-oss/is-kit/pull/198)
- share object tag guard creation by @nyaomaru in [#199](https://github.com/necoz-oss/is-kit/pull/199)

### Docs

- 1.7.3 by [bot] by @github-actions in [#193](https://github.com/necoz-oss/is-kit/pull/193)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.7.3...v1.7.4

[v1.7.4]: https://github.com/necoz-oss/is-kit/compare/v1.7.3...v1.7.4

## [v1.7.3] - 2026-05-23

### Changed

- use isFunction in struct optional field guard by @nyaomaru in [#190](https://github.com/necoz-oss/is-kit/pull/190)

### Docs

- 1.7.2 by [bot] by @github-actions in [#189](https://github.com/necoz-oss/is-kit/pull/189)
- update pnpm version references by @nyaomaru in [#191](https://github.com/necoz-oss/is-kit/pull/191)

### Chore

- Release: 1.7.3 by [bot] by @github-actions in [#192](https://github.com/necoz-oss/is-kit/pull/192)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.7.2...v1.7.3

[v1.7.3]: https://github.com/necoz-oss/is-kit/compare/v1.7.2...v1.7.3

## [v1.7.2] - 2026-05-16

### Changed

- clean up object guard internals by @nyaomaru in [#186](https://github.com/necoz-oss/is-kit/pull/186)
- centralize platform instance guards by @nyaomaru in [#187](https://github.com/necoz-oss/is-kit/pull/187)

### Docs

- 1.7.1 by [bot] by @github-actions in [#185](https://github.com/necoz-oss/is-kit/pull/185)

### Chore

- Update pnpm to v10.33.4 by [bot] by @renovate in [#183](https://github.com/necoz-oss/is-kit/pull/183)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.7.1...v1.7.2

[v1.7.2]: https://github.com/necoz-oss/is-kit/compare/v1.7.1...v1.7.2

## [v1.7.1] - 2026-05-09

### Fixed

- use explicit relative exports for public entrypoint by @nyaomaru in [#182](https://github.com/necoz-oss/is-kit/pull/182)

### Docs

- 1.7.0 by [bot] by @github-actions in [#180](https://github.com/necoz-oss/is-kit/pull/180)

### Chore

- Release: 1.7.1 by [bot] by @github-actions in [#184](https://github.com/necoz-oss/is-kit/pull/184)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.7.0...v1.7.1

[v1.7.1]: https://github.com/necoz-oss/is-kit/compare/v1.7.0...v1.7.1

## [v1.7.0] - 2026-05-02

### Added

- add nonEmptyArrayOf by @nyaomaru in [#178](https://github.com/necoz-oss/is-kit/pull/178)

### Docs

- 1.6.4 by [bot] by @github-actions in [#177](https://github.com/necoz-oss/is-kit/pull/177)

### Chore

- Release: 1.7.0 by [bot] by @github-actions in [#179](https://github.com/necoz-oss/is-kit/pull/179)

### What's New 🚀

Add `nonEmptyArrayOf` for stronger array narrowing

This release adds `nonEmptyArrayOf(elementGuard)`, a new collection combinator for arrays that must contain at least one element.

Unlike `arrayOf(...)`, which narrows to `readonly T[]`, `nonEmptyArrayOf(...)` narrows successful inputs to `readonly [T, ...T[]]`. 

```ts
import { nonEmptyArrayOf, isString } from 'is-kit';

const isTagList = nonEmptyArrayOf(isString);

declare const input: unknown;

if (isTagList(input)) {
  input[0].toUpperCase(); // string
}

isTagList([]); // false
isTagList(['news']); // true
isTagList(['news', 'tech']); // true
isTagList(['news', 1]); // false
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.6.4...v1.7.0

[v1.7.0]: https://github.com/necoz-oss/is-kit/compare/v1.6.4...v1.7.0

## [v1.6.4] - 2026-04-25

### Changed

- use Object.hasOwn for own-property checks by @nyaomaru in [#174](https://github.com/necoz-oss/is-kit/pull/174)
- extract reusable guard collection helpers by @nyaomaru in [#175](https://github.com/necoz-oss/is-kit/pull/175)

### Docs

- 1.6.3 by [bot] by @github-actions in [#172](https://github.com/necoz-oss/is-kit/pull/172)

### Chore

- Update pnpm to v10.33.2 by [bot] by @renovate in [#173](https://github.com/necoz-oss/is-kit/pull/173)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.6.3...v1.6.4

[v1.6.4]: https://github.com/necoz-oss/is-kit/compare/v1.6.3...v1.6.4

## [v1.6.3] - 2026-04-18

### Changed

- object tag utils by @nyaomaru in [#170](https://github.com/necoz-oss/is-kit/pull/170)

### Docs

- 1.6.2 by [bot] by @github-actions in [#167](https://github.com/necoz-oss/is-kit/pull/167)

### Chore

- Update dependency prettier to v3.8.2 by [bot] by @renovate in [#168](https://github.com/necoz-oss/is-kit/pull/168)
- Update dependency prettier to v3.8.3 by [bot] by @renovate in [#169](https://github.com/necoz-oss/is-kit/pull/169)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.6.2...v1.6.3

[v1.6.3]: https://github.com/necoz-oss/is-kit/compare/v1.6.2...v1.6.3

## [v1.6.2] - 2026-04-11

### Changed

- refine README by @nyaomaru in [#164](https://github.com/necoz-oss/is-kit/pull/164)
- reuse isZero in oneOfValues by @nyaomaru in [#165](https://github.com/necoz-oss/is-kit/pull/165)

### Docs

- 1.6.1 by [bot] by @github-actions in [#162](https://github.com/necoz-oss/is-kit/pull/162)

### Chore

- update codex config by @nyaomaru in [#163](https://github.com/necoz-oss/is-kit/pull/163)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.6.1...v1.6.2

[v1.6.2]: https://github.com/necoz-oss/is-kit/compare/v1.6.1...v1.6.2

## [v1.6.1] - 2026-04-04

### Changed

- wrap guard builders with define by @nyaomaru in [#159](https://github.com/necoz-oss/is-kit/pull/159)

### Docs

- 1.6.0 by [bot] by @github-actions in [#158](https://github.com/necoz-oss/is-kit/pull/158)

### Chore

- enforce 48-hour minimum package age by @nyaomaru in [#160](https://github.com/necoz-oss/is-kit/pull/160)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.6.0...v1.6.1

[v1.6.1]: https://github.com/necoz-oss/is-kit/compare/v1.6.0...v1.6.1

## [v1.6.0] - 2026-03-28

### Added

- add mapof setof by @nyaomaru in [#156](https://github.com/necoz-oss/is-kit/pull/156)

### Docs

- 1.5.0 by [bot] by @github-actions in [#154](https://github.com/necoz-oss/is-kit/pull/154)

### Chore

- Update pnpm to v10.33.0 by [bot] by @renovate in [#155](https://github.com/necoz-oss/is-kit/pull/155)

### What's New 🚀

Add `setOf` and `mapOf` collection combinators

This release adds two new collection guards: `setOf` and `mapOf`.

- `setOf(valueGuard)` validates that a value is a Set and that every item matches the given guard.
- `mapOf(keyGuard, valueGuard)` validates that a value is a Map and that every key/value pair matches the given guards.

These new combinators work with existing is-kit guards, support nested composition, and preserve precise readonly types after narrowing, such as `ReadonlySet<T>` and `ReadonlyMap<K, V>`.

```ts
import { mapOf, setOf, struct, isNumber, isString } from 'is-kit';

const isTags = setOf(isString);
const isScores = mapOf(isString, isNumber);

const isUserStats = struct({
  name: isString,
  tags: isTags,
  scores: isScores
});

declare const input: unknown;

if (isUserStats(input)) {
  input.tags;   // ReadonlySet<string>
  input.scores; // ReadonlyMap<string, number>
}

isTags(new Set(['new', 'vip'])); // true
isTags(new Set(['new', 1])); // false

isScores(new Map([['math', 98], ['english', 91]])); // true
isScores(new Map([['math', '98']])); // false
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.5.0...v1.6.0

[v1.6.0]: https://github.com/necoz-oss/is-kit/compare/v1.5.0...v1.6.0

## [v1.5.0] - 2026-03-21

### Added

- add `optionalKey` for struct schemas by @nyaomaru in [#152](https://github.com/necoz-oss/is-kit/pull/152)

### Docs

- 1.4.2 by [bot] by @github-actions in [#151](https://github.com/necoz-oss/is-kit/pull/151)

### Chore

- Release: 1.5.0 by [bot] by @github-actions in [#153](https://github.com/necoz-oss/is-kit/pull/153)

### What's New 🚀

- Added `optionalKey(...)` for `struct(...)` schemas.
- Use `optionalKey(...)` when a property itself may be absent. This is different from `optional(...)`, which means the key exists but the value may be undefined.

```ts
import { isString, optional, optionalKey, struct } from 'is-kit';

const isUser = struct({
  id: isString,
  nickname: optionalKey(isString),
  displayName: optionalKey(optional(isString))
});

isUser({ id: '1' }); // true
isUser({ id: '1', nickname: 'neo' }); // true
isUser({ id: '1', nickname: undefined }); // false
isUser({ id: '1', displayName: undefined }); // true
```

`struct(...)` now infers `optionalKey(...)` fields as optional object properties, while existing `optional(...)` behavior remains unchanged.

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.4.2...v1.5.0

[v1.5.0]: https://github.com/necoz-oss/is-kit/compare/v1.4.2...v1.5.0

## [v1.4.2] - 2026-03-14

### Fixed

- preserve GuardedOf narrowing in equals by @nyaomaru in [#149](https://github.com/necoz-oss/is-kit/pull/149)

### Docs

- 1.4.1 by [bot] by @github-actions in [#147](https://github.com/necoz-oss/is-kit/pull/147)

### Chore

- Update pnpm to v10.32.1 by [bot] by @renovate in [#148](https://github.com/necoz-oss/is-kit/pull/148)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.4.1...v1.4.2

[v1.4.2]: https://github.com/necoz-oss/is-kit/compare/v1.4.1...v1.4.2

## [v1.4.1] - 2026-03-07

### Changed

- remove oneOf cast and unify returned callbacks to arrow functions by @nyaomaru in [#145](https://github.com/necoz-oss/is-kit/pull/145)

### Docs

- 1.4.0 by [bot] by @github-actions in [#144](https://github.com/necoz-oss/is-kit/pull/144)

### Chore

- Release: 1.4.1 by [bot] by @github-actions in [#146](https://github.com/necoz-oss/is-kit/pull/146)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.4.0...v1.4.1

[v1.4.1]: https://github.com/necoz-oss/is-kit/compare/v1.4.0...v1.4.1

## [v1.4.0] - 2026-02-28

### Added

- add hasKeys guard with non-empty key constraint by @nyaomaru in [#142](https://github.com/necoz-oss/is-kit/pull/142)

### Docs

- 1.3.0 by [bot] by @github-actions in [#140](https://github.com/necoz-oss/is-kit/pull/140)

### Chore

- Update pnpm to v10.30.3 by [bot] by @renovate in [#141](https://github.com/necoz-oss/is-kit/pull/141)

### What's New 🚀

- Added `hasKeys(...keys)`, a multi-key presence guard and natural extension of `hasKey`.
- Enforced non-empty keys at the type level (`hasKeys()` is rejected in TypeScript).
- Added runtime-safe behavior for JS/`any` misuse: `hasKeys()` with no keys returns an always-`false` predicate instead of throwing.
- Updated docs and API reference for key helpers with `hasKeys` examples.

```ts
import { hasKeys, isNumber, isString, narrowKeyTo, oneOfValues, struct } from 'is-kit';

type User = { id: string; age: number; role: 'admin' | 'guest' | 'trial' };

const isUser = struct({
  id: isString,
  age: isNumber,
  role: oneOfValues('admin', 'guest', 'trial')
});

const hasRoleAndId = hasKeys('role', 'id');
const byRole = narrowKeyTo(isUser, 'role');
const isGuest = byRole('guest');

declare const input: unknown;

if (hasRoleAndId(input)) {
  input.role; // unknown
  input.id; // unknown
}

if (isGuest(input)) {
  input.role; // 'guest'
}
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.3.0...v1.4.0

[v1.4.0]: https://github.com/necoz-oss/is-kit/compare/v1.3.0...v1.4.0

## [v1.3.0] - 2026-02-21

### Added

- add isInstanceOf guard factory and update docs by @nyaomaru in [#138](https://github.com/necoz-oss/is-kit/pull/138)

### Docs

- 1.2.0 by [bot] by @github-actions in [#136](https://github.com/necoz-oss/is-kit/pull/136)

### Chore

- Update pnpm to v10.30.1 by [bot] by @renovate in [#137](https://github.com/necoz-oss/is-kit/pull/137)

### What's New 🚀

- Added `isInstanceOf`, a new constructor-based guard factory for object guards.
- `isInstanceOf` improves guard composition and preserves type narrowing (`InstanceType<C>`).
- Documentation now includes object-guard usage examples with `isInstanceOf`.
- No breaking changes.

```ts
import { isArray, isDate, isInstanceOf } from 'is-kit';

class Animal {}
class Dog extends Animal {}

const isAnimal = isInstanceOf(Animal);

isArray([]); // true
isDate(new Date()); // true
isAnimal(new Dog()); // true
isAnimal({}); // false
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.2.0...v1.3.0

[v1.3.0]: https://github.com/necoz-oss/is-kit/compare/v1.2.0...v1.3.0

## [v1.2.0] - 2026-02-14

### What’s New 🚀

- Added assert to `is-kit` as a minimal fail-fast helper for guard-first workflows.
- `assert` throws an Error when validation fails and preserves narrowing when it passes.
- Supports both guards and refinements, so it works naturally with existing `is-kit` composition patterns.
- Added API reference docs and examples for `guard/refine` usage.

```ts
import { assert, isString } from 'is-kit';

declare const input: unknown;
assert(isString, input, 'input must be a string');
// input is now narrowed to string
input.toUpperCase();
```

```ts
import { assert, define, isBoolean, isString, struct } from 'is-kit';

type User = { id: string; active: boolean };
type ActiveUser = User & { active: true };

const isUser = struct({
  id: isString,
  active: isBoolean,
});

const isActiveUser = define<ActiveUser>(
  (value) => isUser(value) && value.active === true
);

declare const input: unknown;
assert(isActiveUser, input);
// input is narrowed to ActiveUser here
input.active; // true
```


### Added

- assert by @nyaomaru in [#134](https://github.com/necoz-oss/is-kit/pull/134)

### Docs

- 1.1.13 by [bot] by @github-actions in [#131](https://github.com/necoz-oss/is-kit/pull/131)

### Chore

- Update pnpm to v10.29.1 by [bot] by @renovate in [#132](https://github.com/necoz-oss/is-kit/pull/132)
- Update pnpm to v10.29.3 by [bot] by @renovate in [#133](https://github.com/necoz-oss/is-kit/pull/133)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.13...v1.2.0

[v1.2.0]: https://github.com/necoz-oss/is-kit/compare/v1.1.13...v1.2.0

## [v1.1.13] - 2026-02-07

### Added

- add hasKey helper by @nyaomaru in [#129](https://github.com/necoz-oss/is-kit/pull/129)

### Docs

- 1.1.12 by [bot] by @github-actions in [#128](https://github.com/necoz-oss/is-kit/pull/128)

### Chore

- Release: 1.1.13 by [bot] by @github-actions in [#130](https://github.com/necoz-oss/is-kit/pull/130)

### What's new 🚀

Added `hasKey` for reliable own‑key checks, even when `hasOwnProperty` is overridden.

```ts
import { hasKey } from 'is-kit';

const hasRole = hasKey('role');

declare const value: unknown;
if (hasRole(value)) {
  value.role;
}
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.12...v1.1.13

[v1.1.13]: https://github.com/necoz-oss/is-kit/compare/v1.1.12...v1.1.13

## [v1.1.12] - 2026-01-31

### Fixed

- fix npm publish workflow by @nyaomaru in [#125](https://github.com/necoz-oss/is-kit/pull/125)

### Changed

- remove andAll assertion via predicate helper by @nyaomaru in [#126](https://github.com/necoz-oss/is-kit/pull/126)

### Docs

- 1.1.11 by [bot] by @github-actions in [#123](https://github.com/necoz-oss/is-kit/pull/123)

### Chore

- Update pnpm to v10.28.2 by [bot] by @renovate in [#124](https://github.com/necoz-oss/is-kit/pull/124)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.11...v1.1.12

[v1.1.12]: https://github.com/necoz-oss/is-kit/compare/v1.1.11...v1.1.12

## [v1.1.11] - 2026-01-24

### Changed

- remove redundant casts after object guards by @nyaomaru in [#120](https://github.com/necoz-oss/is-kit/pull/120)
- prettier format by @nyaomaru in [#121](https://github.com/necoz-oss/is-kit/pull/121)

### Docs

- 1.1.10 by [bot] by @github-actions in [#117](https://github.com/necoz-oss/is-kit/pull/117)

### Chore

- Update pnpm to v10.28.1 by [bot] by @renovate in [#118](https://github.com/necoz-oss/is-kit/pull/118)
- Update dependency prettier to v3.8.1 by [bot] by @renovate in [#119](https://github.com/necoz-oss/is-kit/pull/119)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.10...v1.1.11

[v1.1.11]: https://github.com/necoz-oss/is-kit/compare/v1.1.10...v1.1.11

## [v1.1.10] - 2026-01-17

### Fixed

- fix parallel setting by @nyaomaru in [#112](https://github.com/necoz-oss/is-kit/pull/112)
- fix web_search config by @nyaomaru in [#114](https://github.com/necoz-oss/is-kit/pull/114)
- eslint warnings by @nyaomaru in [#115](https://github.com/necoz-oss/is-kit/pull/115)

### Chore

- Update dependency prettier to v3.8.0 by [bot] by @renovate in [#113](https://github.com/necoz-oss/is-kit/pull/113)

### Docs

- 1.1.9 by [bot] by @github-actions in [#111](https://github.com/necoz-oss/is-kit/pull/111)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.9...v1.1.10

[v1.1.10]: https://github.com/necoz-oss/is-kit/compare/v1.1.9...v1.1.10

## [v1.1.9] - 2026-01-11

### Fixed

- fix eslint by @nyaomaru in [#107](https://github.com/necoz-oss/is-kit/pull/107)
- fix eslint tsx by @nyaomaru in [#108](https://github.com/necoz-oss/is-kit/pull/108)

### Docs

- 1.1.8 by [bot] by @github-actions in [#105](https://github.com/necoz-oss/is-kit/pull/105)

### Chore

- Update pnpm to v10.28.0 by [bot] by @renovate in [#106](https://github.com/necoz-oss/is-kit/pull/106)
- add lefthook by @nyaomaru in [#109](https://github.com/necoz-oss/is-kit/pull/109)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.8...v1.1.9

[v1.1.9]: https://github.com/necoz-oss/is-kit/compare/v1.1.8...v1.1.9

## [v1.1.8] - 2026-01-03

### Added

- add numeric primitive guards by @nyaomaru in [#102](https://github.com/necoz-oss/is-kit/pull/102)

### Docs

- 1.1.7 by [bot] by @github-actions in [#100](https://github.com/necoz-oss/is-kit/pull/100)

### Chore

- Update pnpm to v10.27.0 by [bot] by @renovate in [#101](https://github.com/necoz-oss/is-kit/pull/101)
- Update jdx/mise-action action to v3 by [bot] by @renovate in [#103](https://github.com/necoz-oss/is-kit/pull/103)

### What’s new 🚀

- Added numeric guards `isNaN`, `isInfiniteNumber`, and `isZero` for handling NaN, ±Infinity, and zero edge cases.
- Updated tests and documentation to cover the new helpers and examples.

```ts
import { isNaN, isInfiniteNumber, isZero } from 'is-kit';

isNaN(NaN); // true
isNaN(0); // false

isInfiniteNumber(Infinity); // true
isInfiniteNumber(1); // false

isZero(0); // true
isZero(-0); // true
isZero(1); // false
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.7...v1.1.8

[v1.1.8]: https://github.com/necoz-oss/is-kit/compare/v1.1.7...v1.1.8

## [v1.1.7] - 2025-12-27

### Added

- add isInteger, isSafeInteger, isPositive, isNegative by @nyaomaru in [#98](https://github.com/necoz-oss/is-kit/pull/98)

### Docs

- 1.1.6 by [bot] by @github-actions in [#96](https://github.com/necoz-oss/is-kit/pull/96)

### Chore

- Update pnpm to v10.26.2 by [bot] by @renovate in [#97](https://github.com/necoz-oss/is-kit/pull/97)

### What’s New 🚀

- Add numeric guards in primitive: `isInteger`, `isSafeInteger`, `isPositive`, `isNegative`.
- Semantics:
  - `isInteger` uses Number.isInteger narrowing to `number` type.
  - `isSafeInteger` uses Number.isSafeInteger narrowing to `number` type..
  - `isPositive` accepts finite numbers strictly greater than 0 (excludes NaN/±Infinity; -0 is not positive).
  - `isNegative` accepts finite numbers strictly less than 0 (excludes NaN/±Infinity; -0 is not negative).

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.6...v1.1.7

[v1.1.7]: https://github.com/necoz-oss/is-kit/compare/v1.1.6...v1.1.7

## [v1.1.6] - 2025-12-20

### Changed

- use toBooleanPredicates in oneOf to align with or by @nyaomaru in [#91](https://github.com/necoz-oss/is-kit/pull/91)

### Docs

- 1.1.5 by [bot] by @github-actions in [#82](https://github.com/necoz-oss/is-kit/pull/82)

### Test

- rename test files by @nyaomaru in [#86](https://github.com/necoz-oss/is-kit/pull/86)

### Chore

- Update dependency next to v14.2.35 by [bot] by @renovate in [#84](https://github.com/necoz-oss/is-kit/pull/84)
- Update dependency autoprefixer to v10.4.23 by [bot] by @renovate in [#83](https://github.com/necoz-oss/is-kit/pull/83)
- Update dependency tailwindcss to v3.4.19 by [bot] by @renovate in [#85](https://github.com/necoz-oss/is-kit/pull/85)
- Update eslint monorepo to v9.39.2 by [bot] by @renovate in [#87](https://github.com/necoz-oss/is-kit/pull/87)
- Update dependency lucide-react to ^0.562.0 by [bot] by @renovate in [#88](https://github.com/necoz-oss/is-kit/pull/88)
- Update dependency prettier to v3.7.4 by [bot] by @renovate in [#89](https://github.com/necoz-oss/is-kit/pull/89)
- Update pnpm to v10.26.1 by [bot] by @renovate in [#90](https://github.com/necoz-oss/is-kit/pull/90)
- Update actions/cache action to v5 by [bot] by @renovate in [#92](https://github.com/necoz-oss/is-kit/pull/92)
- Update actions/checkout action to v6 by [bot] by @renovate in [#93](https://github.com/necoz-oss/is-kit/pull/93)
- Update actions/setup-node action to v6 by [bot] by @renovate in [#94](https://github.com/necoz-oss/is-kit/pull/94)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.5...v1.1.6

[v1.1.6]: https://github.com/necoz-oss/is-kit/compare/v1.1.5...v1.1.6

## [v1.1.5] - 2025-12-13

### Fixed

- support tuple-array and varargs in oneOfValues by @nyaomaru in [#80](https://github.com/necoz-oss/is-kit/pull/80)

### Docs

- 1.1.4 by [bot] by @github-actions in [#77](https://github.com/necoz-oss/is-kit/pull/77)

### Chore

- Update dependency ts-jest to v29.4.6 by [bot] by @renovate in [#78](https://github.com/necoz-oss/is-kit/pull/78)
- Update dependency lucide-react to ^0.561.0 by [bot] by @renovate in [#79](https://github.com/necoz-oss/is-kit/pull/79)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.4...v1.1.5

[v1.1.5]: https://github.com/necoz-oss/is-kit/compare/v1.1.4...v1.1.5

## [v1.1.4] - 2025-12-07

### Changed

- file name by @nyaomaru in [#73](https://github.com/necoz-oss/is-kit/pull/73)
- simplify equalsBy generics and constraints by @nyaomaru in [#74](https://github.com/necoz-oss/is-kit/pull/74)
- remove unsafe assertion by @nyaomaru in [#75](https://github.com/necoz-oss/is-kit/pull/75)

### Docs

- 1.1.3 by [bot] by @github-actions in [#70](https://github.com/necoz-oss/is-kit/pull/70)

### Chore

- Update dependency typedoc to v0.28.15 by [bot] by @renovate in [#71](https://github.com/necoz-oss/is-kit/pull/71)
- Update dependency lucide-react to ^0.555.0 by [bot] by @renovate in [#72](https://github.com/necoz-oss/is-kit/pull/72)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.3...v1.1.4

[v1.1.4]: https://github.com/necoz-oss/is-kit/compare/v1.1.3...v1.1.4

## [v1.1.3] - 2025-11-29

### Added

- add isPrimitive guard preset by @nyaomaru in [#66](https://github.com/necoz-oss/is-kit/pull/66)

### Fixed

- remove release name by @nyaomaru in [#67](https://github.com/necoz-oss/is-kit/pull/67)

### Changed

- precompute schema keys and allowed set by @nyaomaru in [#68](https://github.com/necoz-oss/is-kit/pull/68)

### Chore

- v1.1.2 by [bot] by @github-actions in [#63](https://github.com/necoz-oss/is-kit/pull/63)
- Update dependency /react to v18.3.27 by @renovate[bot] by @types in [#64](https://github.com/necoz-oss/is-kit/pull/64)
- Update dependency lucide-react to ^0.554.0 - autoclosed by [bot] by @renovate in [#65](https://github.com/necoz-oss/is-kit/pull/65)
- Release: 1.1.3 by [bot] by @github-actions in [#69](https://github.com/necoz-oss/is-kit/pull/69)

### What's New 🚀

Add `isPrimitive` to check whether primitive type or not!

```ts
import { isPrimitive } from 'is-kit';

// Check any JavaScript primitive in one go
isPrimitive('x'); // true
isPrimitive(123); // true
isPrimitive(NaN); // true (use isNumber for finite only)
isPrimitive({}); // false`;
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.2...v1.1.3

[v1.1.3]: https://github.com/necoz-oss/is-kit/compare/v1.1.2...v1.1.3

## [v1.1.2] - 2025-11-22

### Added

- isWeakMap and isWeakSet by @nyaomaru in [#61](https://github.com/necoz-oss/is-kit/pull/61)

### Fixed

- changelog workflow permission error by @nyaomaru in [#58](https://github.com/necoz-oss/is-kit/pull/58)

### Chore

- Release: 1.1.1 by [bot] by @github-actions in [#57](https://github.com/necoz-oss/is-kit/pull/57)
- Update dependency autoprefixer to v10.4.22 by [bot] by @renovate in [#59](https://github.com/necoz-oss/is-kit/pull/59)
- Update dependency tsup to v8.5.1 by [bot] by @renovate in [#60](https://github.com/necoz-oss/is-kit/pull/60)
- Release: 1.1.2 by [bot] by @github-actions in [#62](https://github.com/necoz-oss/is-kit/pull/62)

### What's New 🚀

Add `isWeakMap` and `isWeakSet`!

```ts
isWeakMap(new WeakMap()); // true
isWeakSet(new WeakSet()); // true
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.1...v1.1.2

[v1.1.2]: https://github.com/necoz-oss/is-kit/compare/v1.1.1...v1.1.2

## [v1.1.1] - 2025-11-15

### Changed

- use define and add comment by @nyaomaru in [#55](https://github.com/necoz-oss/is-kit/pull/55)

### Chore

- Update dependency /react-label to v2.1.8 by @renovate[bot] by @radix-ui in [#53](https://github.com/necoz-oss/is-kit/pull/53)
- Update dependency lucide-react to ^0.553.0 by [bot] by @renovate in [#54](https://github.com/necoz-oss/is-kit/pull/54)
- Update pnpm to v10.22.0 by [bot] by @renovate in [#48](https://github.com/necoz-oss/is-kit/pull/48)
- Update eslint monorepo to v9.39.1 by [bot] by @renovate in [#47](https://github.com/necoz-oss/is-kit/pull/47)
- update README badge by @nyaomaru in [#56](https://github.com/necoz-oss/is-kit/pull/56)

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.1.0...v1.1.1

[v1.1.1]: https://github.com/necoz-oss/is-kit/compare/v1.1.0...v1.1.1

## [v1.1.0] - 2025-11-04

### Added

- add narrowKeyTo for key literal narrowing by @nyaomaru in [#49](https://github.com/necoz-oss/is-kit/pull/49)
- narrow key description by @nyaomaru in [#50](https://github.com/necoz-oss/is-kit/pull/50)

### Fixed

- update changelog workflow by @nyaomaru in [#45](https://github.com/necoz-oss/is-kit/pull/45)
- release workflow by @nyaomaru in [#52](https://github.com/necoz-oss/is-kit/pull/52)

### Chore

- Release: 1.0.5 by [bot] by @github-actions in [#44](https://github.com/necoz-oss/is-kit/pull/44)
- changelog v1.0.5 by @nyaomaru in [#46](https://github.com/necoz-oss/is-kit/pull/46)
- Release: 1.1.0 by [bot] by @github-actions in [#51](https://github.com/necoz-oss/is-kit/pull/51)

### What's new 🚀

- Add `narrowKeyTo` for key literal narrowing ✨ in [#49](https://github.com/necoz-oss/is-kit/pull/49)
  - `equalsBy` preserves the base type and doesn’t narrow selected fields to literals, leading to confusion and
    boilerplate type predicates.
  - `narrowKeyTo` provides a small, composable helper aligned with is-kit’s ergonomics for property-based
    literal narrowing.

### Example

```ts
type User = { id: string; age: number; role: 'admin' | 'guest' | 'trial' };

const isUser = struct({
  id: isString,
  age: isNumber,
  role: oneOfValues('admin', 'guest', 'trial'),
});

// Build role-specific guards that also narrow the 'role' field to literals
const byRole = narrowKeyTo(isUser, 'role');
const isAdmin = byRole('admin'); // Readonly<User> & { role: 'admin' }
const isGuest = byRole('guest'); // Readonly<User> & { role: 'guest' }
const isTrial = byRole('trial'); // Readonly<User> & { role: 'trial' }

// Compose as usual
const isGuestOrTrial = or(isGuest, isTrial);

declare const input: unknown;
if (isGuestOrTrial(input)) {
  // input.role is narrowed to 'guest' | 'trial'
}
```

**Full Changelog**: https://github.com/necoz-oss/is-kit/compare/v1.0.5...v1.1.0

[v1.1.0]: https://github.com/necoz-oss/is-kit/compare/v1.0.5...v1.1.0

## [v1.0.5] - 2025-11-02

### Fixed

- remove anthropic api key setting (#42)

### Changed

- args type definition (#43)

### Chore

- Merge pull request #43 from nyaomaru/refactor/args-type (#43)
- Merge pull request #41 from nyaomaru/renovate/lucide-monorepo (#41)
- Update dependency lucide-react to ^0.552.0 (#41)
- Merge pull request #40 from nyaomaru/renovate/jest-monorepo (#40)
- Merge pull request #42 from nyaomaru/chore/update-changelog-workflow (#42)
- update CHANGELOG workflow (#42)
- Update dependency jest to v30.2.0 (#40)
- Merge pull request #39 from nyaomaru/chore/update-CHANGELOG (#39)
- update CHANGELOG (#39)

[Unreleased]: https://github.com/necoz-oss/is-kit/compare/v1.18.2...HEAD
[v1.0.5]: https://github.com/necoz-oss/is-kit/compare/v1.0.4...v1.0.5

## [1.0.4] - 2025-10-25

### Changed

- JSR version bump (#31)
- combinator: moved key check to front of guard declaration (#36)

### Docs

- Removed unnecessary useEffect (#32)
- Removed unused next-themes (#37)

### Chore

- Updated logo image (#35)
- Updated dependency typescript to v5.9.3 (#34)
- Updated dependency typedoc to v0.28.14 (#33)

[Unreleased]: https://github.com/necoz-oss/is-kit/compare/v1.0.4...HEAD
[1.0.4]: https://github.com/necoz-oss/is-kit/releases/tag/v1.0.4

---

## [1.0.3] - 2025-10-18

### Fixed

- Fixed npm registry error (#28)

### Changed

- Reused `isObject` and `isFunction` (#29)

[Unreleased]: https://github.com/necoz-oss/is-kit/compare/v1.0.3...HEAD
[1.0.3]: https://github.com/necoz-oss/is-kit/releases/tag/v1.0.3

---

## [1.0.2] - 2025-10-13

### Changed

- Support cross-realm plain objects by @nyaomaru in (#26)

### Docs

- Page layout issue (#16)
- API description (#17)
- Components directory (#25)
- Removed Japanese translation page (#20)
- Updated is-kit sample (#19)

### Chore

- Fixed release workflow for pnpm version (#14)
- Updated CHANGELOG (#15)
- Updated README (#21)
- Used mise in CI (#22)
- Updated dependency ts-jest to v29.4.5 (#24)
- Updated dependency @types/react to v18.3.26 (#23)

[Unreleased]: https://github.com/necoz-oss/is-kit/compare/v1.0.2...HEAD
[1.0.2]: https://github.com/necoz-oss/is-kit/releases/tag/v1.0.2

---

## [1.0.1] - 2025-10-07

### Docs

- Sidebar layout and API reference pages
  - Improved tab switching UX for better navigation (#10)

### Fixed

- Fixed version bump workflow configuration (#12)

### Chore

- Updated project logo image (#7)
- Adjusted logo width to 700px in README.md (#9)
- Updated JSR configuration and metadata (#6)
- Added initial CHANGELOG.md (#8)
- Added release workflow for automated tagging and publishing (#11)
- Automated release: v1.0.1 by @github-actions[bot] (#13)

[Unreleased]: https://github.com/necoz-oss/is-kit/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/necoz-oss/is-kit/releases/tag/v1.0.1

---

## [1.0.0] - 2025-10-05

### Added

- Initial stable release with core APIs:
  - `define`, `predicateToRefine`
  - `and`, `or`, `not`
  - `struct`, `array`, `tuple`, `oneOf`
  - `nullable`, `optional`, `equals`, `safeParse`, `safeParseWith`
- ESM/CJS/types bundled; `sideEffects:false`
- Jest runtime tests and `tsd` type tests (CI required)

### Docs

- Docs site (Next.js + shadcn/ui), quick start & API Reference

[Unreleased]: https://github.com/necoz-oss/is-kit/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/necoz-oss/is-kit/releases/tag/v1.0.0
