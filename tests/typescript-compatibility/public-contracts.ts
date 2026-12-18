import {
  and,
  andAll,
  constraint,
  define,
  discriminatedUnion,
  discriminatedUnionWithFallback,
  equalsKey,
  isNumber,
  isNumberPrimitive,
  isString,
  not,
  oneOfValues,
  optional,
  optionalKey,
  or,
  predicateToRefine,
  recordOf,
  refineKey,
  safeParse,
  safeParseWith,
  struct,
  toStandardSchema,
  tupleOf,
  typedStruct,
  type Check,
  type OptionalObjectKeys,
  type ParseResult,
  type Predicate,
  type RequiredObjectKeys
} from 'is-kit';

// =============================================
// describe: packed public type contracts
// =============================================
// Note: This fixture compiles against the packed package and the selected
// TypeScript version, not against source aliases or the workspace compiler.

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Assert<Value extends true> = Value;

// it: preserves define, or, not, and predicateToRefine contracts
const definedString = define<string>((value) => typeof value === 'string');
const definedStringType: Assert<
  Equal<typeof definedString, Predicate<string>>
> = true;
declare let unknownValue: unknown;
if (definedString(unknownValue)) {
  const narrowed: Assert<Equal<typeof unknownValue, string>> = true;
  void narrowed;
} else {
  const remaining: Assert<Equal<typeof unknownValue, unknown>> = true;
  void remaining;
}

const unioned = or(isString, isNumberPrimitive);
const unionedType: Assert<Equal<typeof unioned, Predicate<string | number>>> =
  true;
declare let unknownUnion: unknown;
if (unioned(unknownUnion)) {
  const narrowed: Assert<Equal<typeof unknownUnion, string | number>> = true;
  void narrowed;
} else {
  const remaining: Assert<Equal<typeof unknownUnion, unknown>> = true;
  void remaining;
}

const notString = not<string | number, string>(isString);
const notStringType: Assert<
  Equal<typeof notString, (value: string | number) => value is number>
> = true;
declare let stringOrNumber: string | number;
if (notString(stringOrNumber)) {
  const remaining: Assert<Equal<typeof stringOrNumber, number>> = true;
  void remaining;
} else {
  const remaining: Assert<Equal<typeof stringOrNumber, string>> = true;
  void remaining;
}
void notStringType;

const refinedPositive = and(
  isNumberPrimitive,
  predicateToRefine<number>((value) => value > 0)
);
const refinedPositiveType: Assert<
  Equal<typeof refinedPositive, Predicate<number>>
> = true;
declare let unknownPositive: unknown;
if (refinedPositive(unknownPositive)) {
  const narrowed: Assert<Equal<typeof unknownPositive, number>> = true;
  void narrowed;
} else {
  // Legacy Guards remain two-sided type predicates; failure does not prove
  // that every number was excluded. Keep the original unknown domain.
  const remaining: Assert<Equal<typeof unknownPositive, unknown>> = true;
  void remaining;
}

const chained = andAll(isString, (value): value is 'ok' => value === 'ok');
const chainedType: Assert<Equal<typeof chained, Predicate<'ok'>>> = true;
declare let unknownChain: unknown;
if (chained(unknownChain)) {
  const narrowed: Assert<Equal<typeof unknownChain, 'ok'>> = true;
  void narrowed;
} else {
  const remaining: Assert<Equal<typeof unknownChain, unknown>> = true;
  void remaining;
}
void definedStringType;
void unionedType;
void refinedPositiveType;
void chainedType;

// it: preserves Check evidence without control-flow narrowing
const positive = and(
  isNumberPrimitive,
  constraint((value: number) => value > 0)
);
const positiveType: Assert<Equal<typeof positive, Check<unknown, number>>> =
  true;
declare let checkInput: string | number;
if (positive(checkInput)) {
  const unchanged: Assert<Equal<typeof checkInput, string | number>> = true;
  void unchanged;
} else {
  const unchanged: Assert<Equal<typeof checkInput, string | number>> = true;
  void unchanged;
}
const parsedPositive = safeParse(positive, checkInput);
const parsedPositiveType: Assert<
  Equal<typeof parsedPositive, ParseResult<number>>
> = true;
if (parsedPositive.valid) {
  const value: Assert<Equal<typeof parsedPositive.value, number>> = true;
  const inputKept: Assert<Equal<typeof checkInput, string | number>> = true;
  void value;
  void inputKept;
} else {
  const inputKept: Assert<Equal<typeof checkInput, string | number>> = true;
  // @ts-expect-error: Failure has no successful value.
  void parsedPositive.value;
  void inputKept;
}
const parsePositive = safeParseWith(positive);
const parsePositiveType: Assert<
  Equal<typeof parsePositive, (value: unknown) => ParseResult<number>>
> = true;
const parsedWithPositive = parsePositive(checkInput);
const parsedWithPositiveType: Assert<
  Equal<typeof parsedWithPositive, ParseResult<number>>
> = true;
if (parsedWithPositive.valid) {
  const value: Assert<Equal<typeof parsedWithPositive.value, number>> = true;
  void value;
} else {
  // @ts-expect-error: Failure has no successful value.
  void parsedWithPositive.value;
}
void positiveType;
void parsedPositiveType;
void parsePositiveType;
void parsedWithPositiveType;

const stringSchema = toStandardSchema(isString);
type SchemaTypes = NonNullable<(typeof stringSchema)['~standard']['types']>;
type SchemaValidateResult = ReturnType<
  (typeof stringSchema)['~standard']['validate']
>;
const schemaTypes: Assert<
  Equal<SchemaTypes, { readonly input: string; readonly output: string }>
> = true;
const schemaInput: Assert<Equal<SchemaTypes['input'], string>> = true;
const schemaOutput: Assert<Equal<SchemaTypes['output'], string>> = true;
const schemaValidateResult: Assert<
  Equal<
    SchemaValidateResult,
    | { readonly value: string; readonly issues?: undefined }
    | { readonly issues: ReadonlyArray<{ readonly message: string }> }
  >
> = true;
void schemaTypes;
void schemaInput;
void schemaOutput;
void schemaValidateResult;

// it: preserves struct, recordOf, tupleOf, refineKey, and equalsKey inference
const nested = struct({ ok: isString });
const shaped = struct({
  id: isString,
  count: isNumberPrimitive,
  label: optionalKey(isString),
  nested
});
type ExpectedStruct = {
  readonly count: number;
  readonly id: string;
  readonly label?: string;
  readonly nested: { readonly ok: string };
};
const shapedType: Assert<Equal<typeof shaped, Predicate<ExpectedStruct>>> =
  true;
declare let unknownStruct: unknown;
if (shaped(unknownStruct)) {
  const inferred: Assert<Equal<typeof unknownStruct, ExpectedStruct>> = true;
  const optionalKeys: Assert<
    Equal<OptionalObjectKeys<typeof unknownStruct>, 'label'>
  > = true;
  const requiredKeys: Assert<
    Equal<RequiredObjectKeys<typeof unknownStruct>, 'count' | 'id' | 'nested'>
  > = true;
  const id: Assert<Equal<typeof unknownStruct.id, string>> = true;
  const count: Assert<Equal<typeof unknownStruct.count, number>> = true;
  const label: Assert<Equal<typeof unknownStruct.label, string | undefined>> =
    true;
  const nestedOk: Assert<Equal<typeof unknownStruct.nested.ok, string>> = true;
  // @ts-expect-error: struct claims only the declared properties for unknown input.
  void unknownStruct.accountId;
  void inferred;
  void optionalKeys;
  void requiredKeys;
  void id;
  void count;
  void label;
  void nestedOk;
} else {
  const remaining: Assert<Equal<typeof unknownStruct, unknown>> = true;
  void remaining;
}
void shapedType;

// it: preserves conservative inference for conditionally optional struct fields
function makeConditionalGuard(optionalMode: boolean) {
  return struct({
    tag: optionalMode ? optionalKey(isString) : isString
  });
}
const conditionalGuard = makeConditionalGuard(true);
type ConditionalSuccess = { readonly tag?: string };
const conditionalType: Assert<
  Equal<typeof conditionalGuard, Predicate<ConditionalSuccess>>
> = true;
declare let unknownConditional: unknown;
if (conditionalGuard(unknownConditional)) {
  const inferred: Assert<Equal<typeof unknownConditional, ConditionalSuccess>> =
    true;
  const optionalKeys: Assert<
    Equal<OptionalObjectKeys<typeof unknownConditional>, 'tag'>
  > = true;
  const requiredKeys: Assert<
    Equal<RequiredObjectKeys<typeof unknownConditional>, never>
  > = true;
  const tag: Assert<Equal<typeof unknownConditional.tag, string | undefined>> =
    true;
  // @ts-expect-error: A potentially absent property is not unconditionally present.
  const requiredTag: string = unknownConditional.tag;
  const possibleTag: string | undefined = unknownConditional.tag;
  void inferred;
  void optionalKeys;
  void requiredKeys;
  void tag;
  void requiredTag;
  void possibleTag;
} else {
  const remaining: Assert<Equal<typeof unknownConditional, unknown>> = true;
  void remaining;
}
void conditionalType;

function makeMixedConditionalGuard(mode: boolean) {
  return struct({
    tag: mode ? optionalKey(isString) : isNumberPrimitive
  });
}
const mixedConditionalGuard = makeMixedConditionalGuard(true);
type MixedConditionalSuccess = { readonly tag?: string | number };
const mixedConditionalType: Assert<
  Equal<typeof mixedConditionalGuard, Predicate<MixedConditionalSuccess>>
> = true;
declare let unknownMixedConditional: unknown;
if (mixedConditionalGuard(unknownMixedConditional)) {
  const inferred: Assert<
    Equal<typeof unknownMixedConditional, MixedConditionalSuccess>
  > = true;
  const tag: Assert<
    Equal<typeof unknownMixedConditional.tag, string | number | undefined>
  > = true;
  // @ts-expect-error: Mixed success does not guarantee that the property exists.
  const requiredMixed: string | number = unknownMixedConditional.tag;
  // @ts-expect-error: Mixed success does not guarantee a string value.
  const alwaysString: string = unknownMixedConditional.tag;
  // @ts-expect-error: Mixed success does not guarantee a number value.
  const alwaysNumber: number = unknownMixedConditional.tag;
  void inferred;
  void tag;
  void requiredMixed;
  void alwaysString;
  void alwaysNumber;
}
void mixedConditionalType;

const requiredUndefined = struct({ tag: optional(isString) });
type RequiredUndefinedSuccess = { readonly tag: string | undefined };
const requiredUndefinedType: Assert<
  Equal<typeof requiredUndefined, Predicate<RequiredUndefinedSuccess>>
> = true;
const optionalKeyOnly = struct({ tag: optionalKey(isString) });
type OptionalKeySuccess = { readonly tag?: string };
const optionalKeyType: Assert<
  Equal<typeof optionalKeyOnly, Predicate<OptionalKeySuccess>>
> = true;
const optionalKeyUndefined = struct({
  tag: optionalKey(optional(isString))
});
type OptionalKeyUndefinedSuccess = { readonly tag?: string | undefined };
const optionalKeyUndefinedType: Assert<
  Equal<typeof optionalKeyUndefined, Predicate<OptionalKeyUndefinedSuccess>>
> = true;
void requiredUndefinedType;
void optionalKeyType;
void optionalKeyUndefinedType;

const record = recordOf(isString, isNumberPrimitive);
const recordType: Assert<
  Equal<typeof record, Predicate<Readonly<Record<string, number>>>>
> = true;
const tuple = tupleOf(isString, isNumberPrimitive);
const tupleType: Assert<
  Equal<typeof tuple, Predicate<readonly [string, number]>>
> = true;
void recordType;
void tupleType;

const hasId = refineKey('id', isString);
declare let objectValue: { id: unknown; extra: boolean };
if (hasId(objectValue)) {
  const inferred: Assert<
    Equal<
      typeof objectValue,
      { id: unknown; extra: boolean } & Record<'id', string>
    >
  > = true;
  const id: Assert<Equal<typeof objectValue.id, string>> = true;
  const extra: Assert<Equal<typeof objectValue.extra, boolean>> = true;
  void inferred;
  void id;
  void extra;
} else {
  // refineKey is a two-sided refinement. Failure keeps the established parent
  // type; this fixture does not claim sound exclusion of every matching parent.
  const remaining: Assert<
    Equal<typeof objectValue, { id: unknown; extra: boolean }>
  > = true;
  void remaining;
}

const keyed = equalsKey('kind', 'user');
const keyedType: Assert<
  Equal<typeof keyed, Predicate<Record<'kind', 'user'>>>
> = true;
declare let unknownKeyed: unknown;
if (keyed(unknownKeyed)) {
  const inferred: Assert<Equal<typeof unknownKeyed, Record<'kind', 'user'>>> =
    true;
  const kindValue: Assert<Equal<typeof unknownKeyed.kind, 'user'>> = true;
  // @ts-expect-error: equalsKey claims only the checked property for unknown input.
  void unknownKeyed.accountId;
  void inferred;
  void kindValue;
} else {
  const remaining: Assert<Equal<typeof unknownKeyed, unknown>> = true;
  void remaining;
}
declare let parent: { kind: unknown; accountId: string };
if (keyed(parent)) {
  const inferred: Assert<
    Equal<
      typeof parent,
      { kind: unknown; accountId: string } & Record<'kind', 'user'>
    >
  > = true;
  const accountId: Assert<Equal<typeof parent.accountId, string>> = true;
  const kindValue: Assert<Equal<typeof parent.kind, 'user'>> = true;
  void inferred;
  void accountId;
  void kindValue;
} else {
  const remaining: Assert<
    Equal<typeof parent, { kind: unknown; accountId: string }>
  > = true;
  void remaining;
}
void keyedType;

// it: preserves discriminated-union inference over distributive member types
type Event =
  | { kind: 'click'; x: number; y: number }
  | { kind: 'scroll'; delta: number };
type ClickEvent = Extract<Event, { kind: 'click' }>;
type ScrollEvent = Extract<Event, { kind: 'scroll' }>;
type ExpectedEvent = Readonly<ClickEvent> | Readonly<ScrollEvent>;
type ExpectedFallback = { readonly reason: 'unknown' } & Record<
  'kind',
  'other'
>;

const isClickEvent = typedStruct<ClickEvent>()({
  kind: oneOfValues('click'),
  x: isNumber,
  y: isNumber
});
const isScrollEvent = typedStruct<ScrollEvent>()({
  kind: oneOfValues('scroll'),
  delta: isNumber
});
const isEvent = discriminatedUnion<Event>()('kind', ['click', 'scroll'], {
  click: isClickEvent,
  scroll: isScrollEvent
});
const isEventType: Assert<Equal<typeof isEvent, Predicate<ExpectedEvent>>> =
  true;
declare let unknownEvent: unknown;
if (isEvent(unknownEvent)) {
  const inferred: Assert<Equal<typeof unknownEvent, ExpectedEvent>> = true;
  void inferred;
} else {
  const remaining: Assert<Equal<typeof unknownEvent, unknown>> = true;
  void remaining;
}
void isEventType;

const classifyEvent = discriminatedUnionWithFallback<Event>()(
  'kind',
  ['click', 'scroll'],
  { click: isClickEvent, scroll: isScrollEvent },
  {
    tag: 'other',
    create: () => ({ reason: 'unknown' })
  }
);
const classified = classifyEvent(unknownEvent);
const classifiedType: Assert<
  Equal<typeof classified, ParseResult<ExpectedEvent | ExpectedFallback>>
> = true;
if (classified.valid) {
  const value: Assert<
    Equal<typeof classified.value, ExpectedEvent | ExpectedFallback>
  > = true;
  void value;
}
void classifiedType;

// it: rejects incompatible guard and check composition
const numeric = constraint((value: number) => value > 0);
// @ts-expect-error: A string guard cannot supply a numeric check input.
and(isString, numeric);
// @ts-expect-error: A Check cannot be used as a type predicate.
const invalidPredicate: Predicate<number> = positive;
void invalidPredicate;
