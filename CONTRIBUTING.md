# Contributing to is-kit

Thanks for considering a contribution to `is-kit`. Code, tests, documentation, bug fixes, and focused improvements are all welcome.

Before proposing a public API change, check the project's [design principles and non-goals](https://is-kit.dev/guides/design-principles).

## First contribution

- Browse [good first issues](https://github.com/necoz-oss/is-kit/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22), or open an issue to discuss a bug or idea.
- For work already tracked in an issue, comment before starting so maintainers can avoid duplicate effort.
- Pick the matching area: runtime behavior lives in `src/` and `tests/`; type behavior lives in `src/` and `tests-d/`; documentation lives in `README.md` or `docs/`.

## Set up

The project uses Node.js 22.23.4 and pnpm 11.2.2. `mise` can install the pinned versions:

```sh
mise install
pnpm install
```

Run the check that matches your change:

```sh
pnpm test                  # runtime behavior
pnpm test:types            # TypeScript narrowing and declarations
```

For selected documentation examples, build the package first, then run the example check. This is required on a fresh checkout because the docs TypeScript config resolves `is-kit` from `dist/`:

```sh
pnpm build
pnpm -C docs test:examples
pnpm -C docs test:standard-schema
```

Before opening a pull request, run the full local CI set:

```sh
mise run ci
```

For docs changes, also run `pnpm -C docs lint` and `pnpm -C docs build`.

## Workflow

Before starting work, comment on the issue and wait for a maintainer to assign it to you. If an issue does not exist, open one first. This helps maintainers avoid duplicate work and agree on the expected behavior.

1. Fork this repository.
2. Clone your fork.
3. Create a focused branch.
4. Implement the change with matching tests or documentation.
5. Run the relevant checks.
6. Open a pull request with the rationale and validation results. A draft pull request is welcome while work is in progress.

```sh
git clone https://github.com/YOUR-USERNAME/is-kit.git
cd is-kit
git checkout -b feat/your-change
```

## Branches and commits

Use descriptive branch names such as:

- `feat/add-new-combinator`
- `fix/refinement-edge-case`
- `docs/update-guide`

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```text
feat(combinators): add oneOfValues fast path
fix(logic): correct not exclusion typing
docs(contributing): clarify local checks
```

## Pull requests

- Keep each pull request focused on one improvement.
- Describe what changed and why.
- Add or update runtime tests, type tests, or docs when applicable.
- Link the related issue when applicable.
- Include screenshots for documentation or UI changes when useful.

## Code style

- Use strict TypeScript and the repository's formatting and lint configuration.
- Prefer descriptive names and small, focused changes.
- Add JSDoc when introducing a public API.
- Preserve runtime behavior and TypeScript narrowing unless the change explicitly updates the contract.

### TypeScript guard and refinement conventions

- Prefer returning `Predicate<T>` for guards that accept `unknown` and narrow to `T`.
- Use `Refine<A, B>` when the input type is already known as `A` and the predicate narrows it to `B`.
- Keep typed-input overloads such as `oneOf<A>(...)` as type predicates; use `Predicate<...>` for the `unknown`-input shape.
- Use `const` generics for comparator helpers when they preserve literal types, such as `equals<const T>(target: T): Predicate<T>`.
- Keep type-predicate forms when returned functions need additional input generics, such as `equalsKey` returning `<A>(input) is A & ...`.

## Contribution licensing

By submitting a contribution, you agree to license it under the [MIT License](LICENSE).

Please only submit contributions that you have the right to license under these terms.

## Contributor recognition

The [release notes](CHANGELOG.md) welcome first-time contributors and recognize returning contributors for implementation, testing, and documentation work.

See [MAINTAINERS.md](MAINTAINERS.md) for who maintains the project and what that involves. See `AGENTS.md` for repository-specific conventions and `DEVELOPER.md` for the project map and release workflow.

Thank you for helping improve is-kit!
