import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { GuideTable } from '@/components/guides/guide-table';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { TextLink } from '@/components/ui/text-link';
import { GUIDE_PATHS } from '@/constants/guides';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.predicate);

const checkSample = `import { and, constraint, isNumberPrimitive, safeParse } from 'is-kit';

const positive = and(isNumberPrimitive, constraint((n: number) => n > 0));
const positiveFinite = and(
  positive,
  constraint((n: number) => Number.isFinite(n))
);

function describe(input: number | string) {
  const result = safeParse(positive, input);
  if (result.valid) return result.value.toFixed();
  return typeof input === 'string' ? input.toUpperCase() : 'Not positive';
}

describe(-1); // 'Not positive'
safeParse(positive, Infinity); // { valid: true, value: Infinity }
safeParse(positiveFinite, Infinity); // { valid: false }`;

const refinementSample = `import type { Refinement } from 'is-kit';

type State = { status: 'ready'; data: string } | { status: 'loading' };
type Ready = Extract<State, { status: 'ready' }>;

const isReady: Refinement<State, Ready> = (state): state is Ready =>
  state.status === 'ready';`;

const overloadSample = `import { and, constraint, isNumberPrimitive, type Refinement } from 'is-kit';

function isOneOrOther(value: number): value is 1;
function isOneOrOther(value: unknown): value is 1 | 'other';
function isOneOrOther(value: unknown): value is 1 | 'other' {
  return value === 1 || value === 'other';
}

const positive = and(isNumberPrimitive, constraint((n: number) => n > 0));
const broad = and(positive, isOneOrOther); // Check<unknown, number>
const numeric: Refinement<number, 1> = isOneOrOther;
const onlyOne = and(positive, numeric); // Check<unknown, 1>`;

const declarationSample = `import { and, constraint, isNumberPrimitive, type Check } from 'is-kit';

function withLabel<F extends object>(fn: F, label: string) {
  return Object.assign(fn, { label });
}

const positive = and(isNumberPrimitive, constraint((n: number) => n > 0));
export const labeledPositive: Check<unknown, number> & { label: string } =
  withLabel(positive, 'positive');`;

const primitiveNarrowingSample = `import { isNumberPrimitive } from 'is-kit';

function describe(input: number | string) {
  if (isNumberPrimitive(input)) return input.toFixed(); // number
  return input.toUpperCase(); // string
}`;

const legacyNarrowingSample = `import { isPositive } from 'is-kit';

function inspect(input: number | string) {
  if (isPositive(input)) {
    // Declared number; accepted values are finite and positive.
    return input;
  }
  // Declared string, but -1 also reaches this branch at runtime.
  return input;
}
inspect(-1);`;

const checkNarrowingSample = `import { and, constraint, isNumberPrimitive, safeParse } from 'is-kit';

const positive = and(isNumberPrimitive, constraint((n: number) => Number.isFinite(n) && n > 0));
function describe(input: number | string) {
  if (positive(input)) {
    // input remains number | string
  } else {
    // input remains number | string
  }
  const result = safeParse(positive, input);
  if (result.valid) return result.value.toFixed(); // result.value is number
  return typeof input === 'string' ? input.toUpperCase() : 'Not positive';
}
const values: (number | string)[] = [1, -1, 'text'];
const numbers = values.filter(isNumberPrimitive); // number[]
const positives = values.filter(positive); // (number | string)[]`;

export default function PredicatePage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.predicate}>
      <Stack variant='section' gap='md'>
        <Heading variant='h1'>predicate</Heading>
        <Paragraph>
          Use a Guard to validate unknown input and a Refinement to narrow a
          known input domain. Use a Check for a runtime constraint that can
          reject values of the successful type. See the{' '}
          <TextLink href={`${GUIDE_PATHS.bestPractices}#value-constraints`}>
            value constraints and migration guide
          </TextLink>
          . See the{' '}
          <TextLink href='#narrowing-reference'>narrowing reference</TextLink>{' '}
          for branch behavior.
        </Paragraph>
      </Stack>
      <Stack variant='section' gap='md' id='narrowing-reference'>
        <Heading variant='h2'>Narrowing reference</Heading>
        <Paragraph>
          Guard&lt;T&gt; and Predicate&lt;T&gt; take unknown; Refine&lt;A, B&gt;
          and Refinement&lt;A, B&gt; start within A. On failure TypeScript may
          eliminate assignable union members, but this is not exact set
          subtraction; unknown generally remains unknown. A successful type does
          not express every runtime restriction.
        </Paragraph>
        <GuideTable
          columns={[
            'Family',
            'Declared true branch',
            'Declared false branch',
            'Runtime guarantees and limits'
          ]}
          rows={[
            {
              key: 'Primitive and nullish discriminators',
              cells: [
                <TextLink href={API_REFERENCE_PATHS.primitive}>
                  Primitive and nullish discriminators
                </TextLink>,
                'number, string, nullish, or NonNullable<T> for isNotNil',
                'Assignable union members may be eliminated',
                'isNumberPrimitive accepts all numbers, including NaN and infinities; isNil and isNotNil discriminate nullish values.'
              ]
            },
            {
              key: 'Custom predicates and adapters',
              cells: [
                <>
                  <TextLink href={API_REFERENCE_PATHS.define}>define</TextLink>,{' '}
                  <TextLink href={API_REFERENCE_PATHS.logic}>guardIn</TextLink>{' '}
                  and{' '}
                  <TextLink href='#predicate-to-refine'>
                    predicateToRefine
                  </TextLink>
                </>,
                'The authored target type',
                'May eliminate assignable members',
                'The author owns the two-sided contract. define, guardIn, and predicateToRefine do not prove or repair it; predicateToRefine<A> declares Refine<A, A>; an arbitrary rejecting constraint violates that two-sided contract.'
              ]
            },
            {
              key: 'Legacy numeric subsets and Date',
              cells: [
                <>
                  <TextLink href={API_REFERENCE_PATHS.primitive}>
                    Legacy numeric subsets
                  </TextLink>{' '}
                  and{' '}
                  <TextLink href={API_REFERENCE_PATHS.object}>Date</TextLink>
                </>,
                'number or Date',
                'May exclude that type',
                'A rejected negative or non-finite number remains a number; an invalid Date remains a Date. See the primitive API for numeric subsets.'
              ]
            },
            {
              key: 'Objects and properties',
              cells: [
                <>
                  <TextLink href={API_REFERENCE_PATHS.object}>Objects</TextLink>{' '}
                  and{' '}
                  <TextLink href={API_REFERENCE_PATHS.key}>properties</TextLink>
                </>,
                'The declared object or property type',
                'May exclude assignable members',
                'Structural types do not encode runtime brands, own-key policies, or defined own-index checks. Property checks inherit child predicate limits.'
              ]
            },
            {
              key: 'Structs and collections',
              cells: [
                <>
                  <TextLink href={API_REFERENCE_PATHS.struct}>struct</TextLink>,{' '}
                  <TextLink href={API_REFERENCE_PATHS.typedStruct}>
                    typedStruct
                  </TextLink>{' '}
                  and{' '}
                  <TextLink href={API_REFERENCE_PATHS.arrayOf}>
                    collections
                  </TextLink>
                </>,
                'The inferred shape or collection',
                'May exclude assignable members',
                'Child contracts matter. Exact struct rejects extra own enumerable string keys only; symbol and non-enumerable extras are outside that check. A rejected value can still fit the structural type. Values are not cloned or frozen.'
              ]
            },
            {
              key: 'equals and oneOfValues',
              cells: [
                <>
                  <TextLink href={API_REFERENCE_PATHS.equals}>equals</TextLink>{' '}
                  and{' '}
                  <TextLink href={API_REFERENCE_PATHS.oneOfValues}>
                    oneOfValues
                  </TextLink>
                </>,
                'Target or value union',
                'May exclude assignable members',
                'Object.is uses identity for objects and distinguishes signed zero; TypeScript represents both zeros as 0 and NaN as number. Widened targets or collections can promise more than the runtime accepts.'
              ]
            },
            {
              key: 'equalsBy and equalsKey',
              cells: [
                <TextLink href={API_REFERENCE_PATHS.equals}>
                  equalsBy and equalsKey
                </TextLink>,
                'Base guard type; checked singleton property for equalsKey',
                'May exclude assignable members',
                'equalsBy projection mismatch does not exclude the base type. Broad or union keys in equalsKey promise only object; own-key and equality policies are runtime restrictions.'
              ]
            },
            {
              key: 'Nullish wrappers',
              cells: [
                <TextLink href={API_REFERENCE_PATHS.nullish}>
                  Nullish wrappers
                </TextLink>,
                'Underlying type with null or undefined added or removed',
                'May exclude assignable members',
                'Wrappers add or remove null or undefined and inherit the underlying predicate limits.'
              ]
            },
            {
              key: 'Predicate composition',
              cells: [
                <TextLink href={API_REFERENCE_PATHS.logic}>
                  Predicate composition
                </TextLink>,
                'Combined declared types',
                'May exclude assignable members',
                'and, andAll, or, oneOf and not do not repair operand contracts; not negates a predicate and inherits operand limitations.'
              ]
            },
            {
              key: 'Check and constraint',
              cells: [
                <TextLink href={API_REFERENCE_PATHS.predicate}>
                  Check and constraint
                </TextLink>,
                'No narrowing of the original input',
                'No narrowing of the original input',
                'Check-aware and preserves separate success evidence for safeParse and safeParseWith.'
              ]
            }
          ]}
        />
        <Paragraph>The primitive discriminator covers both branches:</Paragraph>
        <CodeBlock code={primitiveNarrowingSample} language='ts' />
        <Paragraph>
          In v1, legacy subset predicates can exclude too much in the false
          branch:
        </Paragraph>
        <CodeBlock code={legacyNarrowingSample} language='ts' />
        <Paragraph>
          Use a Check for a value constraint. Direct calls narrow neither
          branch; parser success provides evidence in result.value, not in the
          original input, and failure does not identify a complement. Native
          filter accepts a Check as a boolean callback without narrowing its
          element type; an honest Guard can narrow.
        </Paragraph>
        <CodeBlock code={checkNarrowingSample} language='ts' />
        <Paragraph>
          and, safeParse and safeParseWith accept Checks. andAll, or, not,
          oneOf, guard collections such as struct and arrayOf, guardIn, nullish
          wrappers, assert, toStandardSchema and safeJsonParse require
          appropriate type predicates. An assertion narrows after normal return
          and throws on failure, inheriting its guard contract. See the{' '}
          <TextLink href={`${GUIDE_PATHS.bestPractices}#value-constraints`}>
            migration guide
          </TextLink>
          , the{' '}
          <TextLink href='#predicate-to-refine'>
            predicateToRefine guidance
          </TextLink>
          , and{' '}
          <TextLink href='https://github.com/necoz-oss/is-kit/issues/591'>
            v2 review
          </TextLink>
          .
        </Paragraph>
      </Stack>
      <Stack variant='section' gap='md'>
        <Heading variant='h2'>constraint and Check</Heading>
        <Paragraph>
          <code>constraint</code> returns the original boolean callback as a{' '}
          <code>Check&lt;A, A&gt;</code>, where <code>A</code> is the
          callback&apos;s input domain. A direct call leaves the input type
          intact in both branches. Compose with{' '}
          <TextLink href={API_REFERENCE_PATHS.logic}>and</TextLink> and read the
          successful value from{' '}
          <TextLink href={API_REFERENCE_PATHS.parse}>
            safeParse or safeParseWith
          </TextLink>
          . All three support Checks. <code>andAll</code>, <code>or</code>,{' '}
          <code>not</code>, <code>struct</code>, <code>arrayOf</code>, and{' '}
          <code>toStandardSchema</code> require type predicates. Apply value
          constraints separately after validating a shape or collection.
        </Paragraph>
        <CodeBlock code={checkSample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Heading variant='h2' id='predicate-to-refine'>
          predicateToRefine
        </Heading>
        <Paragraph>
          <code>predicateToRefine&lt;A&gt;(fn)</code> exposes a callback over{' '}
          <code>A</code> as a <code>Refinement&lt;A, A&gt;</code>. Use it only
          when the callback satisfies the full two-sided contract. Within{' '}
          <code>A</code>, every value already has type <code>A</code>, so
          returning false for any of those values violates the contract. For a
          narrower subtype, such as a variant of a discriminated union, write a
          Refinement that identifies exactly that subtype.
        </Paragraph>
        <CodeBlock code={refinementSample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Heading variant='h2'>Preserve Check evidence</Heading>
        <Paragraph>
          If an inline constraint parameter is inferred as <code>unknown</code>,
          annotate it with its input type, such as{' '}
          <code>constraint((n: number) =&gt; n &gt; 0)</code>. For an overloaded
          callback, select one signature with a typed wrapper or a function
          variable before passing it to <code>constraint</code>. When an
          overloaded second refinement makes <code>and</code> infer broader
          evidence than expected, select the intended signature with a typed{' '}
          <code>Refinement</code> variable.
        </Paragraph>
        <CodeBlock code={overloadSample} language='ts' />
        <Paragraph>
          Keep the inferred Check type or annotate it as{' '}
          <code>Check&lt;A, B&gt;</code>. A plain{' '}
          <code>(value: A) =&gt; boolean</code> annotation erases successful
          evidence. To add metadata, decorate the original validator with{' '}
          <code>{"Object.assign(positive, { label: 'positive' })"}</code>. This
          preserves the validating callable. With{' '}
          <code>isolatedDeclarations</code>, explicitly annotate an exported
          decorator result and give an exported helper a return type.
        </Paragraph>
        <CodeBlock code={declarationSample} language='ts' />
        <Paragraph>
          Check evidence exists only in TypeScript. The private unique symbol
          prevents ordinary direct assignment of a plain boolean callback to a
          Check. Structural typing still allows object spread to preserve the
          phantom property type while dropping the original call signature.
        </Paragraph>
        <Paragraph>
          Transferring that evidence to a different callable is unsupported. In
          the{' '}
          <TextLink href='https://github.com/necoz-oss/is-kit/blob/52eb7732b123f7a3ed2b143ffe0d693558477948/research/v1.18.0-final-release/phantom-metadata.ts'>
            reproduction
          </TextLink>
          , <code>{'Object.assign(ordinary, { ...positive })'}</code> attaches
          numeric evidence to a function that always returns true. TypeScript
          infers <code>ParseResult&lt;number&gt;</code> for{' '}
          <code>safeParse</code>, even though the runtime result succeeds with
          the input string.
        </Paragraph>
      </Stack>
      <Stack variant='section' gap='md' id='callable-compatibility'>
        <Heading variant='h2'>Callable compatibility</Heading>
        <Paragraph>
          The compatibility policy prioritizes direct calls, composition,
          re-exports, and forwarding the actual exported functions. For custom
          adapters, mocks, or dependency injection, define an application-owned
          interface for the capabilities you use. Avoid independently
          implementing substitutes for the full exported callable types.
        </Paragraph>
        <Paragraph>
          Existing Guard-only substitutes for <code>and</code> and{' '}
          <code>safeParseWith</code> may be unassignable to the expanded
          callable types. The <code>safeParse</code> substitution soundness gap
          also remains open. TypeScript can accept an independently supplied
          implementation whose successful result contains a string where the
          Check overload promises a number. is-kit&apos;s own parser returns the
          original value on success. The callable compatibility break remains an
          acknowledged strict SemVer exception for v1.18.0. Documenting these
          limits does not resolve the remaining substitution soundness gap. See
          the{' '}
          <TextLink href='https://github.com/necoz-oss/is-kit/issues/562#issuecomment-7674238400'>
            maintainer decision in #562
          </TextLink>
          .
        </Paragraph>
      </Stack>
    </ApiReferenceLayout>
  );
}
