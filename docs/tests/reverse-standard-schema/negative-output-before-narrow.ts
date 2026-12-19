import * as z from 'zod';

declare const input: unknown;

const result = await z.string()['~standard'].validate(input);

result.value.toUpperCase();
