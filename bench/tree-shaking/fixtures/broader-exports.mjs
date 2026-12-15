import {
  isString,
  isNumber,
  isBoolean,
  isArray,
  isPlainObject,
  isDate,
  isMap,
  isSet,
  arrayOf,
  struct,
  and,
  or,
  safeParse,
  oneOfValues
} from 'is-kit';

globalThis.__sink = [
  isString,
  isNumber,
  isBoolean,
  isArray,
  isPlainObject,
  isDate,
  isMap,
  isSet,
  arrayOf(isString),
  struct({ a: isString }),
  and(isString, (s) => s.length > 0),
  or(isString, isNumber),
  safeParse,
  oneOfValues('a', 'b')
];
