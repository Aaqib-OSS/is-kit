# Mutable getters and validation-time mutation

Research evidence for [is-kit #535](https://github.com/necoz-oss/is-kit/issues/535).
Investigation only: characterizes current single-pass observation behavior and
proposes a public contract for ordinary data. It does not change production
runtime.

The conclusions live in [report.md](./report.md).

## Run the reproductions

From the repository root, with Node 22.23.4 via mise:

```bash
mise exec -- pnpm build
mise exec -- node research/mutable-getters/run.mjs
```

The runner imports the local `dist/` build. Hostile `arrayOf` length traps are
exercised only through a bounded loop mirror so the process cannot hang.
