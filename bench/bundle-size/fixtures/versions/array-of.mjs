import { arrayOf, isString } from 'is-kit';
const g = arrayOf(isString);
globalThis.__sink = g(globalThis.__input);
