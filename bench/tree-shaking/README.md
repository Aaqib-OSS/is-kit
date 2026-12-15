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
pnpm bench:treeshake -- --package 1.17.2 --package 1.18.0 --package current
pnpm bench:treeshake -- --tarball path/to/is-kit-main-f899ece.tgz --json
```

Fixtures in `fixtures/` are the exact entry sources recorded in
`research/569-tree-shaking-report.md`.
