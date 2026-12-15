// Adapted Schema Benchmarks-style product schema workload (inspired by the
// open-circle/schema-benchmarks is-kit product fixture referenced from #491).
// Not a bit-for-bit reproduction of that external entry point or bundler config.
import {
  and,
  arrayOf,
  isDate,
  isNumberPrimitive,
  isString,
  nullable,
  oneOfValues,
  predicateToRefine,
  struct
} from 'is-kit';

const stringWithLength = (min, max) =>
  and(
    isString,
    predicateToRefine((v) => v.length >= min && v.length <= max)
  );
const numberInRange = (min, max) =>
  and(
    isNumberPrimitive,
    predicateToRefine((v) => v >= min && v <= max)
  );
const url = and(
  isString,
  predicateToRefine((v) => URL.canParse(v))
);
const number = and(
  isNumberPrimitive,
  predicateToRefine((v) => !Number.isNaN(v))
);
const image = struct({
  id: number,
  created: isDate,
  title: stringWithLength(1, 100),
  type: oneOfValues('jpg', 'png'),
  size: number,
  url
});
const rating = struct({
  id: number,
  stars: numberInRange(1, 5),
  title: stringWithLength(1, 100),
  text: stringWithLength(1, 1000),
  images: arrayOf(image)
});
const product = struct({
  id: number,
  created: isDate,
  title: stringWithLength(1, 100),
  brand: stringWithLength(1, 30),
  description: stringWithLength(1, 500),
  price: numberInRange(1, 10000),
  discount: nullable(numberInRange(1, 100)),
  quantity: numberInRange(0, 10),
  tags: arrayOf(stringWithLength(1, 30)),
  images: arrayOf(image),
  ratings: arrayOf(rating)
});
globalThis.__sink = product(globalThis.__input);
