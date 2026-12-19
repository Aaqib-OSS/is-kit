# Bundle size

Measured cost of common `is-kit` import patterns in a production bundle.
This is **bundle impact** (minified + gzip of what a bundler emits), not npm
download size.

## Results

Measured against `is-kit@1.17.0`, built from the published ESM entry
(`dist/index.mjs`) with `sideEffects: false`.

Settings:
- **esbuild 0.25.0:** `target: es2020`, `platform: browser`, minified.
- **Rollup 4.34.0 + Terser 5:** minified via `@rollup/plugin-terser` 0.4.4. 
Terser's `ecma: 2020` option controls the syntax it may emit; it does not provide 
the same transpilation guarantee as esbuild's `target: es2020`.
- Both outputs are gzip-compressed at level 9 for measurement.

"Incremental" is an estimate: fixture size minus an empty fixture that only
writes the result to `globalThis` (23 B min / 43 B gzip). It is not the exact
isolated size of is-kit, since bundler optimization can depend on the fixture.


### esbuild

| Fixture | min | gzip | +min | +gzip |
| --- | ---: | ---: | ---: | ---: |
| `all-exports` | 9,924 B | 3,614 B | 9,901 B | 3,571 B |
| `baseline-empty` | 23 B | 43 B | 0 B | 0 B |
| `baseline-native-or` | 147 B | 130 B | 124 B | 87 B |
| `baseline-native-string` | 69 B | 78 B | 46 B | 35 B |
| `is_string` | 2,343 B | 1,023 B | 2,320 B | 980 B |
| `or` | 2,357 B | 1,026 B | 2,334 B | 983 B |
| `refine-key` | 2,398 B | 1,041 B | 2,375 B | 998 B |
| `struct-safe-parse` | 3,850 B | 1,559 B | 3,827 B | 1,516 B |

### rollup

| Fixture | min | gzip | +min | +gzip |
| --- | ---: | ---: | ---: | ---: |
| `all-exports` | 9,321 B | 3,350 B | 9,298 B | 3,307 B |
| `baseline-empty` | 23 B | 43 B | 0 B | 0 B |
| `baseline-native-or` | 137 B | 122 B | 114 B | 79 B |
| `baseline-native-string` | 55 B | 65 B | 32 B | 22 B |
| `is_string` | 601 B | 338 B | 578 B | 295 B |
| `or` | 749 B | 417 B | 726 B | 374 B |
| `refine-key` | 644 B | 370 B | 621 B | 327 B |
| `struct-safe-parse` | 2,320 B | 920 B | 2,297 B | 877 B |

Real application sizes will vary with your bundler config, target, other
dependencies, and which guards you combine. Treat these as a guide.

## Tree-shaking

Unused exports are removed. A single-guard fixture is far smaller than the
all-exports fixture (about 2.3 kB vs 9.9 kB with esbuild). However, esbuild
keeps some code that nothing references.

Example: `import { isString } from 'is-kit'`, unminified, is-kit 1.17.0
(86 runtime exports).

**Removed by esbuild (45 of 86):** for example `struct`, `safeParse`,
`refineKey`, `arrayOf`, `hasKey`, `assert`, `equals`, `discriminatedUnion`.

**Retained by esbuild although unused (41 of 86 export names):** besides
`isString` and `define`, these include `isDate`, `isMap`, `isRegExp`,
`isWeakMap`, `isPlainObject`, `isTypedArray`, `isError`, `isURL`, `isPositive`
and `isPrimitive`. They are top-level initializers that are calls, so esbuild
cannot prove they are side-effect free:

```js
var isDate = define((value) => { /* ... */ });
var isMap = defineIntrinsicBrandGuard((value) => mapHas.call(value, BUILTIN_BRAND_SENTINEL));
var isPrimitive = or(isString, isNumberPrimitive, isBoolean, /* ... */);
var OBJECT_CONSTRUCTOR_SOURCE = Function.prototype.toString.call(Object);
```

**Rollup** drops most of these bindings (9 of 86 names remain: `define`,
`or`, `isString`, `isNumberPrimitive`, `isBoolean`, `isBigInt`, `isSymbol`,
`isUndefined`, `isNull`). It still leaves a few bare call statements, such
as `Function.prototype.toString.call(Object);` and
`getIntrinsicGetter(RegExp.prototype, "source");`. That is why its output
(about 0.6 kB) is much smaller than esbuild's, but not minimal.

## Reproduce

```sh
pnpm --dir bench/bundle-size install --frozen-lockfile
pnpm --dir bench/bundle-size run measure
pnpm --dir bench/bundle-size run measure -- --json
```

`bench/bundle-size/` is an independent pnpm workspace with
`allowBuilds.esbuild: true`. Do not pass `--ignore-workspace`; that skips the
nested allow-list and fails with `ERR_PNPM_IGNORED_BUILDS` under pnpm 11.

`--dir` makes pnpm act as if you were inside that folder.

If `--frozen-lockfile` fails, it's usually one of two things: the lockfile isn't
committed, or package.json was edited after the lockfile was generated. This can
be fixed by running `pnpm install --frozen-lockfile` in the subfolder once and
committing the updated pnpm-lock.yaml.

Fixtures live in `bundle-size/fixtures/`. Each writes its result to
`globalThis.__sink` so dead-code elimination cannot remove the example.

The tables above remain the historical 1.17.0 snapshot. For the v1.18.0 →
v1.18.1 tree-shaking comparison across esbuild and Rollup + Terser, see
[TREE-SHAKING-VERSIONS.md](./TREE-SHAKING-VERSIONS.md).
