import { isNumber, isString, safeParse, struct } from 'is-kit';
const isUser = struct({ id: isNumber, name: isString });
globalThis.__sink = safeParse(isUser, globalThis.__input);