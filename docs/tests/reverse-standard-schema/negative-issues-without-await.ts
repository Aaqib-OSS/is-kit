import * as z from 'zod';

const schema = z.string().refine(async (value) => value.length > 0);
const pending = schema['~standard'].validate('hi');

void pending.issues;
