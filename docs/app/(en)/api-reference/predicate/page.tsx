import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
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

const sample = `import { predicateToRefine, and, isNumber } from 'is-kit';

const isPositive = predicateToRefine<number>((n) => n > 0);
const isPositiveNumber = and(isNumber, isPositive);
isPositiveNumber(3); // true

const isEvenBool = (n: number) => n % 2 === 0;
const isEvenRefine = predicateToRefine<number>(isEvenBool);

const isEvenNumber = and(isNumber, isEvenRefine);
isEvenNumber(3); // false
isEvenNumber(4); // true`;

const sampleTrueRefinement = `import { and, isNumber } from 'is-kit';

// True refinement (branded type) — the type actually narrows
type Positive = number & { readonly __brand: 'Positive' };

const isPositive = (n: number): n is Positive => n > 0;

const isPositiveNumber = and(isNumber, isPositive);
// (x: unknown) => x is Positive

function sqrtOfPositive(n: Positive): number { return Math.sqrt(n); }

const maybeNumber: unknown = 9;
if (isPositiveNumber(maybeNumber)) {
  sqrtOfPositive(maybeNumber); // OK — narrowed to Positive
}`;

export default function PredicatePage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.predicate}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>predicate</Heading>
          <Paragraph>
            Compose boolean conditions with type evidence from guards.
          </Paragraph>
        </Stack>
      </Stack>
      <Stack variant='section' gap='md'>
        <Heading variant='h2'>Success-oriented checks</Heading>
        <Paragraph>
          Use <code>constraint</code> for a condition on values of a known type.
          It returns a boolean <code>Check&lt;A, A&gt;</code> with the
          callback&apos;s input type as its successful output bound. A type
          predicate makes a claim about both success and failure. Calling a
          check leaves the original input type intact on both branches, since a
          value of the successful type may fail the condition.
        </Paragraph>
        <Paragraph>
          At runtime, a check is indistinguishable from an ordinary boolean
          function. Its output marker exists only in TypeScript, and{' '}
          <code>constraint</code> returns the original function.
        </Paragraph>
        <CodeBlock code={checkSample} language='ts' />
        <Paragraph>
          Binary <code>and</code> composes checks with guards, refinements, or
          other checks. <code>safeParse</code> and <code>safeParseWith</code>{' '}
          expose the successful type through <code>result.value</code>. APIs
          such as <code>andAll</code>, <code>or</code>, <code>not</code>, and{' '}
          <code>toStandardSchema</code> require guards or refinements. A
          composed check relies on the success claims of upstream guards and
          caller-defined refinements. Those claims still need to match what the
          callbacks verify.
        </Paragraph>
        <Paragraph>
          TypeScript can emit a declaration for a check decorated by a generic
          helper such as <code>Object.assign</code>. If your build uses{' '}
          <code>isolatedDeclarations</code>, annotate the export explicitly with
          its check type and metadata, for example{' '}
          <code>{'Check<unknown, number> & { label: string }'}</code>.
        </Paragraph>
      </Stack>
      <Stack variant='section' gap='md'>
        <Heading variant='h2'>Predicate refinements</Heading>
        <CodeBlock code={sample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>True refinement (brand) example</Heading>
          <Paragraph className='text-muted-foreground'>
            When you want the type to actually narrow, define a true refinement
            on your side (e.g., a branded type) and compose it with and().
          </Paragraph>
        </Stack>
        <CodeBlock code={sampleTrueRefinement} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
