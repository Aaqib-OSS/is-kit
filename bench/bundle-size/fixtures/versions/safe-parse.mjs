import { safeParse, isString } from 'is-kit';
globalThis.__sink = safeParse(isString, globalThis.__input);
