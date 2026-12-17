# #527 False-branch narrowing investigation

Independent reproduction, API audit, and migration review for unsound
false-branch narrowing when a runtime predicate accepts a strict subset of its
declared TypeScript type.

- Issue: https://github.com/necoz-oss/is-kit/issues/527
- Report: [report.md](./report.md)
- Related additive path (landed in v1.18.0): `constraint` / `Check` / Check-aware
  `and` / `safeParse` / `safeParseWith`

## Quick reproduction

From the repository root, after `mise exec -- pnpm build` if you prefer packed
declarations, or against source via the type-test project:

```sh
mise exec -- pnpm test:types -- false-branch-soundness
mise exec -- pnpm test -- false-branch-soundness
```

The type tests record both the current legacy Guard behavior and the sound Check
path. The runtime tests show rejected numbers still reaching the false branch.
