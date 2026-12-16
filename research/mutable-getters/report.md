# Validation guarantees for mutable getters

## Verdict

**Document the existing snapshot contract. Do not change runtime combinators.**

is-kit validates by reading the values presented during a single guard call. It
does not transform, clone, or freeze the input. Accessors that return different
values on later reads, and mutations that run while a guard is evaluating, can
leave a post-call object that no longer matches the narrowed type. That limit is
inherent to identity-preserving predicates. The supported guarantee is a
per-call observation of ordinary data, not a durable invariant over mutable
storage or effectful accessors.

Pinned against `origin/main` at `d6555136eaf7520269c97ea4199b8d98806b9395`
(Node 22.23.4). Both issue reproductions and the related collection cases were
confirmed with `research/mutable-getters/run.mjs` after `pnpm build`.

## Reproductions

### 1. Unstable getter after a successful read

```ts
import { struct, isString } from 'is-kit';

let count = 0;
const input = {
  get id() {
    return count++ === 0 ? 'valid' : 42;
  }
};

struct({ id: isString })(input); // true
input.id; // 42
```

Observed: the guard returns `true`, then a later `input.id.toUpperCase()` throws
because the second getter call returns a number. The same pattern reproduces for
`typedStruct`, `recordOf`, `arrayOf`, and `tupleOf` when the validated slot is an
accessor.

### 2. Mutation during validation

```ts
import { struct, isString } from 'is-kit';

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

Observed: schema fields are checked in schema order. `id` is validated first,
then the `name` getter deletes `id`. The guard still returns `true`. When the
schema lists `name` before `id`, the same payload fails because `id` is already
gone when that field is checked. Success therefore depends on evaluation order
as well as the final object shape.

### 3. Related collection case

An array index accessor that mutates an earlier index after that index was
validated also lets `arrayOf(isString)` succeed while leaving a non-string at
index `0`. Indexed collection guards share the same single-pass read model.

### 4. Post-validation mutation of plain data

```ts
const input = { id: 'valid' };
struct({ id: isString })(input); // true
input.id = 42;
```

This is ordinary JavaScript mutability. Type narrowing does not freeze values.
It is out of scope for guard libraries that preserve input identity.

## API audit

| API                                   | How values are read                                                                               | Getter / mutation notes                                                                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `struct` / `typedStruct`              | Own property access per schema field, schema order; exact mode enumerates keys after field checks | Reads invoke accessors. Exact mode already has regressions for getters that change keys and for user guards that delete earlier fields. |
| `recordOf`                            | `Object.getOwnPropertyNames`, then `values[key]`                                                  | Same snapshot model. Docs already note that later mutations and getter changes are not prevented.                                       |
| `arrayOf` / `nonEmptyArrayOf`         | Indexed reads `values[i]` in ascending order                                                      | Index accessors and mid-pass mutation of earlier indexes are observable.                                                                |
| `tupleOf`                             | Length check, then indexed reads in guard order                                                   | Same as `arrayOf` for present indexes.                                                                                                  |
| `hasKey` / `hasKeys`                  | Presence only                                                                                     | Own accessors count as present **without** invoking getters. Different contract from value-validating combinators.                      |
| `discriminatedUnion` fallback factory | Rejects accessor fields on fallback payloads                                                      | Intentional stricter contract for decoded fallback objects.                                                                             |

Shared implementation detail: collection helpers in `src/utils/guard-collections.ts`
iterate once and read each slot once. `struct` uses the same single-pass field
checks in `hasRequiredKeys` / `hasValidOptionalKeys`.

## Existing regression coverage

Already present before this investigation:

- `struct` exact mode: getter that replaces keys after required fields pass
  (`enumerates the object after a getter changes its keys`).
- `struct` exact mode: user guard that deletes an earlier field and still
  succeeds (`preserves validation order when a guard removes an earlier field`).
- `struct` optional ownership after earlier mutation.
- `struct` / Proxy short-circuiting: later getters and key enumeration are
  skipped on failure.
- Key helpers: presence checks do not invoke getters.
- `oneOfValues`: construction snapshots the allowed literal set (construction-
  time immutability, not input freezing).
- `discriminatedUnion`: fallback payloads may not use accessors.

Missing before this work: direct coverage of the two #535 issue reproductions
and the shared snapshot wording on `struct`, `typedStruct`, `arrayOf`, and
`tupleOf` API pages. This branch adds those regressions and docs.

## Contract

### Guarantees

1. **Identity.** A successful guard returns the same reference that was passed
   in. Combinators do not clone, copy property values into a new object, or
   freeze the input.
2. **Per-call observation.** For each validated slot, the guard applies the
   nested predicate to the value obtained by ordinary property / index access
   during that call.
3. **Evaluation order.** Fields and indexes are checked in a documented order
   and short-circuit on failure. Later slots are not read after an earlier
   failure.
4. **Presence helpers differ.** `hasKey` / `hasKeys` test ownership without
   reading values, so they do not execute getters.

### Non-guarantees

1. **Validation-time mutation.** A getter, Proxy trap, or user-supplied nested
   guard may mutate the input while validation is still running. The final
   object may omit previously validated fields or hold different values.
2. **Unstable accessors.** A getter may return a passing value on the
   validation read and a failing value on a later read. Success does not imply
   that subsequent access is safe.
3. **Post-call mutation.** After a guard returns `true`, any later assignment,
   deletion, or accessor change can invalidate the narrowed shape. Types do not
   prevent that.
4. **Cross-slot consistency after side effects.** The library does not re-read
   earlier slots to confirm they still match.

### Distinctions required by #535

| Timing                      | Example                                   | Library stance                                       |
| --------------------------- | ----------------------------------------- | ---------------------------------------------------- |
| During validation           | Getter deletes a previously validated key | Observable; current single-pass behavior is retained |
| After successful validation | Caller assigns `input.id = 42`            | Out of scope; ordinary mutability                    |
| Dynamic property values     | Getter returns a new value every read     | Outside ordinary data-guard guarantees               |

## Mitigation evaluation

| Strategy                               | Soundness gain                     | Cost / compatibility                                                                                                                              | Fit                          |
| -------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Document snapshot contract             | Clarifies trust boundary           | None                                                                                                                                              | **Recommended**              |
| Re-read all slots after the first pass | Catches some mid-pass mutations    | Extra reads; still loses to unstable getters and races; changes side-effect timing for exact enumeration and throwing getters                     | Reject for core              |
| Reject own accessors via descriptors   | Blocks many getter cases           | Breaks stable computed properties; conflicts with #535 non-goal of unconditional accessor rejection; `hasKey` already treats accessors as present | Reject for core              |
| Clone or freeze on success             | Durable post-call shape            | Transforms input; allocation and deep-clone questions; violates identity and non-goals                                                            | Reject for core              |
| Opt-in snapshot helper outside core    | Callers who need a copy can opt in | New surface area; clone semantics are product-specific                                                                                            | Defer; not justified in core |

Performance note: object and array combinators are hot paths. A mandatory second
pass or descriptor inspection on every property would regress the exact-mode and
collection benches without closing the unstable-getter case.

Compatibility note: existing exact-mode tests intentionally keep single-pass
acceptance when a nested guard deletes an earlier field. Changing that would be
a behavior break for side-effecting user guards.

## Recommendations

1. Treat the snapshot / identity contract above as the supported behavior for
   `struct`, `typedStruct`, `recordOf`, `arrayOf`, `tupleOf`, and nested
   compositions of those APIs.
2. Keep runtime implementations unchanged.
3. Mirror the contract in API-reference pages and design-principles guidance.
4. Keep focused runtime regressions for the #535 reproductions so the limitation
   stays explicit.
5. Do **not** open a core implementation follow-up. Runtime changes are not
   justified under the guard-first, no-hidden-transform philosophy. Revisit only
   if a concrete product need appears for an **opt-in** helper outside the
   identity-preserving core.

## Follow-ups

None required for implementation. This investigation closes #535 once the
report, docs, and regressions land.
