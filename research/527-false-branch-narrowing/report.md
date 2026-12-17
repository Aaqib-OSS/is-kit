# False-branch unsoundness in numeric guards and refinements

Status: investigation complete for #527. Additive Check path already shipped in
v1.18.0. Built-in declaration corrections remain a separate, semver-reviewed
follow-up (Phase 1-D strategy B).

## Verdict

The reported reproduction is real on current `main` and matches v1.17.1
behavior. Several public predicates declare a TypeScript success type whose
runtime acceptance set is a strict subset. TypeScript still treats failure as
excluding that success type, so negative branches can drop values that remain
valid members of the input union.

The sound representation for value constraints is already available:

```ts
const positive = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
// Check<unknown, number> — neither branch narrows the input
const result = safeParse(positive, input);
```

Converting legacy built-ins such as `isPositive` / `isNumber` from Guards to
Checks would fix their false branches but remove control-flow narrowing and
break Guard-only composition. That change needs its own compatibility and
semver review. This investigation does not authorize that bulk conversion.

## Independent reproduction

Compiled against current source under `strict` and
`exactOptionalPropertyTypes` (repository TypeScript). The following program
type-checks:

```ts
import { isPositive } from 'is-kit';

function describe(x: number | string) {
  if (!isPositive(x)) {
    return x.toUpperCase(); // typed as string
  }
}
describe(-1); // runtime: TypeError
```

Witnesses:

| Call                                                              | Runtime                                      | False-branch type for `number \| string` |
| ----------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------- |
| `!isPositive(x)` with `x = -1`                                    | rejects number, then throws on `toUpperCase` | `string`                                 |
| `!isNumber(x)` with `x = Infinity`                                | rejects number, then throws                  | `string`                                 |
| `!predicateToRefine<number>(n => n > 0)(x)` with `x: number = -1` | rejects, branch still runs                   | `never`                                  |
| `!and(isNumberPrimitive, constraint(n => n > 0))(x)`              | rejects, no throw if callers keep the union  | `number \| string`                       |

Repository regressions: `tests-d/core/false-branch-soundness.test-d.ts`,
`tests/core/false-branch-soundness.test.ts`.

## Classification

| Role                               | Contract                                                                 | Examples                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Two-sided Guard / Refinement       | Success establishes `T`; failure excludes `T` on the supported domain    | `isString`, `isNumberPrimitive`, `isBoolean`, complete literal partitions  |
| Value constraint (should be Check) | Success keeps prior evidence; failure does not exclude the domain        | positivity, finiteness, nonempty string, date validity when `Date` remains |
| Intentionally exact equality       | `Object.is` / membership may reject values TypeScript cannot distinguish | `equals(0)` vs `-0`, `oneOfValues` with a widened array                    |

Contributor policy (from Phase 1-D, still recommended): return `Predicate<T>`
only when both branches are justified; model partial value checks as
`constraint` / `Check`.

## Affected APIs and composition paths

### Built-in numeric predicates (reported scope)

| Export                                 | Declared type today      | Runtime acceptance            | False-branch risk                          |
| -------------------------------------- | ------------------------ | ----------------------------- | ------------------------------------------ |
| `isNumberPrimitive`                    | `Predicate<number>`      | all number primitives         | sound for type discrimination              |
| `isFiniteNumber`                       | `Refine<number, number>` | finite only                   | unsound within `number`                    |
| `isNumber`                             | `Predicate<number>`      | finite only                   | unsound vs `number`                        |
| `isInteger` / `isSafeInteger`          | `Predicate<number>`      | integer / safe integer        | unsound vs `number`                        |
| `isPositive` / `isNegative` / `isZero` | `Predicate<number>`      | sign / zero subset of finite  | unsound vs `number`                        |
| `isInfiniteNumber`                     | `Predicate<number>`      | ±Infinity only                | unsound vs `number`                        |
| `isNaN`                                | `Predicate<number>`      | `NaN` only                    | unsound vs `number`                        |
| `predicateToRefine`                    | `Refine<A, A>`           | whatever the callback accepts | unsound whenever callback rejects some `A` |

### Related public surfaces (same underlying issue)

| Export                         | Notes                                                         |
| ------------------------------ | ------------------------------------------------------------- |
| `isDate`                       | Rejects invalid `Date`; TypeScript `Date` still includes them |
| `not(unsoundGuard)`            | Propagates incomplete complements into the positive branch    |
| `equalsBy`                     | Projection/equality can reject values of the base guard type  |
| `equals` / `oneOfValues`       | `Object.is` and incomplete literal sets; signed zero          |
| `struct(..., { exact: true })` | Extra own keys rejected; structural types still allow them    |

### Composition

- `and(guard, predicateToRefine(...))` preserves a two-sided predicate and the
  false-branch claim of the refinement.
- `and(guard, constraint(...))` returns `Check` and leaves both branches alone
  (sound for exclusion).
- `or` / `andAll` / `not` / collection combinators still require type predicates;
  they do not absorb Checks. Value constraints must stay outside those
  Guard-only paths or run after shape validation via `safeParse`.
- Filtering / finding with a Check leaves the element type unchanged; native
  `filter(isPositive)` still narrows to `number[]` under the legacy Guard type.

## Migration implications (declaration correction review)

| Option                                                             | Effect                                                                                                                                             | Semver                                         |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Keep legacy Guards; recommend Check                                | Status quo after v1.18.0. False-branch risk remains for built-ins.                                                                                 | None                                           |
| Convert numeric value constraints to Check                         | Fixes exclusion; removes `if (isPositive(x))` narrowing; breaks Guard-only `or` / `not` / `struct` field use                                       | Likely major, or deprecation window then major |
| Branded success types                                              | May soften false-branch exclusion without losing a positive brand; does not fix incomplete complements for all consumers; brands are easy to forge | Needs focused prototype before adoption        |
| Deprecate `isPositive` et al. in favor of documented Check recipes | Soft migration; docs and aliases only                                                                                                              | Minor                                          |

Phase 1-D recommended additive first (done), then individually reviewed
corrections. This report keeps that order: no bulk conversion here.

## Recommended next implementation slices

1. **Docs / agent guidance (this PR):** state false-branch risk next to finite /
   sign helpers; keep Check as the value-constraint path.
2. **Optional follow-up issues (not opened by this report):**
   - Convert or deprecate `isPositive` / `isNegative` / `isZero` after a
     downstream narrowing census.
   - Split “number type guard” vs “finite validation” in every public table that
     still groups them together.
   - Same classification for `isDate` validity and exact-mode struct complements.
3. **Do not** invent a new schema engine or silent type-predicate shorthand for
   boolean constraints (#358 remains out of scope).

## Acceptance mapping

| Criterion                                    | Disposition                                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Reproduce or disprove                        | Reproduced; type + runtime regressions                                                               |
| Document affected APIs                       | This report + JSDoc / agent / primitive docs                                                         |
| Regression tests true/false                  | Check path + legacy witnesses                                                                        |
| Negative branches do not incorrectly exclude | Satisfied for Check compositions; legacy Guards documented as incomplete pending separate correction |
| Review API/migration before implementation   | Reviewed above; no breaking declaration change in this PR                                            |
| Existing checks + docs contract              | Updated docs; suite must stay green                                                                  |

## References

- Issue #527 and comments (reproduction, broader audit, v1.18.0 readiness)
- Closed investigation draft #549 / Phase 1-D proposal
- v1.18.0 Check introduction (#552, #559, #568, #570, #571, #573)
