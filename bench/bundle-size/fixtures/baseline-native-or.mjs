const isString = (v) => typeof v === 'string';
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v) && !Number.isNaN(v);

const isStringOrNumber = (v) => isString(v) || isNumber(v);
globalThis.__sink = isStringOrNumber(globalThis.__input);