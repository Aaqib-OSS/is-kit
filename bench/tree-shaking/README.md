# Tree-shaking measurements

Exploratory size measurements for unused guard-initializer DCE (#569).
Deterministic CI checks live in `pnpm test:treeshake` (`tests/tree-shaking.mjs`).

History and review discussion: PR #584 / issue #569.

## Setup

```sh
pnpm --dir tests/tree-shaking install --frozen-lockfile
pnpm build
```

Pinned bundlers: esbuild `0.25.0`, Rolldown `1.0.0-beta.27` (see
`tests/tree-shaking/`).

## Measure

```sh
pnpm bench:treeshake -- \
  --package 1.17.2 \
  --package 1.18.0 \
  --package main-before \
  --package current
```

Optional: `--json` for machine-readable output; `--write` / `--write-to <path>`
to save locally (gitignored). Do not commit generated snapshots — re-run the
harness when you need numbers.

`N/A` is used only when a workload’s required export is verified absent
(e.g. `constraint` on v1.17.2). Bundler failures abort the run.

### Effective options (not identical across bundlers)

| Bundler  | Configured options                                                                       |
| -------- | ---------------------------------------------------------------------------------------- |
| esbuild  | `format: esm`, `target: es2020`, `platform: browser`, `treeShaking: true`, minify varied |
| Rolldown | input `treeshake: true`; output `format: es`, minify varied — no target/platform set     |

Fixtures in `fixtures/` are the measurement entry sources. `schema-benchmarks`
is an adapted Schema Benchmarks-style workload, not a bit-for-bit clone of the
external entry point.

## Why the annotations look like this

- Call-site `@__PURE__` marks known-safe **initializer calls** so unused guards
  can drop. A pure-call annotation does **not** authorize discarding observable
  side effects from **argument evaluation**.
- Public factories (`define`, `and`, `struct`, …) stay unmarked: the full
  invocation contract may not be pure, especially when construction can throw
  (`struct`, `typedStruct`, `guardIn`, `discriminatedUnion`, …).
- Intrinsic captures use pure IIFEs so unused exports drop while **retained**
  guards keep the reference resolved at module init:

  ```ts
  export const isNaN = /* @__PURE__ */ (() => define<number>(Number.isNaN))();
  ```

  Wrapping as `define((v) => Number.isNaN(v))` is not equivalent — post-import
  replacement of the intrinsic would change behavior.

## Assumptions and limits

Unused initializer removal assumes **standard built-in** property reads at
module init. That is not unconditional equivalence under modified globals,
custom accessors, or realm-tampered prototypes at init time. When a guard is
kept, module-init capture still freezes the intrinsic used afterward.

## Measured improvement (summary)

Against packed pre-change main `f899ece` / published `1.18.0`, single-import
`isString` (esbuild minify) dropped from ~2381 B to ~103 B (~−96%). Broader
workloads improved similarly; used helpers (e.g. for `struct`) remain. Re-run
`pnpm bench:treeshake` for current unmin/min/gzip figures and tarball digests.

Packed public surface vs `f899ece` was verified identical (87 CJS/ESM exports,
byte-identical `.d.ts`, empty runtime dependencies) during PR #584 review.

For the published v1.18.0 → v1.18.1 comparison on esbuild and Rollup + Terser,
including community-reported figures, see
[`bench/bundle-size/TREE-SHAKING-VERSIONS.md`](../bundle-size/TREE-SHAKING-VERSIONS.md).
