# Tree-shaking measurements

Exploratory size measurements for issue #569. Stable CI assertions live in
`pnpm test:treeshake` (`tests/tree-shaking.mjs`).

## Setup

```sh
pnpm --dir tests/tree-shaking install --frozen-lockfile
pnpm build
```

## Measure

```sh
pnpm bench:treeshake -- \
  --package 1.17.2 \
  --package 1.18.0 \
  --package main-before \
  --package current \
  --json \
  --write
```

Committed output: `bench/tree-shaking/results.json` (unminified, minified, and
gzip sizes; tarball SHA-256; effective bundler options).

`N/A` is used only when a workload’s required export is verified absent
(e.g. `constraint` on v1.17.2). Bundler failures abort the harness.

Fixtures in `fixtures/` are the entry sources recorded in
`research/569-tree-shaking-report.md`. The `schema-benchmarks` fixture is an
adapted workload, not an exact clone of the external Schema Benchmarks entry.
