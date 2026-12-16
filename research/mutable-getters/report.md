# Validation guarantees for mutable getters

Investigation for [is-kit #535](https://github.com/necoz-oss/is-kit/issues/535).
**Investigation only.** No production runtime or public API signature changes.

## Verdict

**Adopt an explicit per-call snapshot / identity contract. Do not change core
combinator runtime behavior.**

Guards observe the values presented during a single call and return the same
input reference. They do not clone, freeze, or rewrite the value. Effectful
accessors, Proxies, and mid-pass mutation can leave a post-call object that no
longer matches the narrowed type. That limit is fundamental for
identity-preserving predicates. Repeated validation also cannot guarantee
stability for unstable getters.

Pinned against `origin/main` at `d6555136eaf7520269c97ea4199b8d98806b9395`
(Node 22.23.4). Runnable matrix: `research/mutable-getters/run.mjs` after
`pnpm build`.

## Proposed validation contract

### Guarantees

1. **Identity.** Success returns the same reference that was passed in.
2. **Per-call observation.** Each validated slot is checked against the value
   obtained by ordinary property or index access during that call.
3. **Documented evaluation order.** Object fields follow schema insertion order.
   Arrays and tuples walk indexes ascending. Failure short-circuits; later slots
   are not read.
4. **Exception propagation.** A throwing getter, Proxy trap, or nested guard
   exception propagates to the caller. The call does not return `false` for that
   throw.
5. **Presence helpers differ.** `hasKey` / `hasKeys` test ownership without
   reading values, so own accessors are present without invoking getters.

### Non-guarantees

1. **Validation-time mutation.** Getters, Proxy traps, or user nested guards may
   mutate the input while validation is still running.
2. **Dynamic / unstable access.** A later read of the same slot may return a
   different value than the validation read.
3. **Post-call mutation.** Assignments, deletions, and accessor changes after
   success are ordinary JavaScript mutability.
4. **Cross-slot consistency after side effects.** Earlier slots are not
   automatically re-read.
5. **Durable invariants.** A successful type predicate does not freeze shape or
   values over time.

### Timing distinctions

| Class                      | Example                                       | Stance                                                   |
| -------------------------- | --------------------------------------------- | -------------------------------------------------------- |
| Mutation during validation | Getter deletes a previously validated key     | Observable under the current single-pass model; retained |
| Mutation after validation  | Caller assigns `input.id = 42`                | Out of scope for identity-preserving guards              |
| Dynamic property access    | Getter / Proxy returns a new value every read | Outside ordinary data-guard durability                   |

## Issue reproductions

### #535-1 Changing getter values

```ts
let count = 0;
const input = {
  get id() {
    return count++ === 0 ? 'valid' : 42;
  }
};
struct({ id: isString })(input); // true
input.id; // 42
```

Confirmed for `struct`, `typedStruct`, `recordOf`, `arrayOf`, and `tupleOf`.

### #535-2 Mutation during validation

```ts
const payload = {
  id: 'valid',
  get name() {
    Reflect.deleteProperty(this, 'id');
    return 'Alice';
  }
};
struct({ id: isString, name: isString })(payload); // true
Object.hasOwn(payload, 'id'); // false
```

When the schema lists `name` before `id`, the same payload fails. Success
depends on evaluation order as well as the final shape.

## Additional scenarios

| Scenario                                                   | Observed behavior                                                      |
| ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| `arrayOf`: mutate earlier index during later read          | Accepts; earlier index left non-string                                 |
| `arrayOf`: shrink `length` during first read               | Accepts; later indexes skipped because the loop re-reads live `length` |
| `arrayOf`: grow `length` during first read                 | Accepts; newly appended indexes are also validated                     |
| `arrayOf`: delete a later element during first read        | Rejects when the hole reads as `undefined` and fails the element guard |
| `tupleOf`: shrink `length` after the length check          | Rejects when a later index reads as `undefined`                        |
| Nested child getter mutates already-validated parent field | Accepts; parent field changed afterward                                |
| Nested child getter deletes an upcoming parent field       | Rejects when the parent field is missing at its turn                   |
| Throwing getter / index getter                             | Throws; does not coerce to `false`                                     |
| Proxy `get` trap unstable value                            | Same as unstable getter                                                |
| Proxy `get` deletes earlier key                            | Same as mutating getter                                                |
| `recordOf` getter deletes earlier key mid-pass             | Accepts; earlier key gone afterward                                    |
| `struct({ exact: true })` getter replaces keys             | Rejects during exact key enumeration after field checks                |
| Post-validation assignment on objects/arrays               | Prior success unchanged; later value diverges                          |

## API-by-API behavior matrix

| API           | Read model                                                   | Unstable accessor          | Mid-pass mutation                                      | Throw      | Notes                                                        |
| ------------- | ------------------------------------------------------------ | -------------------------- | ------------------------------------------------------ | ---------- | ------------------------------------------------------------ |
| `struct`      | Own key presence, then `obj[key]`; schema order              | Accepts on first good read | Can accept then diverge; order-dependent               | Propagates | Exact mode enumerates after field checks                     |
| `typedStruct` | Same runtime as `struct`                                     | Same                       | Same                                                   | Same       | Type-level wrapper only                                      |
| `recordOf`    | Snapshot of `Object.getOwnPropertyNames`, then `values[key]` | Accepts on first good read | Can delete earlier keys after they were checked        | Propagates | Name list is fixed up front; values are live reads           |
| `arrayOf`     | Indexed reads; **live `length` each iteration**              | Accepts on first good read | Shrink can skip indexes; grow can validate new indexes | Propagates | Live length is a deliberate loop form, not a frozen snapshot |
| `tupleOf`     | Length equals arity once, then indexed reads                 | Accepts on first good read | Shrink after the length check can fail later indexes   | Propagates | Length is checked before element guards                      |

Shared helpers: `hasRequiredKeys` / `hasValidOptionalKeys` in
`src/core/combinators/struct.ts`; `hasOwnEntries` /
`everyBrandedArrayValue` / `hasTupleValues` in
`src/utils/guard-collections.ts`.

## Existing getter-related regressions

Already present before this investigation:

- Exact `struct`: getter changes keys after required fields pass.
- Exact `struct`: user nested guard deletes an earlier field and still succeeds.
- Exact / optional `struct`: ownership checks after earlier mutation.
- Exact `struct`: Proxy short-circuiting skips later getters and `ownKeys` on
  failure; enumeration exceptions propagate.
- Optional `struct`: Proxy `has` traps for inherited-vs-own optional checks.
- Key helpers: presence without invoking getters; inherited accessors rejected
  without reading.
- `oneOfValues`: construction snapshots the allowed literal set.
- `discriminatedUnion`: fallback payloads reject accessor fields.

Added by this investigation branch:

- Runnable matrix in `research/mutable-getters/run.mjs`.
- Jest coverage in `tests/core/combinators/validation-snapshot.test.ts`.
- API-reference and design-principles wording for the snapshot contract.

## Mitigation evaluation

| Strategy                                                  | What it catches               | Misses                                                                     | Compatibility                                               | Performance                    | Fit                                      |
| --------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------ | ---------------------------------------- |
| Document snapshot contract                                | Clarifies trust boundary      | Does not harden hostile inputs                                             | None                                                        | None                           | **Recommended now**                      |
| Property descriptor inspection                            | Detects accessors before read | Stable computed getters; Proxies can lie; data properties can still mutate | Likely break for legitimate accessors                       | Extra descriptor work per slot | Reject for default core                  |
| Unconditional accessor rejection                          | Many getter cases             | Proxies; mid-pass data mutation; conflicts with #535 non-goal              | Breaking for valid accessors                                | Descriptor cost                | Reject for default core                  |
| Full revalidation pass                                    | Some mid-pass mutations       | Unstable getters; post-call mutation; changes side-effect timing           | Behavior break for intentional side-effecting nested guards | Roughly 2× reads on success    | Reject for default core                  |
| Optional strict policy (`rejectAccessors` / `revalidate`) | Opt-in hardening              | Still cannot freeze unstable getters without transform                     | Additive if optional and off by default                     | Paid only when enabled         | **Deferred**; not justified for core yet |
| Clone / freeze on success                                 | Durable post-call shape       | Deep-clone questions; violates identity non-goals                          | Breaking identity semantics                                 | Allocation cost                | Reject                                   |

### Fundamental limits

- Any identity-preserving predicate can only speak about values observed during
  the call.
- An unstable getter can pass every finite revalidation schedule and still fail
  on the caller's next read.
- Post-call mutation is outside type-predicate libraries unless they transform
  the value.
- Proxy traps can emulate accessors and mutate targets; descriptor policies are
  incomplete against Proxies.

## Recommendations

1. Treat the proposed contract above as the supported behavior for the audited
   APIs and their nested compositions.
2. Keep production runtime unchanged.
3. Keep the research matrix and Jest regressions so the limitation stays
   explicit.
4. Keep API-reference / design-principles documentation aligned with the
   contract.
5. Do not open a core runtime fix for #535. Optional strict policies remain a
   possible future additive experiment, not a current requirement.

## Focused follow-up issue proposals

### A. Docs: clarify `arrayOf` live `length` reads _(addressed in this PR)_

The matrix showed `arrayOf` re-reads `values.length` each iteration, while
`tupleOf` checks length once. That distinction is now documented on the
`arrayOf` / `tupleOf` API pages and covered by Jest regressions. No separate
follow-up issue is required.

### B. Optional strict validation policy _(deferred, not opened now)_

**Why:** An opt-in `{ rejectAccessors: true }` or `{ revalidate: true }` could
help hostile-input boundaries without changing default identity semantics.

**Why not now:** Incomplete against Proxies and unstable getters; new public
surface; performance and compatibility analysis would need a dedicated design.
Revisit only with a concrete consumer need.

### C. Core runtime hardening by default _(not justified)_

Rejected under guard-first philosophy and #535 non-goals (no clone/freeze/hidden
transform; no unconditional accessor rejection).

## How to reproduce

```bash
mise exec -- pnpm build
mise exec -- node research/mutable-getters/run.mjs
mise exec -- pnpm test -- tests/core/combinators/validation-snapshot.test.ts
```
