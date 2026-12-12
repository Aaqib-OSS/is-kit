import * as ts from 'typescript-api';
import {
  and,
  andAll,
  constraint,
  equalsKey,
  hasKey,
  hasKeys,
  isDataView,
  isInstanceOf,
  isNumberPrimitive,
  isString,
  isTypedArray,
  narrowKeyTo,
  not,
  oneOf,
  optionalKey,
  or,
  struct,
  refineDefinedKey,
  refineIndex,
  refineKey,
  safeParse,
  safeParseWith,
  toStandardSchema,
  typedStruct,
  type Check,
  type ParseResult,
  type Predicate,
  type Refine,
  type Refinement
} from 'is-kit';
import type { OptionalObjectKeys, RequiredObjectKeys } from 'is-kit';

// =============================================
// describe: published declaration compatibility
// =============================================
// Note: This fixture compiles against the packed package and the selected
// TypeScript version, not against source aliases or the workspace compiler.

// it: exposes a synchronous Standard Schema with matching input and output
const stringSchema = toStandardSchema(isString);
type SchemaTypes = NonNullable<(typeof stringSchema)['~standard']['types']>;
const schemaInput: SchemaTypes['input'] = 'value';
const schemaOutput: SchemaTypes['output'] = schemaInput;
const schemaResult:
  | { readonly value: string; readonly issues?: undefined }
  | {
      readonly issues: ReadonlyArray<{ readonly message: string }>;
    } = stringSchema['~standard'].validate(schemaOutput);
void schemaResult;

// it: preserves optional-key classification in published declarations
type PublishedTypeEqual<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends <
    Value
  >() => Value extends Right ? 1 : 2
    ? true
    : false;
type PublishedAssert<Value extends true> = Value;

type PublishedPrototypeShape = {
  toString?: () => string;
  valueOf: () => number;
  required: string | undefined;
  label?: string;
};
type PublishedPrototypeOptional = PublishedAssert<
  PublishedTypeEqual<
    OptionalObjectKeys<PublishedPrototypeShape>,
    'toString' | 'label'
  >
>;
type PublishedPrototypeRequired = PublishedAssert<
  PublishedTypeEqual<
    RequiredObjectKeys<PublishedPrototypeShape>,
    'valueOf' | 'required'
  >
>;
type PublishedStringIndexOptional = PublishedAssert<
  PublishedTypeEqual<OptionalObjectKeys<Record<string, string>>, string>
>;
type PublishedStringIndexRequired = PublishedAssert<
  PublishedTypeEqual<RequiredObjectKeys<Record<string, string>>, never>
>;
type PublishedNumberIndexOptional = PublishedAssert<
  PublishedTypeEqual<OptionalObjectKeys<Record<number, string>>, number>
>;
type PublishedSymbolIndexOptional = PublishedAssert<
  PublishedTypeEqual<OptionalObjectKeys<Record<symbol, string>>, symbol>
>;
type PublishedTemplateIndexOptional = PublishedAssert<
  PublishedTypeEqual<
    OptionalObjectKeys<Record<`item-${string}`, string>>,
    `item-${string}`
  >
>;
type PublishedUnionOptional = PublishedAssert<
  PublishedTypeEqual<
    OptionalObjectKeys<
      { kind: 'text'; value?: string } | { kind: 'count'; value: number }
    >,
    'value'
  >
>;
type PublishedUnionRequired = PublishedAssert<
  PublishedTypeEqual<
    RequiredObjectKeys<
      { kind: 'text'; value?: string } | { kind: 'count'; value: number }
    >,
    'kind'
  >
>;

const publishedPrototypeOptional: PublishedPrototypeOptional = true;
const publishedPrototypeRequired: PublishedPrototypeRequired = true;
const publishedStringIndexOptional: PublishedStringIndexOptional = true;
const publishedStringIndexRequired: PublishedStringIndexRequired = true;
const publishedNumberIndexOptional: PublishedNumberIndexOptional = true;
const publishedSymbolIndexOptional: PublishedSymbolIndexOptional = true;
const publishedTemplateIndexOptional: PublishedTemplateIndexOptional = true;
const publishedUnionOptional: PublishedUnionOptional = true;
const publishedUnionRequired: PublishedUnionRequired = true;
void publishedPrototypeOptional;
void publishedPrototypeRequired;
void publishedStringIndexOptional;
void publishedStringIndexRequired;
void publishedNumberIndexOptional;
void publishedSymbolIndexOptional;
void publishedTemplateIndexOptional;
void publishedUnionOptional;
void publishedUnionRequired;

// it: preserves typedStruct usage with an index signature
const indexedStruct = typedStruct<Record<string, string>>()({
  name: optionalKey(isString)
});
declare const indexedInput: unknown;
if (indexedStruct(indexedInput)) {
  const name: string | undefined = indexedInput.name;
  void name;
}

// it: preserves built-in view narrowing across TypeScript library versions
declare const candidateView: unknown;
if (isDataView(candidateView)) {
  const view: DataView = candidateView;
  void view;
}
if (isTypedArray(candidateView)) {
  const view: ArrayBufferView = candidateView;
  void view;
}

// it: keeps views that are not typed arrays in the isTypedArray false branch
declare const viewOrText: ArrayBufferView | string;
if (!isTypedArray(viewOrText)) {
  // @ts-expect-error: A DataView is an ArrayBufferView but not a typed array.
  viewOrText.toUpperCase();
}

declare const dataViewOrBytes: DataView | Uint8Array;
if (isTypedArray(dataViewOrBytes)) {
  const bytes: Uint8Array = dataViewOrBytes;
  const bytesPerElement: number = dataViewOrBytes.BYTES_PER_ELEMENT;
  void bytes;
  void bytesPerElement;
} else {
  const dataView: DataView = dataViewOrBytes;
  void dataView;
}

// it: exposes success evidence without changing control-flow narrowing
const positiveCondition = constraint((n: number) => n > 0);
const positiveNumber = and(isNumberPrimitive, positiveCondition);
const check: Check<unknown, number> = positiveNumber;
// @ts-expect-error: A plain boolean callback lacks the private output marker.
const unmarked: Check<number, number> = (n: number) => n > 0;
// @ts-expect-error: The declaration's unique symbol is private.
import { checkOutput } from 'is-kit';
declare const numberOrText: number | string;
if (!check(numberOrText)) {
  // @ts-expect-error: A failed constraint can still receive a number.
  numberOrText.toUpperCase();
} else {
  // @ts-expect-error: A Check returns boolean and does not narrow the argument.
  numberOrText.toFixed();
}
// @ts-expect-error: A success-only Check cannot be used as a predicate.
const invalidPredicate: Predicate<number> = check;
// @ts-expect-error: The numeric condition cannot consume a string.
and(isString, positiveCondition);
// @ts-expect-error: A narrow check can't parse a wider input.
safeParse(positiveCondition, numberOrText);

const positiveResult = safeParse(check, numberOrText);
if (positiveResult.valid) {
  positiveResult.value.toFixed();
} else {
  // @ts-expect-error: Parse failure does not narrow the original value.
  numberOrText.toUpperCase();
}

const erasedCheck: (value: unknown) => boolean = check;
const erasedResult = safeParse(erasedCheck, numberOrText);
if (erasedResult.valid) {
  // @ts-expect-error: Assigning to a boolean function erases output evidence.
  erasedResult.value.toFixed();
}

function composeCheck<A, B extends A, C extends B>(
  first: Refinement<A, B> | Check<A, B>,
  second: Check<B, C>
): Check<A, C> {
  return and(first, second);
}
const isOne = (n: number): n is 1 => n === 1;
const checkedOne: Check<unknown, 1> = and(check, (n): n is 1 => {
  const numericInput: number = n;
  // @ts-expect-error: The condition is contextually typed as number.
  const textInput: string = n;
  return numericInput === 1;
});
const checkedOneResult: ParseResult<1> = safeParse(checkedOne, numberOrText);
const legacyOne: Predicate<1> = and<number, 1>(isNumberPrimitive, isOne);
void composeCheck;
void checkedOneResult;
const oneWithPositiveConstraint: Check<unknown, 1> = and(
  legacyOne,
  positiveCondition
);
void legacyOne;
void oneWithPositiveConstraint;

// it: composes a nested check with union evidence in a known input domain
declare const oneEvidence: Refine<number, 1> | Check<number, 1>;
const nestedCheck = and(and(isNumberPrimitive, positiveCondition), oneEvidence);
type NestedCheck = PublishedAssert<
  PublishedTypeEqual<typeof nestedCheck, Check<unknown, 1>>
>;
const nestedCheckPreserved: NestedCheck = true;
void nestedCheckPreserved;

function composeWiderCheck<A, B extends A, C>(
  first: Check<A, B>,
  second: Refinement<B | C, C> | Check<B | C, C>
): Check<A, B & C> {
  return and(first, second);
}
void composeWiderCheck;

// it: preserves prior evidence when a wider stage succeeds
const isOneOrText = (value: string | number): value is 1 | string =>
  value === 1 || typeof value === 'string';
const widerSecond: Check<unknown, 1> = and<unknown, 1, 1 | string>(
  checkedOne,
  isOneOrText
);
const widerSecondCheck: Check<unknown, 1> = and<unknown, 1, number>(
  checkedOne,
  positiveCondition
);
const isTwo = (value: number): value is 2 => value === 2;
const disjoint: Check<unknown, never> = and(checkedOne, isTwo);
declare const needsNever: Check<never, never>;
const stillImpossible: Check<unknown, never> = and(disjoint, needsNever);
void widerSecond;
void widerSecondCheck;
void stillImpossible;

// it: enforces the second stage's input even with explicit output types
declare const impossibleNumber: Check<number, never>;
declare const impossibleText: Refinement<string, never>;
const isStringOnly = (value: string): value is string =>
  typeof value === 'string';
// @ts-expect-error: A string precondition cannot supply numeric input.
and<unknown, string, never>(isString, impossibleNumber);
// @ts-expect-error: A numeric precondition cannot supply text input.
and<unknown, 1, never>(checkedOne, impossibleText);
// @ts-expect-error: A wider second stage must still accept the first output.
and<unknown, string, number>(isString, positiveCondition);
// @ts-expect-error: A known output cannot change the second stage's domain.
and<unknown, 1, string>(checkedOne, isStringOnly);
// @ts-expect-error: Exposing 1 requires evidence for 1 from an operand.
and<unknown, number, 1>(isNumberPrimitive, positiveCondition);
// @ts-expect-error: A successful check for 1 cannot pass 1 to a never input.
and(checkedOne, needsNever);

// it: rejects checks at APIs requiring guard or refinement evidence
// @ts-expect-error: The first stage of andAll must be a guard or refinement.
andAll(check);
// @ts-expect-error: Variadic andAll steps require refinements.
andAll(isNumberPrimitive, positiveCondition);
// @ts-expect-error: The tuple form requires refinements too.
andAll(isNumberPrimitive, [positiveCondition] as const);
// @ts-expect-error: or requires guard or refinement evidence.
or(check, isNumberPrimitive);
// @ts-expect-error: or also rejects a check as the second operand.
or(isNumberPrimitive, check);
// @ts-expect-error: not requires a guard or refinement.
not(check);
// @ts-expect-error: Standard Schema adaptation requires a guard.
toStandardSchema(check);

const andReturnTypePreserved: PublishedTypeEqual<
  ReturnType<typeof and>,
  Refinement<unknown, unknown>
> = true;
type LegacyAnd = <A, B extends A, C extends B>(
  precondition: Refinement<A, B>,
  condition: Refine<NoInfer<B>, C>
) => Refinement<A, C>;
const andParametersPreserved: PublishedTypeEqual<
  Parameters<typeof and>,
  Parameters<LegacyAnd>
> = true;
const parseReturnTypePreserved: PublishedTypeEqual<
  ReturnType<typeof safeParse>,
  ParseResult<unknown>
> = true;
const parseParametersPreserved: PublishedTypeEqual<
  Parameters<typeof safeParse>,
  [(value: unknown) => boolean, unknown]
> = true;
void andReturnTypePreserved;
void andParametersPreserved;
void parseReturnTypePreserved;
void parseParametersPreserved;

// it: exposes a check's successful type through the curried parse result
const parsePositive = safeParseWith(positiveNumber);
const positiveParserType: PublishedTypeEqual<
  typeof parsePositive,
  (value: unknown) => ParseResult<number>
> = true;
const curriedResult = parsePositive(numberOrText);
if (curriedResult.valid) {
  curriedResult.value.toFixed();
  // @ts-expect-error: The evidence belongs to the result value.
  numberOrText.toFixed();
} else {
  // @ts-expect-error: A failed check can still receive a number.
  numberOrText.toUpperCase();
  // @ts-expect-error: Only the successful result has a value.
  void curriedResult.value;
}
void positiveParserType;

// it: preserves restricted and union domains, even with contextual typing
const parsePositiveNumber = safeParseWith(positiveCondition);
const restrictedParserType: PublishedTypeEqual<
  typeof parsePositiveNumber,
  (value: number) => ParseResult<number>
> = true;
parsePositiveNumber(1);
// @ts-expect-error: The later call cannot widen the inferred domain.
safeParseWith(positiveCondition)(numberOrText);
// @ts-expect-error: A contextual parser type cannot widen the check's domain.
const acceptsUnknown: (value: unknown) => ParseResult<number> =
  safeParseWith(positiveCondition);
// @ts-expect-error: A number-only check does not accept unknown.
safeParseWith<unknown, number>(positiveCondition);

type ParseDomain = number | string | null;
type ParseOutput = 1 | 'one';
declare const unionCheck: Check<ParseDomain, ParseOutput>;
const parseUnion = safeParseWith(unionCheck);
const explicitParseUnion = safeParseWith<ParseDomain, ParseOutput>(unionCheck);
const unionParserType: PublishedTypeEqual<
  typeof parseUnion,
  (value: ParseDomain) => ParseResult<ParseOutput>
> = true;
const explicitParserType: PublishedTypeEqual<
  typeof explicitParseUnion,
  typeof parseUnion
> = true;
// @ts-expect-error: Boolean is outside the check's input domain.
parseUnion(false);
// @ts-expect-error: The check can also succeed for 'one'.
safeParseWith<ParseDomain, 1>(unionCheck);
void restrictedParserType;
void unionParserType;
void explicitParserType;

// it: retains evidence from nested and disjoint compositions
const parseNested = safeParseWith(nestedCheck);
const parseDisjoint = safeParseWith(disjoint);
const nestedParserType: PublishedTypeEqual<
  typeof parseNested,
  (value: unknown) => ParseResult<1>
> = true;
const disjointParserType: PublishedTypeEqual<
  typeof parseDisjoint,
  (value: unknown) => ParseResult<never>
> = true;
void nestedParserType;
void disjointParserType;

// it: preserves legacy calls and last-overload reflection
const parseLegacyGuard = safeParseWith<string>(isString);
const parseLegacyRefinement = safeParseWith(isOne);
const legacyGuardParserType: PublishedTypeEqual<
  typeof parseLegacyGuard,
  (value: unknown) => ParseResult<string>
> = true;
const legacyRefineParserType: PublishedTypeEqual<
  typeof parseLegacyRefinement,
  (value: number) => ParseResult<1>
> = true;
const curriedParametersPreserved: PublishedTypeEqual<
  Parameters<typeof safeParseWith>,
  [Refine<unknown, unknown>]
> = true;
const curriedReturnPreserved: PublishedTypeEqual<
  ReturnType<typeof safeParseWith>,
  (value: unknown) => ParseResult<unknown>
> = true;
void legacyGuardParserType;
void legacyRefineParserType;
void curriedParametersPreserved;
void curriedReturnPreserved;

// it: composes Compiler API refinements over a known input domain
const isCallWithIdentifierExpression = and(
  ts.isCallExpression,
  refineKey('expression', ts.isIdentifier)
);
declare const node: ts.Node;

if (isCallWithIdentifierExpression(node)) {
  const expression: ts.Identifier = node.expression;
  void expression;
}

// it: preserves a union produced by same-domain refinements
const isStringLike = oneOf(
  ts.isStringLiteral,
  ts.isNoSubstitutionTemplateLiteral
);
declare const nodes: readonly ts.Node[];
const strings = nodes.filter(isStringLike);
const stringLikeNodes: Array<
  ts.StringLiteral | ts.NoSubstitutionTemplateLiteral
> = strings;
void stringLikeNodes;

// it: reuses a child refinement in find and a visitor branch
const isIdentifierNamedJsxAttribute = and(
  ts.isJsxAttribute,
  refineKey('name', ts.isIdentifier)
);
declare const attributes: readonly ts.JsxAttributeLike[];
const attribute = attributes.find(isIdentifierNamedJsxAttribute);

if (attribute) {
  const name: ts.Identifier = attribute.name;
  void name;
}

function visit(current: ts.Node): void {
  if (isIdentifierNamedJsxAttribute(current)) {
    const name: ts.Identifier = current.name;
    void name;
  }

  ts.forEachChild(current, visit);
}

void visit;

// it: requires and refines an optional Compiler API child
const hasCallInitializer = refineDefinedKey('initializer', ts.isCallExpression);
declare const declaration: ts.VariableDeclaration;

if (hasCallInitializer(declaration)) {
  const initializer: ts.CallExpression = declaration.initializer;
  void initializer;
}

// it: composes optional, required, and indexed child refinements
const isBlockStartingWithReturn = and(
  ts.isBlock,
  refineKey('statements', refineIndex(0, ts.isReturnStatement))
);
const hasBodyStartingWithReturn = refineDefinedKey(
  'body',
  isBlockStartingWithReturn
);
declare const method: ts.MethodDeclaration;

if (hasBodyStartingWithReturn(method)) {
  const statement: ts.ReturnStatement = method.body.statements[0];
  void statement;
}

// it: rejects keys that may identify multiple runtime locations
declare const broadKey: string;
declare const unionKey: 'expression' | 'arguments';
declare const patternedKey: `child-${string}`;
declare const brandedNumberKey: number & { readonly brand: 'property-key' };

// it: keeps multi-value key helpers callable without over-narrowing
type Pair = { readonly left: number; readonly right: number };
declare const isPair: (value: unknown) => value is Pair;
declare const selectedPairKey: 'left' | 'right';
declare const selectedPairKeyTuple: readonly ['left'] | readonly ['right'];
const hasSelectedKey = hasKey(selectedPairKey);
const hasSelectedKeys = hasKeys(selectedPairKey);
const hasSelectedKeyTuple = hasKeys(...selectedPairKeyTuple);
const selectedKeyEqualsValue = equalsKey(selectedPairKey, 1);
const selectedValueEqualsOne = narrowKeyTo(isPair, selectedPairKey)(1);

declare let unknownValue: unknown;
if (hasSelectedKey(unknownValue)) {
  const objectValue: object = unknownValue;
  void objectValue;
  // @ts-expect-error: A union key does not prove that left exists.
  const left = unknownValue.left;
  void left;
}

if (hasSelectedKeys(unknownValue)) {
  // @ts-expect-error: A union argument checks one runtime key, not both.
  const right = unknownValue.right;
  void right;
}

if (hasSelectedKeyTuple(unknownValue)) {
  // @ts-expect-error: A tuple union supplies one runtime tuple, not every key.
  const left = unknownValue.left;
  void left;
}

if (selectedKeyEqualsValue(unknownValue)) {
  // @ts-expect-error: Equality at one selected key does not narrow left.
  const left = unknownValue.left;
  void left;
}

if (selectedValueEqualsOne(unknownValue)) {
  const pair: Pair = unknownValue;
  void pair;
  // @ts-expect-error: Neither property is known to equal the target literal.
  const left: 1 = unknownValue.left;
  void left;
}

// @ts-expect-error: A broad string does not identify one property.
refineKey(broadKey, ts.isIdentifier);
// @ts-expect-error: A key union does not identify one property.
refineKey(unionKey, ts.isIdentifier);
// @ts-expect-error: A template-literal pattern does not identify one property.
refineDefinedKey(patternedKey, ts.isIdentifier);
// @ts-expect-error: A branded number may identify multiple properties.
refineKey(brandedNumberKey, ts.isIdentifier);

// it: rejects indices that do not identify one array element
declare const dynamicIndex: number;
declare const unionIndex: 0 | 1;

// @ts-expect-error: A dynamic number does not identify one array element.
refineIndex(dynamicIndex, ts.isIdentifier);
// @ts-expect-error: An index union does not identify one array element.
refineIndex(unionIndex, ts.isIdentifier);
// @ts-expect-error: Negative numbers are not array indices.
refineIndex(-1, ts.isIdentifier);
// @ts-expect-error: Fractional numbers are not array indices.
refineIndex(0.5, ts.isIdentifier);

// it: preserves optional prototype-associated fields in published declarations
const prototypeStruct = struct({
  toString: optionalKey(isString),
  valueOf: optionalKey(isString)
});
declare const prototypeInput: unknown;
if (prototypeStruct(prototypeInput)) {
  const value: string | undefined = prototypeInput.toString;
  prototypeInput.toString?.toUpperCase();
  void value;
}

// it: accepts constructors with typed parameters and infers the instance type
class User {
  constructor(public name: string) {}
}
const isUser = isInstanceOf(User);
declare const userInput: unknown;
if (isUser(userInput)) {
  const user: User = userInput;
  const userName: string = userInput.name;
  void user;
  void userName;
}
