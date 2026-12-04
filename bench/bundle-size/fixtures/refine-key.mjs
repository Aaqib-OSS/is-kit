import { isString, refineKey } from 'is-kit';
const hasStringValue = refineKey('value', isString);
globalThis.__sink = hasStringValue(globalThis.__input);