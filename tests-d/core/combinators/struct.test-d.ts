import { expectError, expectType } from 'tsd';
import { isString, isNumber } from '@/core/primitive';
import { optionalKey, struct } from '@/core/combinators';
import { optional } from '@/core/nullish';
import type {
  InferSchema,
  OptionalObjectKeys,
  Predicate,
  RequiredObjectKeys
} from '@/types';

// =============================================
// describe: struct
// =============================================
// it: narrows to readonly object with specified fields
const userStructGuard = struct({ id: isString, age: isNumber } as const);
expectType<Predicate<Readonly<{ id: string; age: number }>>>(userStructGuard);

declare let structCandidate: unknown;
if (userStructGuard(structCandidate)) {
  expectType<Readonly<{ id: string; age: number }>>(structCandidate);
}

// it: preserves required-only inference and narrowing in exact mode
const exactUserStructGuard = struct({ id: isString, age: isNumber } as const, {
  exact: true
});
expectType<Predicate<Readonly<{ id: string; age: number }>>>(
  exactUserStructGuard
);

declare let exactStructCandidate: unknown;
if (exactUserStructGuard(exactStructCandidate)) {
  expectType<Readonly<{ id: string; age: number }>>(exactStructCandidate);
}

// it: marks optionalKey fields as optional properties
const userWithOptionalNickname = struct({
  id: isString,
  nickname: optionalKey(isString)
} as const);
expectType<Predicate<Readonly<{ id: string; nickname?: string }>>>(
  userWithOptionalNickname
);

declare let optionalCandidate: unknown;
if (userWithOptionalNickname(optionalCandidate)) {
  expectType<Readonly<{ id: string; nickname?: string }>>(optionalCandidate);
  expectType<string | undefined>(optionalCandidate.nickname);
}

// it: rejects symbol-keyed schemas because struct only enumerates string keys
const symbolKey = Symbol('symbol-key');
expectError(struct({ [symbolKey]: isString }));

// it: preserves inferred fields for schemas rejected only by runtime metadata
// Note: TypeScript does not model property ownership or enumerability. Runtime
// validation rejects these schemas before either inferred field can be claimed.
const nonEnumerableSchema = { id: isString };
Object.defineProperty(nonEnumerableSchema, 'id', { enumerable: false });
expectType<Predicate<Readonly<{ id: string }>>>(struct(nonEnumerableSchema));

const inheritedSchema = Object.create({ id: isString }) as {
  id: typeof isString;
};
expectType<Predicate<Readonly<{ id: string }>>>(struct(inheritedSchema));

class InheritedSchema {
  get id() {
    return isString;
  }
}
expectType<Predicate<Readonly<{ id: string }>>>(struct(new InheritedSchema()));

// it: accepts own enumerable class fields
class OwnFieldSchema {
  id = isString;
}
expectType<Predicate<Readonly<{ id: string }>>>(struct(new OwnFieldSchema()));

// it: preserves numeric schema keys because JavaScript normalizes them to strings
const numericKeyStructGuard = struct({ 1: isString } as const);
expectType<Predicate<Readonly<{ 1: string }>>>(numericKeyStructGuard);

// it: composes key-level and value-level optional semantics
const userWithOptionalUndefinedNickname = struct({
  id: isString,
  nickname: optionalKey(optional(isString))
} as const);
expectType<Predicate<Readonly<{ id: string; nickname?: string | undefined }>>>(
  userWithOptionalUndefinedNickname
);

declare let optionalUndefinedCandidate: unknown;
if (userWithOptionalUndefinedNickname(optionalUndefinedCandidate)) {
  expectType<Readonly<{ id: string; nickname?: string | undefined }>>(
    optionalUndefinedCandidate
  );
  expectType<string | undefined>(optionalUndefinedCandidate.nickname);
}

// it: preserves readonly optional prototype-associated field types
const prototypeFields = struct({
  toString: optionalKey(isString),
  constructor: optionalKey(isString),
  valueOf: optionalKey(isString),
  hasOwnProperty: optionalKey(isString),
  ['__proto__']: optionalKey(isString)
});
expectType<
  Predicate<
    Readonly<{
      toString?: string;
      constructor?: string;
      valueOf?: string;
      hasOwnProperty?: string;
      __proto__?: string;
    }>
  >
>(prototypeFields);
declare let prototypeCandidate: unknown;
if (prototypeFields(prototypeCandidate)) {
  expectType<string | undefined>(prototypeCandidate.toString);
  prototypeCandidate.toString?.toUpperCase();
}

// it: keeps required keys with possibly undefined values distinct from optional keys
const requiredUndefined = struct({
  tag: optional(isString)
} as const);
expectType<Predicate<Readonly<{ tag: string | undefined }>>>(requiredUndefined);
expectType<OptionalObjectKeys<Readonly<{ tag: string | undefined }>>>(
  null as unknown as never
);
expectType<RequiredObjectKeys<Readonly<{ tag: string | undefined }>>>(
  null as unknown as 'tag'
);

// it: infers a mixed optional/required field as potentially absent
function makeConditionalGuard(optionalMode: boolean) {
  return struct({
    tag: optionalMode ? optionalKey(isString) : isString
  });
}
const conditionalGuard = makeConditionalGuard(true);
expectType<Predicate<Readonly<{ tag?: string }>>>(conditionalGuard);

declare let conditionalCandidate: unknown;
if (conditionalGuard(conditionalCandidate)) {
  expectType<Readonly<{ tag?: string }>>(conditionalCandidate);
  expectType<string | undefined>(conditionalCandidate.tag);
  expectType<OptionalObjectKeys<typeof conditionalCandidate>>(
    null as unknown as 'tag'
  );
  expectType<RequiredObjectKeys<typeof conditionalCandidate>>(
    null as unknown as never
  );
  const possibleTag: string | undefined = conditionalCandidate.tag;
  // @ts-expect-error The property may be absent.
  const requiredTag: string = conditionalCandidate.tag;
  // @ts-expect-error The property may be absent.
  conditionalCandidate.tag.toUpperCase();
  void possibleTag;
  void requiredTag;
}

// it: unions mixed field value types without claiming presence
function makeMixedConditionalGuard(optionalMode: boolean) {
  return struct({
    tag: optionalMode ? optionalKey(isString) : isNumber
  });
}
const mixedConditionalGuard = makeMixedConditionalGuard(true);
expectType<Predicate<Readonly<{ tag?: string | number }>>>(
  mixedConditionalGuard
);
declare let mixedConditionalCandidate: unknown;
if (mixedConditionalGuard(mixedConditionalCandidate)) {
  expectType<string | number | undefined>(mixedConditionalCandidate.tag);
  // @ts-expect-error The property may be absent.
  const requiredMixed: string | number = mixedConditionalCandidate.tag;
  // @ts-expect-error A successful mixed field is not always a string.
  const alwaysString: string = mixedConditionalCandidate.tag;
  // @ts-expect-error A successful mixed field is not always a number.
  const alwaysNumber: number = mixedConditionalCandidate.tag;
  void requiredMixed;
  void alwaysString;
  void alwaysNumber;
}

// it: preserves required-only and optional-only unions of field guards
const requiredUnionGuard = struct({
  tag: Math.random() > 0.5 ? isString : isNumber
});
expectType<Predicate<Readonly<{ tag: string | number }>>>(requiredUnionGuard);
const optionalUnionGuard = struct({
  tag: Math.random() > 0.5 ? optionalKey(isString) : optionalKey(isNumber)
});
expectType<Predicate<Readonly<{ tag?: string | number }>>>(optionalUnionGuard);

// it: infers independently and jointly conditional fields as optional
function makeIndependentConditionalGuard(
  leftOptional: boolean,
  rightOptional: boolean
) {
  return struct({
    left: leftOptional ? optionalKey(isString) : isString,
    right: rightOptional ? optionalKey(isNumber) : isNumber
  });
}
expectType<Predicate<Readonly<{ left?: string; right?: number }>>>(
  makeIndependentConditionalGuard(true, false)
);

function makeSharedConditionalGuard(optionalMode: boolean) {
  return struct({
    left: optionalMode ? optionalKey(isString) : isString,
    right: optionalMode ? optionalKey(isNumber) : isNumber
  });
}
expectType<Predicate<Readonly<{ left?: string; right?: number }>>>(
  makeSharedConditionalGuard(true)
);

// it: infers nested conditional fields as optional
function makeNestedConditionalGuard(optionalMode: boolean) {
  return struct({
    inner: optionalMode
      ? optionalKey(struct({ tag: isString }))
      : struct({ tag: isString })
  });
}
expectType<Predicate<Readonly<{ inner?: Readonly<{ tag: string }> }>>>(
  makeNestedConditionalGuard(true)
);

// it: preserves conditional inference from generic schema helpers
function makeGenericField<G extends Predicate<string>>(
  guard: G,
  optionalMode: boolean
) {
  return optionalMode ? optionalKey(guard) : guard;
}
function makeGenericConditionalGuard<G extends Predicate<string>>(
  guard: G,
  optionalMode: boolean
) {
  return struct({
    tag: makeGenericField(guard, optionalMode)
  });
}
expectType<Predicate<Readonly<{ tag?: string }>>>(
  makeGenericConditionalGuard(isString, true)
);

// it: infers InferSchema conservatively for mixed field definitions
type MixedSchema = {
  readonly tag:
    | typeof isString
    | ReturnType<typeof optionalKey<typeof isString>>;
};
expectType<Readonly<{ tag?: string }>>(
  null as unknown as InferSchema<MixedSchema>
);
