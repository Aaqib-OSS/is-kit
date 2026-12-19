import type { Guard } from 'is-kit';

const acceptsString = (value: unknown): boolean => typeof value === 'string';

const guard: Guard<string> = acceptsString;

void guard;
