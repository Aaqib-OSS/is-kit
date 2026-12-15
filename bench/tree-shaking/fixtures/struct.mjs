import { struct, isString, isNumber } from 'is-kit';
const g = struct({ name: isString, age: isNumber });
globalThis.__sink = g(globalThis.__input);
