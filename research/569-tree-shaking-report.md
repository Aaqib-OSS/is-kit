# Tree-shaking unused guard initializers (#569)

## Summary

Downstream esbuild and Rolldown consumer bundles retained unused module-level
guard factory calls (`define`, `and`, `or`, `defineIntrinsicBrandGuard`, …)
because those calls were not proven side-effect free. Targeted `@__PURE__`
annotations, intrinsic arrow-wrapping, and pure IIFEs for property captures cut
single-guard minified size from ~2.4 kB to ~0.1 kB without API or semantic
changes.

## Reproduction setup

| Item | Value |
| --- | --- |
| Baseline commits / packages | published `is-kit@1.17.2`, published `is-kit@1.18.0`, local `main` @ `f899ece` |
| After | this branch, packed with `npm pack` after `pnpm build` |
| Bundlers | esbuild `0.25.0`, Rolldown `1.0.0-beta.27` |
| Settings | `format: esm`, `target: es2020`, `platform: browser`, minify on/off, gzip level 9 |
| Entry style | packed package import (never `src/`) |

Reproduce measurements (local scratch harness used for this report):

```sh
pnpm build
npm pack --pack-destination .tmp/tree-shake
# compare packed tarballs with pinned esbuild/rolldown as in the PR investigation
pnpm --dir tests/tree-shaking install --ignore-workspace --frozen-lockfile
pnpm test:treeshake
```

## Root causes

1. **Unannotated factory calls.** Top-level `define(...)` / `and(...)` /
   `defineIntrinsicBrandGuard(...)` look impure to bundlers, so unused exports
   from the single `dist/index.mjs` barrel stay as live initializers.
2. **Property-read arguments.** `define(Number.isNaN)` keeps the call because
   `Number.isNaN` is a property read. Arrow-wrapping (`define((v) => Number.isNaN(v))`)
   lets `@__PURE__` remove the binding when unused.
3. **Nested unmarked calls.** `and(isNumber, predicateToRefine(...))` needs a
   nested `@__PURE__` on `predicateToRefine(...)`. Otherwise esbuild treats the
   inner call as a possible argument side effect and keeps the whole cluster.
4. **Module-level intrinsic property captures.** `Map.prototype.has` and friends
   are not calls, so unused captures survive unless wrapped in
   `/* @__PURE__ */ (() => …)()`.

`v1.17.2`, `v1.18.0`, and pre-change `main` measured identically for these
workloads: the reported initializers were still present on main.

## Classification

| Initializer / pattern | Classification | Notes |
| --- | --- | --- |
| `define(arrow)` / `defineIntrinsicBrandGuard(...)` / `defineOptionalInstanceGuard(...)` for unused exports | Safely removable | Call-site `@__PURE__` |
| `and` / `or` / `predicateToRefine` compositions for unused exports | Safely removable | Outer + nested `@__PURE__` where args are calls |
| `Object.freeze({})` sentinel, `getIntrinsicGetter(...)`, `Function.prototype.toString.call(Object)` | Safely removable when unused | Annotated pure calls / pure IIFEs |
| `Date.prototype.getTime`, `Map.prototype.*`, `Error.isError`, typed-array descriptor reads | Retained unless pure-IIFE wrapped | Bundlers treat bare property reads as impure |
| `struct` / `typedStruct` / `guardIn` / discriminated-union factories | Intentionally retained | Construction can throw; not marked pure |
| User `define(probe())` when result unused | Must keep argument evaluation | No `@__NO_SIDE_EFFECTS__` on exported `define` |
| Intrinsics used by an imported guard | Required | Brand checks, plain-object cross-realm helper, etc. |

## Selected optimizations

1. Call-site `/* @__PURE__ */` on pure guard initializers (prefer `@` form; esbuild-documented).
2. Nested `@__PURE__` on `predicateToRefine(...)` arguments to `and(...)`.
3. Arrow-wrap `Number.is*` / `Array.isArray` when passed into `define` / `predicateToRefine`.
4. Pure IIFEs around module-init intrinsic property captures.
5. Local `isZeroLiteral` inside `oneOfValues` so unused `isZero` does not pin the numeric cluster (behavioral equivalent for literal `=== 0` zeros).

### Rejected alternatives

| Alternative | Why rejected |
| --- | --- |
| `#__NO_SIDE_EFFECTS__` on exported `define` / `and` / `or` | Broader than needed; would drop consumer argument side effects when the result is unused |
| Marking `struct` pure | Would hide observable `TypeError` on invalid schema construction |
| Splitting the barrel into many entry files | Architectural change; out of scope |
| Disabling property-read side-effect analysis globally | Forbidden by the issue; weakens safety |
| Copying decoders’ annotation sweep blindly | Reference only; is-kit keeps throw-on-construct factories unmarked |

## Before / after bundle sizes

Baseline = pre-change `main` @ `f899ece` (matches published 1.17.2 / 1.18.0 for these fixtures).
After = this branch. Workloads use `globalThis.__sink` fixtures against packed tarballs.

| Workload | Bundler | Before minified | After minified | Before gzip | After gzip | Difference |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| is-string | esbuild | 2381 | 103 | 1034 | 108 | −2278 B (−95.7%) min; −926 B gzip |
| is-string | rolldown | 2356 | 104 | 1016 | 106 | −2252 B (−95.6%) min; −910 B gzip |
| is-number | esbuild | 2381 | 201 | 1034 | 160 | −2180 B (−91.6%) min; −874 B gzip |
| is-number | rolldown | 2356 | 194 | 1016 | 157 | −2162 B (−91.8%) min; −859 B gzip |
| and | esbuild | 2410 | 189 | 1044 | 152 | −2221 B (−92.2%) min; −892 B gzip |
| and | rolldown | 2381 | 182 | 1026 | 149 | −2199 B (−92.4%) min; −877 B gzip |
| array-of | esbuild | 2520 | 239 | 1093 | 191 | −2281 B (−90.5%) min; −902 B gzip |
| array-of | rolldown | 2493 | 238 | 1069 | 183 | −2255 B (−90.5%) min; −886 B gzip |
| struct | esbuild | 3854 | 2140 | 1554 | 902 | −1714 B (−44.5%) min; −652 B gzip |
| struct | rolldown | 3810 | 2108 | 1525 | 875 | −1702 B (−44.7%) min; −650 B gzip |
| safe-parse | esbuild | 2442 | 163 | 1060 | 142 | −2279 B (−93.3%) min; −918 B gzip |
| safe-parse | rolldown | 2417 | 164 | 1041 | 141 | −2253 B (−93.2%) min; −900 B gzip |
| constraint | esbuild | 2461 | 222 | 1067 | 168 | −2239 B (−91.0%) min; −899 B gzip |
| constraint | rolldown | 2459 | 245 | 1056 | 171 | −2214 B (−90.0%) min; −885 B gzip |
| standard-schema | esbuild | 2542 | 262 | 1125 | 202 | −2280 B (−89.7%) min; −923 B gzip |
| standard-schema | rolldown | 2519 | 259 | 1111 | 200 | −2260 B (−89.7%) min; −911 B gzip |
| schema-benchmarks | esbuild | 4719 | 3103 | 1914 | 1325 | −1616 B (−34.2%) min; −589 B gzip |
| schema-benchmarks | rolldown | 4677 | 3079 | 1881 | 1290 | −1598 B (−34.2%) min; −591 B gzip |
| broader-exports | esbuild | 4335 | 3018 | 1753 | 1273 | −1317 B (−30.4%) min; −480 B gzip |
| broader-exports | rolldown | 4291 | 3000 | 1714 | 1236 | −1291 B (−30.1%) min; −478 B gzip |

No workload regressed in minified or gzip size.

## Runtime / safety verification

| Check | Result |
| --- | --- |
| `pnpm lint` | passed |
| `pnpm build` | passed |
| `pnpm test` | passed (464) |
| `pnpm test:types` | passed |
| `pnpm test:package` | passed (ESM + CJS + TS) |
| `pnpm test:treeshake` | passed (esbuild + Rolldown) |
| `pnpm bench:core` | ran; no meaningful regression claimed (single-host medians) |
| `pnpm test:typescript-compat` | could not complete locally (npm install of pinned TypeScript into temp consumer failed in this environment) |
| `pnpm test:package:vlt` | could not complete locally (vlt install failed in this environment) |
| Deno / JSR dry-run | not run cleanly here (`jsr publish --dry-run` requires a clean tree / `--allow-dirty`) |

Semantic checks in `pnpm test:treeshake`:

- unused markers absent from minified `isString` bundles
- used guards execute correctly
- invalid `struct({ [Symbol]: … })` still throws when the return value is unused
- `define(probe())` still evaluates `probe` when unused
- `isMap` still rejects `Symbol.toStringTag` spoofing after bundling
- packed `dist/index.mjs` retains `@__PURE__`; `struct` is not marked pure
- zero runtime dependencies preserved (`package.json` dependencies empty)

## Remaining limitations

- Broader import sets still include required shared helpers (`OBJECT_CONSTRUCTOR_SOURCE` for `struct` / plain objects, brand machinery for used Map/Set guards).
- Unminified esbuild output may keep `@__PURE__`-annotated bindings; removal is reliable under minify (production).
- Property reads that are still required by a used guard remain by design.
- Public factories that can throw on construction stay unmarked.

## CI

- Tooling: `tests/tree-shaking/` with pinned esbuild `0.25.0` and Rolldown `1.0.0-beta.27`.
- Script: `pnpm test:treeshake` → `tests/tree-shaking.mjs` (packs the package; no network benchmarks).
- Workflow: `.github/workflows/package-compatibility.yaml` installs tooling with `--frozen-lockfile` and runs the suite after `pnpm test:package`.
