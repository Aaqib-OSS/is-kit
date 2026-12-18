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
  type ParseResult,
  type Predicate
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
  const narrowed: string = unknownValue;
  void narrowed;
}

const unioned = or(isString, isNumberPrimitive);
const unionedType: Assert<Equal<typeof unioned, Predicate<string | number>>> =
  true;
if (unioned(unknownValue)) {
  const narrowed: string | number = unknownValue;
  void narrowed;
}

const notString = not<string | number, string>(isString);
const notStringType: Assert<
  Equal<typeof notString, (value: string | number) => value is number>
> = true;
declare let stringOrNumber: string | number;
if (notString(stringOrNumber)) {
  const remaining: number = stringOrNumber;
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
if (refinedPositive(unknownValue)) {
  const narrowed: number = unknownValue;
  void narrowed;
}

const chained = andAll(isString, (value): value is 'ok' => value === 'ok');
const chainedType: Assert<Equal<typeof chained, Predicate<'ok'>>> = true;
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
if (positive(stringOrNumber)) {
  const kept: string | number = stringOrNumber;
  void kept;
} else {
  const kept: string | number = stringOrNumber;
  void kept;
}
const parsedPositive = safeParse(positive, stringOrNumber);
if (parsedPositive.valid) {
  const value: number = parsedPositive.value;
  void value;
}
const parsePositive = safeParseWith(positive);
const parsePositiveType: Assert<
  Equal<typeof parsePositive, (value: unknown) => ParseResult<number>>
> = true;
void positiveType;
void parsePositiveType;

const stringSchema = toStandardSchema(isString);
type SchemaTypes = NonNullable<(typeof stringSchema)['~standard']['types']>;
const schemaOutput: SchemaTypes['output'] = 'value';
void schemaOutput;

// it: preserves struct, recordOf, tupleOf, refineKey, and equalsKey inference
const shaped = struct({
  id: isString,
  count: isNumberPrimitive,
  label: optionalKey(isString),
  nested: struct({ ok: isString })
});
if (shaped(unknownValue)) {
  const id: string = unknownValue.id;
  const label: string | undefined = unknownValue.label;
  const nestedOk: string = unknownValue.nested.ok;
  void id;
  void label;
  void nestedOk;
}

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
declare let objectValue: { id: unknown };
if (hasId(objectValue)) {
  const id: string = objectValue.id;
  void id;
}

const keyed = equalsKey('kind', 'user');
const keyedType: Assert<
  Equal<typeof keyed, Predicate<Record<'kind', 'user'>>>
> = true;
if (keyed(unknownValue)) {
  const kindValue: 'user' = unknownValue.kind;
  void kindValue;
  // @ts-expect-error: equalsKey claims only the checked property for unknown input.
  const accountId = unknownValue.accountId;
  void accountId;
}
declare let parent: { kind: unknown; accountId: string };
if (keyed(parent)) {
  const accountId: string = parent.accountId;
  const kindValue: 'user' = parent.kind;
  void accountId;
  void kindValue;
}
void keyedType;

// it: preserves discriminated-union inference over distributive member types
type Event =
  | { kind: 'click'; x: number; y: number }
  | { kind: 'scroll'; delta: number };
type ClickEvent = Extract<Event, { kind: 'click' }>;
type ScrollEvent = Extract<Event, { kind: 'scroll' }>;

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
if (isEvent(unknownValue)) {
  const event: Readonly<ClickEvent> | Readonly<ScrollEvent> = unknownValue;
  void event;
}

const classifyEvent = discriminatedUnionWithFallback<Event>()(
  'kind',
  ['click', 'scroll'],
  { click: isClickEvent, scroll: isScrollEvent },
  {
    tag: 'other',
    create: () => ({ reason: 'unknown' })
  }
);
const classified = classifyEvent(unknownValue);
if (classified.valid) {
  const value:
    | Readonly<ClickEvent>
    | Readonly<ScrollEvent>
    | ({ readonly reason: string } & Record<'kind', 'other'>) =
    classified.value;
  void value;
}

// it: rejects incompatible guard and check composition
const numeric = constraint((value: number) => value > 0);
// @ts-expect-error: A string guard cannot supply a numeric check input.
and(isString, numeric);
// @ts-expect-error: A Check cannot be used as a type predicate.
const invalidPredicate: Predicate<number> = positive;
void invalidPredicate;
