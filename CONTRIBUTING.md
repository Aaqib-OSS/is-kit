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
pnpm -C docs test:examples # selected docs examples
```

Before opening a pull request, run the full local CI set:

```sh
mise run ci
```

For docs changes, also run `pnpm -C docs lint` and `pnpm -C docs build`.

## Workflow

1. Fork this repository.
2. Clone your fork.
3. Create a focused branch.
4. Implement the change with matching tests or documentation.
5. Run the relevant checks.
6. Open a pull request with the rationale and validation results.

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

See `AGENTS.md` for repository-specific conventions and `DEVELOPER.md` for the project map and release workflow.
