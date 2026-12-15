import { expectError, expectType } from 'tsd';
import { equals, equalsBy, equalsKey } from '@/core/equals';
import { isString, isNumber } from '@/core/primitive';
import type { Predicate } from '@/types';

// =============================================
// describe: equals
// =============================================
// it: narrows to a literal value
const isLiteralX = equals('x');
expectType<Predicate<'x'>>(isLiteralX);

declare let equalityCandidate: unknown;
if (isLiteralX(equalityCandidate)) {
  expectType<'x'>(equalityCandidate);
}

// =============================================
// describe: equalsBy
// =============================================
// it: returns a guard of A based on projection
const lengthEqualsThree = equalsBy(isString, (s) => s.length)(3 as const);
expectType<Predicate<string>>(lengthEqualsThree);

if (lengthEqualsThree(equalityCandidate)) {
  expectType<string>(equalityCandidate);
}

// it: works with number projections
const isOddNumber = equalsBy(isNumber, (n) => n % 2)(1 as const);
expectType<Predicate<number>>(isOddNumber);

// =============================================
// describe: equalsKey
// =============================================
// it: refines property type to the given literal
const hasKindUser = equalsKey('kind', 'user');
expectType<Predicate<Record<'kind', 'user'>>>(hasKindUser);

declare let keyRecordCandidate: unknown;
if (hasKindUser(keyRecordCandidate)) {
  expectType<'user'>(keyRecordCandidate.kind);
  // Note: Only the checked property is claimed for unknown input.
  expectError(keyRecordCandidate.accountId);
}

// it: does not introduce unchecked properties through an explicit generic
// @ts-expect-error: The returned predicate does not accept an explicit generic.
hasKindUser<{ kind: unknown; accountId: string }>(keyRecordCandidate);

// it: preserves an already established parent type
declare let parentCandidate: { kind: unknown; accountId: string };
if (hasKindUser(parentCandidate)) {
  expectType<'user'>(parentCandidate.kind);
  expectType<string>(parentCandidate.accountId);
}

// it: preserves a generic parent type
function narrowGenericParent<A extends { kind: unknown }>(value: A) {
  if (hasKindUser(value)) {
    expectType<'user'>(value.kind);
    expectType<A & Record<'kind', 'user'>>(value);
  }
}
void narrowGenericParent;

// it: remains usable by generic predicate consumers
function applyPredicate<T>(
  guard: Predicate<T>,
  input: unknown
): T | undefined {
  return guard(input) ? input : undefined;
}

const appliedKindUser = applyPredicate(hasKindUser, keyRecordCandidate);
if (appliedKindUser) {
  expectType<'user'>(appliedKindUser.kind);
  expectError(appliedKindUser.accountId);
}

// it: preserves discriminated-union narrowing
type AccountEvent =
  | { kind: 'user'; accountId: string }
  | { kind: 'admin'; permissions: string[] };
declare let accountEvent: AccountEvent;
if (hasKindUser(accountEvent)) {
  expectType<'user'>(accountEvent.kind);
  expectType<string>(accountEvent.accountId);
}

// it: keeps union and broad keys callable without narrowing unchecked keys
declare const selectedKey: 'kind' | 'id';
declare const broadKey: string;
const selectedKeyEqualsUser = equalsKey(selectedKey, 'user');
const dynamicKeyEqualsUser = equalsKey(broadKey, 'user');

expectType<Predicate<object>>(selectedKeyEqualsUser);
expectType<Predicate<object>>(dynamicKeyEqualsUser);
expectType<Predicate<Record<'kind', 'user'>>>(
  equalsKey<'kind', 'user'>('kind', 'user')
);
expectType<Predicate<object>>(
  equalsKey<'kind' | 'id', 'user'>(selectedKey, 'user')
);

if (selectedKeyEqualsUser(keyRecordCandidate)) {
  expectType<object>(keyRecordCandidate);
}

// oneOfValues tests moved to tests-d/core/combinators/one-of-values.test-d.ts
