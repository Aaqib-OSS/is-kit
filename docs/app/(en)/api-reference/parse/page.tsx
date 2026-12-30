import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { TextLink } from '@/components/ui/text-link';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.parse);

const sample = `import { safeJsonParse, safeParse, typedStruct, isString } from 'is-kit';

const parseResult1 = safeParse(isString, 'ok');
if (parseResult1.valid) {
  parseResult1.value; // string
}

type User = { id: string; name: string };
const isUser = typedStruct<User>()({ id: isString, name: isString });
const userResult = safeJsonParse('{"id":"1","name":"Ada"}', isUser);
// JSON is decoded to unknown, then validated without coercion.`;

const checkSample = `import { and, constraint, isNumberPrimitive, safeParseWith } from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((value: number) => value > 0)
);
const parsePositive = safeParseWith(positive);

function describe(input: number | string) {
  const result = parsePositive(input);
  if (result.valid) {
    return result.value.toFixed(2); // result.value is number
  }
  return String(input); // input is still number | string
}`;

const unionSample = `import { and, constraint, isNumberPrimitive, isString, safeParse, safeParseWith } from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((value: number) => value > 0)
);
const nonempty = and(isString, constraint((value: string) => value.length > 0));

function parseSelected(wantNumber: boolean, input: unknown) {
  const selected = wantNumber ? positive : nonempty;
  return safeParse(selected, input); // ParseResult<number | string>
}

function makeParser(wantNumber: boolean) {
  const selected = wantNumber ? positive : isString;
  return safeParseWith(selected); // (input: unknown) => ParseResult<number | string>
}

function parseWithinSharedDomain(useNumericCheck: boolean, input: number) {
  const selected = useNumericCheck
    ? constraint((value: number) => value > 0)
    : constraint((value: number | string) => value !== '');
  return safeParse(selected, input); // ParseResult<number>
}`;

const errorBoundarySample = `// Malformed JSON: JSON.parse fails, the error is caught.
safeJsonParse('{"broken":', isUser);
// { valid: false }

// Valid JSON that fails the guard (id is not coerced to a string).
safeJsonParse('{"id": 123, "name": "Ada"}', isUser);
// { valid: false }

// Exceptions thrown by the guard itself are not caught.
safeJsonParse('"hello"', (value): value is string => {
  throw new Error('guard failed');
});
// throws Error('guard failed')`;

const jsonCheckSample = `import {
  constraint,
  isNumberPrimitive,
  safeJsonParse,
  safeParse,
} from 'is-kit';

const positive = constraint((value: number) => value > 0);

function parsePositiveJson(input: string) {
  const decoded = safeJsonParse(input, isNumberPrimitive);
  if (!decoded.valid) return decoded;

  return safeParse(positive, decoded.value);
}

parsePositiveJson('42'); // { valid: true, value: 42 }
parsePositiveJson('-1'); // { valid: false } (constraint failure)
parsePositiveJson('"42"'); // { valid: false } (type mismatch, no coercion)
parsePositiveJson('{'); // { valid: false } (malformed JSON)`;

export default function ParsePage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.parse}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>parse</Heading>
          <Paragraph>
            Runtime-safe validation helpers returning tagged results.
            safeJsonParse decodes JSON text to unknown before applying a guard.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Parse with a Check</Heading>
          <Paragraph>
            With a <code>Check&lt;A, B&gt;</code>, <code>safeParse</code>{' '}
            validates one input of type <code>A</code> and{' '}
            <code>safeParseWith</code> builds a reusable parser that accepts{' '}
            <code>A</code>. When <code>result.valid</code> is true,{' '}
            <code>result.value</code> has type <code>B</code>. The value is the
            original input, without transformation or coercion.
          </Paragraph>
          <Paragraph>
            Forward the actual <code>safeParse</code> and{' '}
            <code>safeParseWith</code> exports. Independently implementing their
            complete overloaded callable types is unsupported. For custom
            adapters, mocks, or dependency injection, define an
            application-owned interface for the operations you use. Guard-only
            substitutes for <code>safeParseWith</code> may be unassignable to
            the expanded callable type. TypeScript can still accept an
            independently supplied <code>safeParse</code> implementation whose
            successful Check result does not match the promised type.
            is-kit&apos;s own parser returns the original accepted value. This
            guidance does not resolve that remaining substitution limitation.
            See{' '}
            <TextLink
              href={`${API_REFERENCE_PATHS.predicate}#callable-compatibility`}
            >
              callable compatibility
            </TextLink>
            .
          </Paragraph>
        </Stack>
        <CodeBlock code={checkSample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Parse with validator unions</Heading>
          <Paragraph>
            When a validator is chosen at runtime, both helpers support
            compatible unions that contain a Check. The input must be accepted
            by every alternative, so the input domain is their intersection.
            Successful evidence is the union of the alternatives&apos;
            successful types, restricted to that shared domain. In the last
            example both alternatives accept numbers, and only one accepts
            strings, so the shared input and the successful value are both typed
            as <code>number</code>.
          </Paragraph>
        </Stack>
        <CodeBlock code={unionSample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Validation errors</Heading>
          <Paragraph>
            <code>safeParse</code> and the parser returned by{' '}
            <code>safeParseWith</code> turn the validator&apos;s boolean result
            into a tagged result. Returning <code>false</code> produces{' '}
            <code>{'{ valid: false }'}</code>, and returning <code>true</code>{' '}
            produces <code>{'{ valid: true, value }'}</code>.
          </Paragraph>
          <Paragraph>
            If the validator throws an <code>Error</code> or any other value,
            the thrown value propagates directly to the caller.
          </Paragraph>
        </Stack>
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>safeJsonParse error boundaries</Heading>
          <Paragraph>
            Only JSON decoding errors are caught. Malformed JSON text that
            JSON.parse rejects returns {'{ valid: false }'}. Successfully
            decoded JSON that does not satisfy the guard also returns{' '}
            {'{ valid: false }'}. Decoded values are never coerced: a number is
            not turned into a string to satisfy the guard.
          </Paragraph>
          <Paragraph>
            The guard is called outside the decoding try/catch, so an exception
            thrown by the supplied guard is not converted to{' '}
            {'{ valid: false }'}; it propagates to the caller. Wrap the call in
            your own try/catch only if your guard can throw.
          </Paragraph>
          <Paragraph>
            Because decoding uses native <code>JSON.parse</code> before the
            guard runs, numeric literals are converted to IEEE 754{' '}
            <code>number</code> values first. Integers outside{' '}
            <code>Number.MIN_SAFE_INTEGER</code>..
            <code>Number.MAX_SAFE_INTEGER</code> can lose precision before any
            guard (including <code>isSafeInteger</code>) can inspect them; use
            JSON strings for large IDs or exact monetary values.
          </Paragraph>
        </Stack>
        <CodeBlock code={errorBoundarySample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Validate JSON with a Check</Heading>
          <Paragraph>
            <code>safeJsonParse</code> accepts a type predicate (Guard), not a{' '}
            <code>Check</code>. To enforce a value constraint on decoded JSON,
            decode and validate the type with <code>safeJsonParse</code> first,
            then apply the <code>Check</code> separately with{' '}
            <code>safeParse</code> (or <code>safeParseWith</code>).
          </Paragraph>
          <Paragraph>
            Malformed JSON, a decoded value that fails the Guard (without
            coercion), and a correctly typed value that fails the{' '}
            <code>Check</code> all return <code>{'{ valid: false }'}</code>.
            Exceptions thrown by either validator still propagate to the caller.
          </Paragraph>
        </Stack>
        <CodeBlock code={jsonCheckSample} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
