# Mutable getters and validation-time mutation

Research evidence for [is-kit #535](https://github.com/necoz-oss/is-kit/issues/535).
Investigation only: records current behavior and proposes a validation contract.
It is not a nightly suite and does not change production runtime.

The conclusions live in [report.md](./report.md).

## Run the reproductions

From the repository root, with Node 22.23.4 via mise:

```bash
mise exec -- pnpm build
mise exec -- node research/mutable-getters/run.mjs
```

The runner imports the local `dist/` build and prints an API scenario matrix:
issue reproductions, length mutation, nested mutation, throwing getters, Proxy
traps, and post-validation mutation.
