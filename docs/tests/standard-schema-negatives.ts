import {
  and,
  andAll,
  constraint,
  isString,
  not,
  or,
  struct,
  toStandardSchema,
  type Check,
  type Guard
} from 'is-kit';
import * as z from 'zod';

const isNonempty: Check<unknown, string> = and(
  isString,
  constraint((value: string) => value.length > 0)
);

// @ts-expect-error Check is not a Guard for andAll.
andAll(isNonempty);
// @ts-expect-error Check is not a Guard for or.
or(isString, isNonempty);
// @ts-expect-error Check is not a Guard for not.
not(isNonempty);
// @ts-expect-error Check is not a Guard for struct fields.
struct({ name: isNonempty });
// @ts-expect-error Check is not a Guard for toStandardSchema.
toStandardSchema(isNonempty);

const acceptsString = (value: unknown): boolean => typeof value === 'string';
// @ts-expect-error A boolean predicate is not a Guard.
const guard: Guard<string> = acceptsString;
void guard;

const schema = z.string().refine(async (value) => value.length > 0);
const pending = schema['~standard'].validate('hi');
// @ts-expect-error Promise results have no issues property.
void pending.issues;

const input: unknown = 'Ada';
const result = await z.string()['~standard'].validate(input);
// @ts-expect-error Success output is unavailable before narrowing issues.
result.value.toUpperCase();

const values: unknown[] = ['Ada', ''];
const kept = values.filter(isNonempty);
// @ts-expect-error Check filtering does not narrow unknown[].
kept[0].toUpperCase();
