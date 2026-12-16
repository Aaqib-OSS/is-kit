# Validation guarantees for mutable getters

Investigation for [is-kit #535](https://github.com/necoz-oss/is-kit/issues/535).
**Investigation only.** No production runtime or public API signature changes.

## Verdict

**Document a single-pass observation contract for ordinary data. Do not change
core combinator runtime behavior.**

Guards are boolean predicates over the values they read during one call. They
do not clone, freeze, or rewrite the input. Successful validation means those
observed reads passed their nested predicates. It does **not** mean the object
was an atomic snapshot, that every property was simultaneously valid, or that
later reads will agree. Effectful accessors, Proxies, and mid-pass mutation sit
outside the ordinary-data trust model.

Pinned against `origin/main` at `d6555136eaf7520269c97ea4199b8d98806b9395`
(Node 22.23.4). Runnable matrix: `research/mutable-getters/run.mjs` after
`pnpm build`.

## Relation to #527 and #531

| Issue                                                  | Topic                                                           | Overlap with #535                                                                   | Not in scope here                                   |
| ------------------------------------------------------ | --------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------- |
| [#527](https://github.com/necoz-oss/is-kit/issues/527) | Unsound false-branch narrowing for numeric guards / refinements | Shared principle: TypeScript narrowing must not over-claim what runtime established | Predicate/Check soundness redesign                  |
| [#531](https://github.com/necoz-oss/is-kit/issues/531) | `recordOf` narrowing vs inherited property access               | Shared principle: documented runtime reads must match the narrowed claim            | Property-access / inheritance typing for records    |
| **#535**                                               | Mutable getters and validation-time mutation                    | Ordinary-data observation limits for identity-preserving guards                     | No type-system fix; no runtime hardening in this PR |

Shared design principle: a successful narrow is only as strong as the runtime
observation that justified it. #535 is about effectful storage during and after
those observations. It does not resolve #527 or #531.

## Proposed public contract

### Terminology

Prefer **single-pass observation** over “snapshot.” A snapshot suggests an
atomic, simultaneously consistent view of all properties. is-kit does not
provide that. It reads slots as it goes and may never re-read earlier slots.

### Guarantees (contractual)

1. **Boolean predicates.** `Guard` / `Predicate` APIs return `boolean`. They do
   not return the input value. Input identity is preserved only in the sense
   that the library does not clone or transform the argument while deciding
   that boolean.
2. **No hidden transform.** Combinators do not copy property values into a new
   object, freeze the input, or rewrite descriptors as part of validation.
3. **Observation, not durability.** A `true` result means the reads performed
   during that call passed. It does not guarantee later reads, simultaneous
   validity of all fields, or immunity to post-call mutation.
4. **Throwing accessors.** Exceptions from getters, Proxy traps, or nested
   predicates propagate to the caller rather than being coerced to `false`.
5. **Presence helpers differ.** `hasKey` / `hasKeys` test ownership without
   reading values, so own accessors can count as present without invoking
   getters.

### Non-guarantees (contractual)

1. Atomic or simultaneous validity of all properties at a single instant.
2. Stability of accessor / Proxy results across reads.
3. Rejection of every input that becomes invalid because of mid-pass mutation.
4. Termination when `length` or element access keeps expanding the collection
   under the current `arrayOf` loop shape (see characterization).
5. Any specific public field-visit order for effectful objects.

### Distinguish parsers and Standard Schema

| API                                 | Success result                     | Input handling                                        |
| ----------------------------------- | ---------------------------------- | ----------------------------------------------------- |
| `struct` / `arrayOf` / … predicates | `boolean`                          | No clone/transform of the argument                    |
| `safeParse` / `safeParseWith`       | `{ valid: true, value }` / failure | `value` is the original argument reference when valid |
| `toStandardSchema`                  | Standard Schema result             | Documented to return the original value on success    |

Do not describe predicates as “returning the same reference.” That wording
belongs to result-carrying adapters, not to boolean guards.

### Consumer guidance

| Input kind                                                      | Guidance                                                                                                                                                                             |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ordinary JSON-like data (plain objects/arrays, data properties) | Use combinators as usual. Treat success as confidence in the observed shape for that call.                                                                                           |
| Mutable plain data after success                                | Re-validate at the next trust boundary if the value can change. Types do not freeze values.                                                                                          |
| Known getters that are stable/pure                              | Acceptable when you trust the accessor; still not an atomic multi-field snapshot.                                                                                                    |
| Effectful getters, self-mutating objects, hostile Proxies       | Outside the ordinary-data contract. Prefer normalizing to plain data first, or validate in a trusted layer that owns the value. Do not rely on mid-pass acceptance/rejection quirks. |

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

The validation read saw a string; a later read did not. Confirmed for
`struct`, `typedStruct`, `recordOf`, `arrayOf`, and `tupleOf`.

### #535-2 Mutation during validation

```ts
const payload = {
  id: 'valid',
  get name() {
    Reflect.deleteProperty(this, 'id');
    return 'Alice';
  }
};
struct({ id: isString, name: isString })(payload); // true today
Object.hasOwn(payload, 'id'); // false
```

This is **current behavior**, not a promise that such inputs must keep
succeeding. See characterization below.

## Characterization of current implementation

These findings explain today’s code. They are **not** public API guarantees and
must not be treated as SemVer promises that mutation-induced invalid states
remain accepted.

### Read models (today)

| API                      | Current read model                                                                                                                            | Notes                                      |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `struct` / `typedStruct` | Build required/optional entry lists from the schema, then check required entries, then optional entries; exact mode enumerates keys afterward | `typedStruct` shares `createStruct`        |
| `recordOf`               | `Object.getOwnPropertyNames` once, then `values[key]` per name                                                                                | Name list is fixed; value reads are live   |
| `arrayOf`                | `for (i = 0; i < values.length; i++)` with **live** `length`                                                                                  | See termination note                       |
| `tupleOf`                | Compare `length` to arity once, then index reads `0..n-1`                                                                                     | Later length changes do not add loop steps |

### Evaluation order (verified, not contractual)

Implementation check against `createStruct` and object enumeration:

1. Schema keys are collected with own-key iteration over the schema object.
   Integer-like keys follow ordinary JavaScript enumeration order (ascending
   integer indexes before other string keys), not source textual order alone.
2. At validation time, **all required fields are checked before optional
   fields**, even if an `optionalKey` appears earlier in the schema object
   literal.
3. Therefore public docs should not promise “schema insertion order” for mixed
   required/optional shapes or for integer-like keys.

`arrayOf` / `tupleOf` walk indexes ascending. `recordOf` follows
`Object.getOwnPropertyNames` order for the name list taken at the start of the
call.

### Mutation / accessor matrix (current observations)

| Scenario                                                           | Current observation                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------ |
| Unstable getter / Proxy `get`                                      | May return `true` on the validation read, then diverge |
| Getter deletes an earlier field after it was checked               | May still return `true`                                |
| Getter deletes a field before that field is checked                | May return `false`                                     |
| Nested child getter mutates parent                                 | Same order-dependent pattern                           |
| Throwing getter                                                    | Exception propagates                                   |
| `arrayOf` shrinks `length` during iteration                        | Later indexes may be skipped                           |
| `arrayOf` grows `length` during iteration                          | New indexes may be visited                             |
| `arrayOf` / Proxy keeps expanding on each element or `length` read | **May fail to terminate** unless growth is bounded     |
| Post-call assignment                                               | Prior `true` does not constrain later values           |

### `arrayOf` live `length` and termination

`everyBrandedArrayValue` re-reads `values.length` each iteration. That is useful
for ordinary arrays and holes, but a Proxy or getter that appends on every
element read or every `length` read can prevent the loop from finishing.

Bounded probes in `run.mjs` / Jest:

- Element-get append capped at N: real `arrayOf` finishes; without the cap the
  same loop shape would not.
- Unbounded `length` trap: a harness that mirrors the loop aborts after a read
  budget; this demonstrates the availability risk without hanging CI.

**Contract implication:** ordinary finite arrays are fine. Continuously
expanding collections are hostile/effectful inputs, not something the public
contract promises to reject or to accept.

### Existing related regressions

Already in tree before this investigation: exact `struct` getter key changes;
side-effecting nested guards; Proxy short-circuiting; `hasKey` non-reading
presence; `discriminatedUnion` rejecting accessor fallbacks; `oneOfValues`
construction-time literal capture (unrelated “snapshot” wording).

## Mitigation evaluation

| Strategy                            | Pros                                    | Cons                                                                    | Fit                    |
| ----------------------------------- | --------------------------------------- | ----------------------------------------------------------------------- | ---------------------- |
| Document single-pass observation    | Clears trust boundary                   | No hostile-input hardening                                              | **Do now**             |
| Descriptor-based accessor rejection | Catches many getters                    | Breaks stable computed fields; Proxies can lie; #535 non-goal           | Reject as default      |
| Mandatory revalidation pass         | Catches some mid-pass edits             | Still loses to unstable getters; changes side-effect timing; not atomic | Reject as default      |
| Optional strict policy              | Additive escape hatch                   | New surface; incomplete vs Proxies; needs real demand                   | Deferred               |
| Clone / freeze on success           | Durable post-call shape                 | Transforms input; forbidden by constraints                              | Reject                 |
| Bound `arrayOf` iterations          | Availability under hostile length traps | Behavior/policy change; not requested now                               | Deferred research only |

Fundamental limit: without transforming the value, no finite schedule of reads
can make an unstable getter safe for the caller’s next access.

## Recommendations

1. Publish the **single-pass observation** contract above for ordinary data.
2. Keep production runtime unchanged.
3. Keep research/Jest cases as **characterization**, clearly labeled.
4. Avoid committing required/optional split or integer-key enumeration detail to
   the public contract.
5. Do not open a core runtime fix from #535. Optional strict / iteration-budget
   ideas stay deferred.
6. Leave #527 and #531 as separate type-system tracks.

## Focused follow-ups

| Proposal                                                           | Status                          |
| ------------------------------------------------------------------ | ------------------------------- |
| Concise docs for single-pass observation + consumer guidance       | In this PR                      |
| Clarify `arrayOf` live `length` vs `tupleOf` one-time length check | In this PR (brief)              |
| Optional strict accessor / revalidation policy                     | Deferred; not opened            |
| Default runtime hardening / clone / freeze                         | Not justified                   |
| `arrayOf` iteration budget against hostile Proxies                 | Deferred; characterization only |

## How to reproduce

```bash
mise exec -- pnpm build
mise exec -- node research/mutable-getters/run.mjs
mise exec -- pnpm test -- tests/core/combinators/mutable-getters.test.ts
```
