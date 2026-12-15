import { toStandardSchema, isString } from 'is-kit';
const schema = toStandardSchema(isString);
globalThis.__sink = schema['~standard'].validate(globalThis.__input);
