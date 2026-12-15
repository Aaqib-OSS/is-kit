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

| Item                | Value                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| Published baselines | `is-kit@1.17.2`, `is-kit@1.18.0`                                      |
| Pre-change main     | `f899ece6e606095361ee4baf63e2d4e22a1b4186` (packed tarball)           |
| Candidate           | this branch, `pnpm build` + `npm pack`                                |
| Bundlers            | esbuild `0.25.0`, Rolldown `1.0.0-beta.27` from `tests/tree-shaking/` |
| Entry points        | `bench/tree-shaking/fixtures/*.mjs`                                   |
| Full JSON output    | `bench/tree-shaking/results.json`                                     |
| API comparison      | `bench/tree-shaking/api-compatibility.json`                           |

### Effective bundler options (not identical)

**esbuild:** `bundle: true`, `format: 'esm'`, `target: 'es2020'`,
`platform: 'browser'`, `treeShaking: true`, `minify` varied, `write: false`.

**Rolldown:** input `{ treeshake: true }`; output `{ format: 'es', minify
varied }`. No `target` or `platform` is configured — Rolldown defaults apply.
Do not treat the two bundlers as sharing the same target/platform settings.

```sh
pnpm --dir tests/tree-shaking install --frozen-lockfile
pnpm build
pnpm test:treeshake
node bench/tree-shaking/measure.mjs \
  --package 1.17.2 \
  --package 1.18.0 \
  --package main-before \
  --package current \
  --json \
  --write
```

`constraint` did not exist in v1.17.2. The harness verifies the export is
absent and reports **N/A** only then. Unexpected bundler errors abort the run
(they are failures, not N/A).

Tarball SHA-256 values and package identities are recorded in
`bench/tree-shaking/results.json`.

## Root causes

1. Unannotated top-level `define` / `and` / brand-guard factory calls look impure.
2. Bare module-level property reads / captures (`Number.isNaN`,
   `Map.prototype.has`) are treated as impure unless wrapped so the **call** is
   pure while the read still happens at module init when retained.
3. Nested unmarked `predicateToRefine(...)` arguments prevent esbuild from
   dropping outer `and(...)` clusters.

### Intrinsic capture (corrected)

| Pattern                                          | Capture after `Number.isNaN = …` | Tree-shake when unused |
| ------------------------------------------------ | -------------------------------- | ---------------------- |
| `define(Number.isNaN)` (original)                | preserved                        | no                     |
| `define((v) => Number.isNaN(v))` (bad candidate) | **lost**                         | yes                    |
| `(() => define(Number.isNaN))()` + `@__PURE__`   | preserved                        | yes                    |

Regression proof: the arrow form fails the packed/bundled capture tests; the
pure-IIFE form passes (`pnpm test:treeshake`).

### Why not broad `@__NO_SIDE_EFFECTS__` / `@__PURE__` on public factories

A pure-call annotation means the **call** may be dropped when its result is
unused. Compliant bundlers are **not** generally authorized to discard
**observable side effects that occur while evaluating arguments**. Annotating
exported factories such as `define` / `and` would still interact poorly with
consumer sites like `define(probe())` when the result is unused: some bundlers
treat the annotated call as dead and skip argument evaluation.

Broad annotations are also avoided because a public factory’s **entire
invocation contract may not be pure**, especially when construction can throw
(`struct`, `typedStruct`, `guardIn`, `discriminatedUnion`, …). Prefer
call-site `@__PURE__` only on known-safe initializers inside is-kit.

### Standard built-in assumptions

Unused initializer removal via pure IIFEs assumes **standard built-in**
property reads at module initialization (ordinary data properties / accessors
on the realm’s built-ins). That is a deliberate DCE assumption for _unused_
exports. It is **not** a claim of unconditional semantic equivalence under
modified globals, custom accessors, or realm-tampered prototypes at init time.
When a guard **is** retained, module-init capture still freezes the intrinsic
reference used afterward.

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
4. `isZero` inside `oneOfValues` retained (used for zero-variant tracking in the
   set path). A local `isZeroLiteral` rewrite was evaluated and **rejected** —
   not needed once pure annotations made the numeric cluster tree-shake.

### Rejected

| Alternative                                       | Why                                                      |
| ------------------------------------------------- | -------------------------------------------------------- |
| Per-call intrinsic arrows                         | Breaks module-init capture semantics                     |
| `@__NO_SIDE_EFFECTS__` on exported `define`/`and` | Does not safely cover argument evaluation / factories    |
| Marking `struct` (and similar) pure               | Hides observable construction errors                     |
| Local `isZeroLiteral` instead of `isZero`         | No demonstrated extra DCE benefit after pure annotations |
| Barrel splits / disabling property-read analysis  | Out of scope / unsafe                                    |

## Before / after bundle sizes

Remeasured after the capture fix. Complete unminified / minified / gzip figures
and tarball checksums: `bench/tree-shaking/results.json`.

Baseline columns below use packed pre-change main `f899ece` (minified sizes
match published `1.18.0` for every applicable workload). After: packed
candidate. Values are **unmin / min / gzip-of-min**.

### esbuild 0.25.0

| Workload          | Before (unmin/min/gzip) | After (unmin/min/gzip) | Δ min          |
| ----------------- | ----------------------: | ---------------------: | -------------- |
| is-string         |          5760/2381/1034 |            352/103/108 | −2278 (−95.7%) |
| is-number         |          5760/2381/1034 |            676/195/158 | −2186 (−91.8%) |
| and               |          5816/2410/1044 |            569/189/152 | −2221 (−92.2%) |
| array-of          |          6085/2520/1093 |            677/239/191 | −2281 (−90.5%) |
| struct            |          9073/3854/1554 |          5045/2134/900 | −1720 (−44.6%) |
| safe-parse        |          5880/2442/1060 |            472/163/142 | −2279 (−93.3%) |
| constraint        |          5996/2461/1067 |            704/222/168 | −2239 (−91.0%) |
| standard-schema   |          6030/2542/1125 |            622/262/202 | −2280 (−89.7%) |
| schema-benchmarks |         11445/4719/1914 |         7855/3149/1351 | −1570 (−33.3%) |
| broader-exports   |         10611/4335/1753 |         7822/3014/1278 | −1321 (−30.5%) |

### Rolldown 1.0.0-beta.27

| Workload          | Before (unmin/min/gzip) | After (unmin/min/gzip) | Δ min          |
| ----------------- | ----------------------: | ---------------------: | -------------- |
| is-string         |         12455/2356/1016 |            484/104/106 | −2252 (−95.6%) |
| is-number         |         12455/2356/1016 |           1583/196/158 | −2160 (−91.7%) |
| and               |         12507/2381/1026 |           1035/182/149 | −2199 (−92.4%) |
| array-of          |         13248/2493/1069 |           1277/238/183 | −2255 (−90.5%) |
| struct            |         16810/3810/1525 |          7649/2110/878 | −1700 (−44.6%) |
| safe-parse        |         12569/2417/1041 |            598/164/141 | −2253 (−93.2%) |
| constraint        |         12897/2459/1056 |           1097/245/171 | −2214 (−90.0%) |
| standard-schema   |         12942/2519/1111 |            971/259/200 | −2260 (−89.7%) |
| schema-benchmarks |         19591/4677/1881 |        11131/3125/1318 | −1552 (−33.2%) |
| broader-exports   |         18770/4291/1714 |        11514/3012/1247 | −1279 (−29.8%) |

`constraint` on **v1.17.2**: N/A (export verified absent).

The `schema-benchmarks` fixture is an **adapted** Schema Benchmarks-style
product schema workload. It is not a bit-for-bit reproduction of the external
entry point or bundler configuration.

No workload regressed versus the pre-change baseline.

## Public API compatibility vs `f899ece`

Packed artifact comparison (`bench/tree-shaking/api-compatibility.json`):

| Check                        | Result         |
| ---------------------------- | -------------- |
| CJS export names             | identical (87) |
| ESM export names             | identical (87) |
| `dist/index.d.ts`            | byte-identical |
| `package.json` `exports` map | identical      |
| Runtime `dependencies`       | both empty     |
| `sideEffects`                | both `false`   |

No public API, declaration, or runtime-dependency changes versus pre-change main.

## Runtime / safety verification

| Check                                                        | Result                                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `pnpm lint`                                                  | passed                                                                                      |
| `pnpm build`                                                 | passed                                                                                      |
| `pnpm test`                                                  | passed (464)                                                                                |
| `pnpm test:types`                                            | passed                                                                                      |
| `pnpm test:package`                                          | passed                                                                                      |
| `pnpm test:treeshake`                                        | passed                                                                                      |
| `npx jsr publish --dry-run --allow-slow-types --allow-dirty` | passed (local)                                                                              |
| CI Package Compatibility (Node 22 + 24)                      | passed (incl. tree-shaking suite)                                                           |
| CI Test Types (TS 5.4–7.0)                                   | passed                                                                                      |
| `pnpm test:package:vlt`                                      | **env blocker** locally (vlt cannot resolve packed tgz path under this host)                |
| `pnpm test:typescript-compat 5.7`                            | **env blocker** locally (typescript install into temp consumer fails); covered by CI matrix |

Semantic regressions in `pnpm test:treeshake` cover: unused-marker absence,
executable bundles, NaN/Infinity/+0/−0, `oneOfValues` linear+set paths
including single-zero-variant distinction, `struct` throw-on-invalid when
unused, invalid unused `guardIn` / `typedStruct` / `discriminatedUnion`
construction exceptions, `define(probe())` argument evaluation, Map brand /
spoofing resistance, post-init intrinsic replacement (numeric + `Array.isArray`

- brand `Map.prototype.has`), and cross-realm built-ins via `node:vm`.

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
- Pure IIFE removal assumes standard built-in property reads for _unused_
  initializers; it is not unconditional equivalence under modified globals /
  accessors at init.
- Unminified esbuild may keep annotated bindings; production minify drops them.
- Throw-on-construct public factories stay unmarked.
