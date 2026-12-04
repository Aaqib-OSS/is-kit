const isString = (v) => typeof v === 'string';
globalThis.__sink = isString(globalThis.__input);