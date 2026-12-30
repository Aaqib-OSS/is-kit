# Tree-shaking comparison across bundlers

Published-package measurements for the unused-guard tree-shaking changes in
is-kit v1.18.1 ([#569](https://github.com/necoz-oss/is-kit/issues/569),
[#584](https://github.com/necoz-oss/is-kit/pull/584),
[#605](https://github.com/necoz-oss/is-kit/issues/605)).

These figures are fixture- and toolchain-specific. They are not universal
bundle-size or performance claims. Historical 1.17.0 bundle-impact tables remain
in [MEASURE-BUNDLE-SIZE-README.md](./MEASURE-BUNDLE-SIZE-README.md). The
esbuild / Rolldown exploratory harness from #569 remains in
[`bench/tree-shaking/`](../tree-shaking/README.md).

Thanks to Gal Be ([@g4lb](https://github.com/g4lb)) for the additional
community measurements discussed below.

## Setup

```sh
pnpm --dir bench/bundle-size install --frozen-lockfile
```

`bench/bundle-size/` is an independent pnpm workspace so esbuild's install
script can run while the repository root keeps `allowBuilds.esbuild: false`.
Do not pass `--ignore-workspace`; that skips the nested `allowBuilds` policy
and fails with `ERR_PNPM_IGNORED_BUILDS` under pnpm 11.

Pinned toolchain used for the verified tables:

| Tool                          | Version |
| ----------------------------- | ------- |
| Node.js                       | 22.23.4 |
| esbuild                       | 0.25.0  |
| Rollup                        | 4.34.0  |
| `@rollup/plugin-node-resolve` | 16.0.0  |
| `@rollup/plugin-terser`       | 0.4.4   |
| Terser                        | 5.51.4  |

## Reproduce

Default comparison uses the published `is-kit@1.18.0` and `is-kit@1.18.1`
artifacts:

```sh
node bench/bundle-size/measure-versions.mjs --package 1.18.0 --package 1.18.1 --repeat 2
```

If a local package-age gate blocks `npm pack` for a recently published version,
download the registry tarball, verify the digest, and pass `--tarball`:

```sh
npm pack is-kit@1.18.0
# If npm pack is blocked, fetch the published tarball from the registry instead.
node bench/bundle-size/measure-versions.mjs \
  --tarball ./is-kit-1.18.0.tgz \
  --tarball ./is-kit-1.18.1.tgz \
  --repeat 2
```

Run `node bench/bundle-size/measure-versions.mjs --help` for the current flags.
Supported options are `--package <x.y.z>`, `--tarball <path>`, `--repeat <n>`,
`--json`, `--write`, `--write-to <path>`, and `--dump-dir <path>`. Unknown
options, missing values, invalid versions or repeat counts, unexpected
positional arguments, and `--write` combined with `--write-to` are rejected.

`--package` and `--tarball` may be repeated and mixed. Inputs are measured in
the order they appear on the command line. Every selected input is measured.
The printed comparison uses the first and last measured packages, so
intermediate versions stay visible in the per-package tables. Duplicate
versions, duplicate tarball paths, and colliding tarball basenames are
rejected because they would produce ambiguous package identifiers.

If a `--tarball` is supplied, the harness treats it as a user-provided local
artifact even when the filename matches a published release. A recorded
SHA-256 digest identifies the bytes that were measured. The report IDs include
the first 12 digest characters for both registry-packed and local artifacts,
so two different local tarballs with the same package version remain distinct.
The digest does not independently authenticate a local tarball as a published
registry artifact. Comparison rows show both artifact IDs as well as installed
versions.

Generated `results.json` and dumped bundles are gitignored. Re-run the harness
when you need numbers; do not commit snapshots. The JSON report records the
effective reproduction command, selected inputs, installed package name and
version, tarball digests, repeat count, and the bundler versions actually
loaded.

`--repeat 2` rebuilds every fixture twice and fails if minified or gzip sizes
differ.

The harness entry point is `measure-versions.mjs`. CLI parsing lives in
`versions/cli.mjs`, package acquisition and temporary consumers in
`versions/packages.mjs`, bundler configuration in `versions/bundlers.mjs`,
measurement and comparison in `versions/measure.mjs`, and report output in
`versions/report.mjs`.

## Pre-release check

Before a minor or major release, compare the local release candidate against
the previous published version. Run this after the release build and from the
repository root:

```sh
pnpm build
npm pack --pack-destination bench/bundle-size
pnpm bench:bundle-versions -- --package 1.18.1 --tarball "bench/bundle-size/is-kit-1.18.2.tgz" --repeat 2
```

Replace `1.18.1` with the previous published version and use the tarball name
printed by `npm pack` for the candidate. The `--tarball` path can contain
spaces. The comparison output and JSON report show each artifact's package
version and content-derived ID, so a locally packed candidate is distinguishable
even when its `package.json` version matches another artifact.

For ordinary pull requests, run only targeted fixtures or no version matrix.
The full comparison matrix is a recommended pre-release check for minor and
major releases, not a required CI gate. No fixed byte threshold is applied.

Review raw and compressed results together. Unminified sizes help locate
retained code but can include temporary-path comments and vary between runs;
minified bytes and gzip-min bytes are the primary comparison measurements. A
meaningful regression is a repeatable increase on the same fixture and
bundler, especially when both minified and gzip sizes grow. Inspect the dumped
bundles and the specific fixture before attributing a change to the library.
Small changes to wrappers or compression can move raw bytes without materially
changing transferred gzip size.

The reported **103 B** result is the minified output for the minimal
`isString` import fixture with the documented esbuild 0.25.0 configuration
(`bundle`, ESM, `target: es2020`, browser platform, tree shaking and minification
enabled). It is not the size of the whole library or a typical application
bundle. The composition-heavy `struct` fixture measured 2,134 B minified and
900 B gzip-min with the same v1.18.1 setup because its imported schema helpers
remain in use. Bundler choice and options, output format, minification, and
support for `/* @__PURE__ */` annotations all affect what can be removed and
the resulting size. The existing Rollup + Terser measurements illustrate that
the same minimal fixture can produce a different result under another
configuration; see the verified tables above. Do not compare numbers from
different fixtures or configurations as if they were interchangeable.

## Methodology

- Measure **published tarballs**, not repository `src/` or an unrelated local
  rebuild.
- Install each tarball into its own temporary consumer directory so the two
  versions cannot share a lockfile or hoisted dependency tree.
- Use the same consumer fixtures for both versions. Each fixture writes to
  `globalThis.__sink` so the imported API is observably used.
- Record minified byte size (`Buffer.byteLength`) and gzip size at level 9.
- Keep the existing bundle-size bundler settings. Do not retune them to chase a
  previously reported byte count.

### Effective bundler options

| Bundler         | Configured options                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| esbuild         | `bundle: true`, `format: esm`, `target: es2020`, `platform: browser`, `treeShaking: true`, `minify: true`         |
| Rollup + Terser | `@rollup/plugin-node-resolve`, `@rollup/plugin-terser` with `ecma: 2020` and `module: true`, output `format: esm` |

Terser's `ecma: 2020` option controls the syntax Terser may emit. It is not the
same transpilation guarantee as esbuild's `target: es2020`.

Unminified sizes are diagnostic only. esbuild unminified output includes module
path comments whose length depends on the temporary install directory, so those
byte counts can vary across machines. Official comparisons use minified and
gzip-min sizes.

### Fixtures

Fixtures live in [`fixtures/versions/`](./fixtures/versions/). They are separate
from the historical 1.17.0 files in [`fixtures/`](./fixtures/) so the original
`measure-bundle-size.mjs` tables stay unchanged.

| Fixture               | Imports                                                    |
| --------------------- | ---------------------------------------------------------- |
| `is-string`           | `isString`                                                 |
| `is-number-primitive` | `isNumberPrimitive`                                        |
| `and`                 | `and`, `isString`, `predicateToRefine`                     |
| `array-of`            | `arrayOf`, `isString`                                      |
| `struct`              | `struct`, `isString`, `isNumber`                           |
| `safe-parse`          | `safeParse`, `isString`                                    |
| `check-composition`   | `and`, `constraint`, `isNumberPrimitive`, `safeParse`      |
| `nested-schema`       | nested `struct` / `arrayOf` / `oneOfValues` product schema |

`nested-schema` is an adapted Schema Benchmarks-style workload, not a
bit-for-bit clone of an external entry point.

### Published artifacts

| Version | Tarball SHA-256                                                    | `sideEffects` | Entry            |
| ------- | ------------------------------------------------------------------ | ------------- | ---------------- |
| 1.18.0  | `04c5ee06173d60e4ea0944fec0e97bc76ecd1f4df57e88cb6465d2d31b364704` | `false`       | `dist/index.mjs` |
| 1.18.1  | `cf099a193d24a7fade170a0f6b4a5faf393f2d28f213f58e82a799662897c332` | `false`       | `dist/index.mjs` |

Both packages export `"."` with `import: ./dist/index.mjs` and
`require: ./dist/index.js`. Neither declares runtime dependencies.

## Verified results

Measured on Node.js 22.23.4 with the pinned toolchain above. Two independent
harness invocations, each with `--repeat 2`, produced the same minified and
gzip sizes.

### esbuild

| Fixture               | 1.18.0 min | 1.18.1 min |    Δ min | Δ min % | 1.18.0 gzip | 1.18.1 gzip | Δ gzip | Δ gzip % |
| --------------------- | ---------: | ---------: | -------: | ------: | ----------: | ----------: | -----: | -------: |
| `is-string`           |    2,381 B |      103 B | −2,278 B |  −95.7% |     1,034 B |       108 B | −926 B |   −89.6% |
| `is-number-primitive` |    2,381 B |      103 B | −2,278 B |  −95.7% |     1,034 B |       108 B | −926 B |   −89.6% |
| `and`                 |    2,410 B |      189 B | −2,221 B |  −92.2% |     1,044 B |       152 B | −892 B |   −85.4% |
| `array-of`            |    2,520 B |      239 B | −2,281 B |  −90.5% |     1,093 B |       191 B | −902 B |   −82.5% |
| `struct`              |    3,854 B |    2,134 B | −1,720 B |  −44.6% |     1,554 B |       900 B | −654 B |   −42.1% |
| `safe-parse`          |    2,442 B |      163 B | −2,279 B |  −93.3% |     1,060 B |       142 B | −918 B |   −86.6% |
| `check-composition`   |    2,481 B |      242 B | −2,239 B |  −90.2% |     1,073 B |       182 B | −891 B |   −83.0% |
| `nested-schema`       |    4,719 B |    3,149 B | −1,570 B |  −33.3% |     1,914 B |     1,351 B | −563 B |   −29.4% |

The esbuild `is-string` minified result matches the v1.18.1 release figures
(2,381 B → 103 B). Gzip also matches (1,034 B → 108 B).

### Rollup + Terser

| Fixture               | 1.18.0 min | 1.18.1 min |  Δ min | Δ min % | 1.18.0 gzip | 1.18.1 gzip | Δ gzip | Δ gzip % |
| --------------------- | ---------: | ---------: | -----: | ------: | ----------: | ----------: | -----: | -------: |
| `is-string`           |      601 B |      105 B | −496 B |  −82.5% |       338 B |       107 B | −231 B |   −68.3% |
| `is-number-primitive` |      601 B |      105 B | −496 B |  −82.5% |       339 B |       108 B | −231 B |   −68.1% |
| `and`                 |      670 B |      164 B | −506 B |  −75.5% |       382 B |       146 B | −236 B |   −61.8% |
| `array-of`            |      719 B |      213 B | −506 B |  −70.4% |       409 B |       178 B | −231 B |   −56.5% |
| `struct`              |    2,291 B |    1,868 B | −423 B |  −18.5% |       902 B |       742 B | −160 B |   −17.7% |
| `safe-parse`          |      649 B |      153 B | −496 B |  −76.4% |       372 B |       142 B | −230 B |   −61.8% |
| `check-composition`   |      715 B |      213 B | −502 B |  −70.2% |       416 B |       183 B | −233 B |   −56.0% |
| `nested-schema`       |    3,307 B |    2,885 B | −422 B |  −12.8% |     1,349 B |     1,197 B | −152 B |   −11.3% |

No fixture in this matrix grew in v1.18.1.

## Reproduction of previously reported figures

| Report                                | Reported          | Independently verified here | Status                                                                |
| ------------------------------------- | ----------------- | --------------------------- | --------------------------------------------------------------------- |
| esbuild / `isString`                  | 2,381 B → 103 B   | 2,381 B → 103 B             | Reproduced with the existing sink fixture and esbuild 0.25.0 settings |
| Rollup + Terser / `isString` (Gal Be) | 576 B → 80 B      | 601 B → 105 B               | Not reproduced with this harness                                      |
| esbuild / `struct` (Gal Be)           | 3,803 B → 1,935 B | 3,854 B → 2,134 B           | Not reproduced with this harness                                      |

The community Rollup `isString` **before** size of 576 B can be matched
diagnostically by changing the fixture and output format: `export default isString`
bundled as IIFE with the same Rollup 4.34.0 + Terser pins yields 576 B on
1.18.0. That is a configuration difference, not the official sink-fixture ESM
measurement. The reported **after** size of 80 B was not reproduced. Nearby
diagnostic values with the export-default fixture were 86 B (ESM) and 82 B
(CJS) on 1.18.1.

The community esbuild `struct` figures were not matched by the official
`struct` fixture (3,854 B → 2,134 B) or by nearby export-default / IIFE /
`safeParse` variants, which stayed in the 3,824–3,915 B and 2,013–2,204 B
ranges. The exact community fixture, esbuild version, and minify settings were
not published with those numbers, so they remain unverified.

These diagnostic checks were not used to change the official harness settings.

## Analysis

Inspected minified and unminified output, not only byte counts.

### Unused initializers

On 1.18.0, a single `isString` import still retained many unused guard
initializers under esbuild: brand helpers, `isDate`, `isMap`, `isError`, and
other top-level `define(...)` calls. Rollup already dropped more of those
bindings, but the minified 1.18.0 `is-string` bundle still kept leftover
initializer statements such as `Function.prototype.toString.call(Object)`,
unused intrinsic-getter calls, and unused primitive `define` results.

On 1.18.1, both bundlers reduced the same `is-string` fixture to `define` plus
the string check. The same pattern held for `isNumberPrimitive`, `and`,
`safeParse`, and the Check composition fixture.

### Purity annotations

v1.18.1's published ESM build contains `/* @__PURE__ */` on unused-safe guard
initializers. esbuild and Rollup + Terser both dropped those unused annotated
calls in the single-guard fixtures. Throw-on-construct `struct` remains in the
bundles that import it.

### Composed guards

`struct` and `nested-schema` stay larger because they still need shared helpers:
plain-object checks, schema-key validation, `isNumber` / `Number.isFinite` for
the official `struct` fixture, and `isDate` / `oneOfValues` for the nested
schema. `oneOfValues` keeps its signed-zero helper (`isZero`) because that
helper is referenced by the combinator, even when the fixture's literal set is
small enough for the linear-scan path.

Those retained helpers are used or referenced by the imported API. They are
not the unused-initializer problem that v1.18.1 addressed.

### Tree-shaking versus minification

The large single-guard reductions appear in **unminified** output as well
(for example esbuild `is-string` falling from several kilobytes to a few
hundred bytes). Minification then shrinks the already-shaken 1.18.1 output
into the ~100 B range. The remaining 1.18.0 Rollup `is-string` size is also
mostly leftover initializer code, not gzip or wrapper boilerplate: the sink
fixture itself is only a few dozen bytes.

### Bundler differences

On 1.18.0, Rollup + Terser already produced much smaller single-guard bundles
than esbuild (601 B vs 2,381 B for `is-string`). After v1.18.1 the two
bundlers converge for those fixtures (105 B vs 103 B). For `struct` and
`nested-schema`, Rollup + Terser remains smaller than esbuild on both
versions, which is consistent with Rollup's stronger baseline DCE plus
Terser's compressor.

## Webpack evaluation

Webpack was evaluated outside this repository and was **not** added to the
maintained matrix.

A temporary production build with webpack 5.113.0, `terser-webpack-plugin`
5.6.1, Terser 5.51.4, `target: ['web', 'es2020']`, and ESM output measured:

| Fixture     | 1.18.0 min | 1.18.1 min |
| ----------- | ---------: | ---------: |
| `is-string` |    2,246 B |      119 B |
| `struct`    |    3,677 B |    2,230 B |

Webpack did respect the v1.18.1 purity annotations for the `is-string`
fixture. Keeping webpack in-tree would add another bundler, plugin, and a
large configuration surface (`mode`, `target`, `usedExports`,
`concatenateModules`, output module format) on top of the existing esbuild
and Rollup + Terser harnesses. That maintenance cost is not justified for
this benchmark-only issue.

## Limitations

- Results apply only to these fixtures, published package versions, and pinned
  bundler settings.
- Gzip sizes depend on zlib level 9 and the exact minified bytes.
- Unminified sizes are not a stable cross-machine metric.
- Community-reported Rollup `isString` 576 B → 80 B and esbuild `struct`
  3,803 B → 1,935 B were not reproduced with the documented harness.
- This PR does not add CI byte-size assertions and does not change runtime
  code to chase remaining composed-bundle size.
- Application bundles will differ with other imports, targets, minifiers, and
  surrounding code.
