# Mutable getters and validation-time mutation

Research evidence for [is-kit #535](https://github.com/necoz-oss/is-kit/issues/535).
This directory documents the validation contract for accessors and mutations; it
is not a nightly suite.

The conclusions live in [report.md](./report.md).

## Run the reproductions

From the repository root, with Node 22.23.4 via mise:

```bash
mise exec -- pnpm build
mise exec -- node research/mutable-getters/run.mjs
```

The runner imports the local `dist/` build. It prints each scenario, whether the
guard accepted the input, and what a later property read observed.
