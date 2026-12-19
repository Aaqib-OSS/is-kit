import { and, constraint, isString } from 'is-kit';

const isNonempty = and(
  isString,
  constraint((value: string) => value.length > 0)
);

const values: unknown[] = ['Ada', ''];
const kept = values.filter(isNonempty);
kept[0].toUpperCase();
