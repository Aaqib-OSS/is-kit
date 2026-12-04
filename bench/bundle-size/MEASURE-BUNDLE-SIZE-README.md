# Bundle size

Measured cost of common `is-kit` import patterns in a production bundle.
This is **bundle impact** (minified + gzip of what a bundler emits), not npm
download size.

## Results

Measured against `is-kit@1.17.0`, built from the published ESM entry
(`dist/index.mjs`) with `sideEffects: false`.

Settings: target `es2020`, `platform: browser`, minified, gzip level 9.
Bundlers: esbuild 0.25.0, and Rollup 4.34.0 + terser 5 (via `@rollup/plugin-terser` 0.4.4).

"Incremental" = fixture size minus an empty fixture that only writes the
result to `globalThis` (23 B min / 43 B gzip), so it isolates what is-kit adds.

### esbuild

| Fixture | min | gzip | +min | +gzip |
| --- | ---: | ---: | ---: | ---: |
| `all-exports` | 9,924 B | 3,614 B | 9,901 B | 3,571 B |
| `baseline-empty` | 23 B | 43 B | 0 B | 0 B |
| `baseline-native-or` | 127 B | 117 B | 104 B | 74 B |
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
| `baseline-native-or` | 117 B | 111 B | 94 B | 68 B |
| `baseline-native-string` | 55 B | 65 B | 32 B | 22 B |
| `is_string` | 601 B | 338 B | 578 B | 295 B |
| `or` | 749 B | 417 B | 726 B | 374 B |
| `refine-key` | 644 B | 370 B | 621 B | 327 B |
| `struct-safe-parse` | 2,320 B | 920 B | 2,297 B | 877 B |

Real application sizes will vary with your bundler config, target, other
dependencies, and which guards you combine. Treat these as a guide.

## Tree-shaking

Unused exports **are** removed: a single-guard fixture is far smaller than the
all-exports fixture (about 2.3 kB vs 9.9 kB with esbuild).

However, esbuild keeps more than the guard you import. Several module-level
initializers are call expressions (`define(...)`, `defineIntrinsicBrandGuard(...)`,
`Object.getOwnPropertyDescriptor(...)`, `Function.prototype.toString.call(Object)`),
and esbuild must assume those can have side effects, so it retains them even when
nothing references the result. Rollup + terser removes most of this, which is why
the Rollup columns are much smaller. If you use esbuild (or tools built on it),
expect numbers closer to the esbuild column.

## Reproduce

```sh
cd bundle-size
pnpm install
pnpm run measure          # table
pnpm run measure -- --json
```

Fixtures live in `bundle-size/fixtures/`. Each writes its result to
`globalThis.__sink` so dead-code elimination cannot remove the example.