import {
  and,
  andAll,
  constraint,
  isString,
  not,
  or,
  struct,
  toStandardSchema,
  type Check
} from 'is-kit';

const isNonempty: Check<unknown, string> = and(
  isString,
  constraint((value: string) => value.length > 0)
);

andAll(isNonempty);
or(isString, isNonempty);
not(isNonempty);
struct({ name: isNonempty });
toStandardSchema(isNonempty);
