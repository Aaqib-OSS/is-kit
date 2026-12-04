import { isNumber, isString, or } from 'is-kit';
const isStringOrNumber = or(isString, isNumber);
globalThis.__sink = isStringOrNumber(globalThis.__input);