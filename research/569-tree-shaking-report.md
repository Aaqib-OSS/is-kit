# Tree-shaking unused guard initializers (#569)

## Summary

Downstream esbuild and Rolldown consumer bundles retained unused module-level
guard factory calls because those calls were not proven side-effect free.
Targeted `@__PURE__` annotations and pure IIFEs that **preserve module-init
intrinsic capture** cut single-guard minified size from ~2.4 kB to ~0.1 kB
without public API changes.

A first PR candidate used per-call arrows such as
`define((value) => Number.isNaN(value))`. That improved tree-shaking but
**broke capture semantics**: replacing `Number.isNaN` after import changed
guard behavior. The corrected form is:

```ts
export const isNaN = /* @__PURE__ */ (() => define<number>(Number.isNaN))();
```

## Reproduction setup

| Item                | Value                                                                             |
| ------------------- | --------------------------------------------------------------------------------- |
| Published baselines | `is-kit@1.17.2`, `is-kit@1.18.0`                                                  |
| Pre-change main     | `f899ece6e606095361ee4baf63e2d4e22a1b4186` (packed tarball)                       |
| After               | this branch, `pnpm build` + `npm pack`                                            |
| Bundlers            | esbuild `0.25.0`, Rolldown `1.0.0-beta.27` from `tests/tree-shaking/`             |
| Settings            | `format: esm`, `target: es2020`, `platform: browser`, tree-shake on, gzip level 9 |
| Entry points        | `bench/tree-shaking/fixtures/*.mjs` (packed package imports only)                 |

```sh
pnpm --dir tests/tree-shaking install --frozen-lockfile
pnpm build
pnpm test:treeshake
node bench/tree-shaking/measure.mjs \
  --package 1.17.2 \
  --package 1.18.0 \
  --tarball path/to/is-kit-main-f899ece.tgz \
  --package current \
  --json
```

`constraint` did not exist in v1.17.2; the harness reports **N/A** for that
workload on v1.17.2 rather than substituting another API.

## Root causes

1. Unannotated top-level `define` / `and` / brand-guard factory calls look impure.
2. Property-read arguments (`Number.isNaN`) block removal unless wrapped so the
   **call** is pure while the read still happens at module init when retained.
3. Nested unmarked `predicateToRefine(...)` arguments prevent esbuild from
   dropping outer `and(...)` clusters.
4. Bare module-level property captures (`Map.prototype.has`) are treated as
   impure unless wrapped in pure IIFEs.

### Intrinsic capture (corrected)

| Pattern                                          | Capture after `Number.isNaN = …` | Tree-shake when unused |
| ------------------------------------------------ | -------------------------------- | ---------------------- |
| `define(Number.isNaN)` (original)                | preserved                        | no                     |
| `define((v) => Number.isNaN(v))` (bad candidate) | **lost**                         | yes                    |
| `(() => define(Number.isNaN))()` + `@__PURE__`   | preserved                        | yes                    |

Regression proof: the arrow form fails the packed/bundled capture tests; the
pure-IIFE form passes (`pnpm test:treeshake`).

### Why not `@__NO_SIDE_EFFECTS__` on exported factories

A pure-call annotation means the **call** may be dropped when its result is
unused. It does **not** authorize removing side effects that occur while
**evaluating arguments**. Broad `@__NO_SIDE_EFFECTS__` on exported `define` /
`and` would still interact poorly with consumer call sites such as
`define(probe())` when the result is unused: bundlers that treat the whole
annotated call as dead can skip argument evaluation. Prefer call-site
`@__PURE__` on known-safe initializers inside is-kit, and leave consumer call
sites unmarked so argument side effects remain.

## Classification

| Initializer / pattern                                 | Classification                                            | Notes                                         |
| ----------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------- |
| Pure IIFE + `define(Number.is*)` / `Array.isArray`    | Safely removable when unused; capture preserved when kept | Corrected form                                |
| `and` / `or` / nested pure `predicateToRefine(arrow)` | Safely removable when unused                              | Nested `@__PURE__` required for esbuild       |
| Pure IIFE around intrinsic property captures          | Removable when unused under standard built-ins            | Not a claim about arbitrary accessors/globals |
| `struct` / `typedStruct` / `guardIn` / DU factories   | Intentionally retained                                    | Construction can throw                        |
| User `define(probe())` unused                         | Argument evaluation kept                                  | No broad factory annotation                   |

## Selected optimizations

1. Call-site `@__PURE__` on pure guard initializers.
2. Pure IIFEs that capture intrinsics at module init (`isNaN`, `isFiniteNumber`,
   `isInteger`, `isSafeInteger`, `isArray`, brand getters, etc.).
3. Nested `@__PURE__` on `predicateToRefine(...)` args to `and(...)`.
4. Restored `isZero` usage inside `oneOfValues` (local `isZeroLiteral` removed
   after pure annotations made the numeric cluster tree-shake without it).

### Rejected

| Alternative                                       | Why                                        |
| ------------------------------------------------- | ------------------------------------------ |
| Per-call intrinsic arrows                         | Breaks capture semantics                   |
| `@__NO_SIDE_EFFECTS__` on exported `define`/`and` | Too broad for consumer argument evaluation |
| Marking `struct` pure                             | Hides observable construction errors       |
| Barrel splits / disabling property-read analysis  | Out of scope / unsafe                      |

## Before / after bundle sizes

Remeasured after the capture fix. Baseline columns: published `1.17.2`,
published `1.18.0`, and packed pre-change main `f899ece` (sizes match 1.18.0).
After: current branch working tree.

Fixtures: `bench/tree-shaking/fixtures/`. Bundlers: esbuild 0.25.0, Rolldown
1.0.0-beta.27. Values are **minified bytes / gzip-of-minified**.

| Workload          | Bundler  | Before minified | After minified | Before gzip | After gzip | Difference                        |
| ----------------- | -------- | --------------: | -------------: | ----------: | ---------: | --------------------------------- |
| is-string         | esbuild  |            2381 |            103 |        1034 |        108 | −2278 B (−95.7%) min; −926 B gzip |
| is-string         | rolldown |            2356 |            104 |        1016 |        106 | −2252 B (−95.6%) min; −910 B gzip |
| is-number         | esbuild  |            2381 |            195 |        1034 |        158 | −2186 B (−91.8%) min; −876 B gzip |
| is-number         | rolldown |            2356 |            196 |        1016 |        158 | −2160 B (−91.7%) min; −858 B gzip |
| and               | esbuild  |            2410 |            189 |        1044 |        152 | −2221 B (−92.2%) min; −892 B gzip |
| and               | rolldown |            2381 |            182 |        1026 |        149 | −2199 B (−92.4%) min; −877 B gzip |
| array-of          | esbuild  |            2520 |            239 |        1093 |        191 | −2281 B (−90.5%) min; −902 B gzip |
| array-of          | rolldown |            2493 |            238 |        1069 |        183 | −2255 B (−90.5%) min; −886 B gzip |
| struct            | esbuild  |            3854 |           2134 |        1554 |        900 | −1720 B (−44.6%) min; −654 B gzip |
| struct            | rolldown |            3810 |           2110 |        1525 |        878 | −1700 B (−44.6%) min; −647 B gzip |
| safe-parse        | esbuild  |            2442 |            163 |        1060 |        142 | −2279 B (−93.3%) min; −918 B gzip |
| safe-parse        | rolldown |            2417 |            164 |        1041 |        141 | −2253 B (−93.2%) min; −900 B gzip |
| constraint        | esbuild  |            2461 |            222 |        1067 |        168 | −2239 B (−91.0%) min; −899 B gzip |
| constraint        | rolldown |            2459 |            245 |        1056 |        171 | −2214 B (−90.0%) min; −885 B gzip |
| standard-schema   | esbuild  |            2542 |            262 |        1125 |        202 | −2280 B (−89.7%) min; −923 B gzip |
| standard-schema   | rolldown |            2519 |            259 |        1111 |        200 | −2260 B (−89.7%) min; −911 B gzip |
| schema-benchmarks | esbuild  |            4719 |           3149 |        1914 |       1351 | −1570 B (−33.3%) min; −563 B gzip |
| schema-benchmarks | rolldown |            4677 |           3125 |        1881 |       1318 | −1552 B (−33.2%) min; −563 B gzip |
| broader-exports   | esbuild  |            4335 |           3014 |        1753 |       1278 | −1321 B (−30.5%) min; −475 B gzip |
| broader-exports   | rolldown |            4291 |           3012 |        1714 |       1247 | −1279 B (−29.8%) min; −467 B gzip |

`constraint` on **v1.17.2**: N/A (export absent). Pre-change main matched
published 1.18.0 for every applicable workload above.

Unminified sizes are included in `pnpm bench:treeshake -- --json` output
(`unminified` / `gzipUnmin` fields).

No workload regressed versus the pre-change baseline.

## Runtime / safety verification

| Check                                                     | Result                                                  |
| --------------------------------------------------------- | ------------------------------------------------------- |
| `pnpm lint`                                               | passed                                                  |
| `pnpm build`                                              | passed                                                  |
| `pnpm test`                                               | passed                                                  |
| `pnpm test:types`                                         | passed                                                  |
| `pnpm test:package`                                       | passed                                                  |
| `pnpm test:treeshake`                                     | passed (includes intrinsic-capture on packed + bundles) |
| Public ESM export names vs main `f899ece`                 | identical (87 exports)                                  |
| Runtime dependencies                                      | still empty                                             |
| `pnpm test:typescript-compat` / `test:package:vlt` / Deno | report separately if blocked by environment             |

Semantic regressions in `pnpm test:treeshake` cover: unused-marker absence,
executable bundles, NaN/Infinity/+0/−0, `oneOfValues` linear+set paths,
`struct` throw-on-invalid when unused, `define(probe())` argument evaluation,
Map brand / spoofing resistance, and post-init intrinsic replacement.

## CI

- `tests/tree-shaking/` is an **independent** pnpm workspace (`packages: ['.']`)
  with `allowBuilds.esbuild: true` only there.
- Root workspace keeps `esbuild: false`.
- Install with `pnpm --dir tests/tree-shaking install --frozen-lockfile`
  (**without** `--ignore-workspace`). `--ignore-workspace` skipped nested
  `allowBuilds` and failed CI with `ERR_PNPM_IGNORED_BUILDS`.
- Verified clean install under pnpm **11.2.2** with esbuild postinstall running.

## Remaining limitations

- Required helpers for used APIs remain (e.g. `OBJECT_CONSTRUCTOR_SOURCE` with
  `struct`).
- Pure IIFE removal assumes standard built-in property reads; it is not a claim
  about arbitrary getters or realm-tampered prototypes at init time.
- Unminified esbuild may keep annotated bindings; production minify drops them.
- Throw-on-construct public factories stay unmarked.
