import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.tupleOf);

const sample = `import { tupleOf, isString, isNumber } from 'is-kit';

// Use varargs with tupleOf for best inference
const isPair = tupleOf(isString, isNumber);
isPair(['x', 1]); // true
isPair(['x']); // false`;

export default function TupleOfPage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.tupleOf}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>tupleOf</Heading>
          <Paragraph>
            Guard for fixed-length tuples with per-index guards.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>Behavior details</Heading>
          <Paragraph>
            The input must be a real array (<code>Array.isArray</code> check).
            Array-like objects, strings, null, and undefined are rejected.
          </Paragraph>
        </Stack>
        <CodeBlock
          code={`import { tupleOf, isString, isNumber, isUndefined } from 'is-kit';

const isPair = tupleOf(isString, isNumber);

// Rejected: not an array
isPair('ab'); // false
isPair({ 0: 'x', 1: 1, length: 2 }); // false
isPair(null); // false

// Rejected: length mismatch (no guard invoked)
isPair(['x']); // false
isPair(['x', 1, 'extra']); // false

// Sparse array with no inherited value: hole reads as undefined
isPair([, 1]); // false (hole becomes undefined, isString(undefined) fails)

// Hole with no inherited value accepted when guard accepts undefined
tupleOf(isUndefined, isNumber)([, 1]); // true

// Empty tuple accepts only empty array
tupleOf()([]); // true
tupleOf()([1]); // false`}
          language='ts'
        />
        <Paragraph>
          Length is checked first; on mismatch, no element guards run. Guards
          execute in index order and short-circuit at the first failure.
        </Paragraph>
        <Paragraph>
          A hole with no inherited value reads as <code>undefined</code>. If the
          prototype chain provides a value at that index, indexed access returns
          and validates that inherited value; collection guards do not require
          own elements. This differs from <code>refineIndex</code>, which
          requires an own element.
        </Paragraph>
        <Paragraph>
          Like <code>arrayOf</code>, validation preserves input identity and
          reads each visited index once. Length is checked once up front; unlike{' '}
          <code>arrayOf</code>, later length changes do not add or remove
          iteration steps, though shrinking can make later index reads see{' '}
          <code>undefined</code>. Unstable index getters and mid-pass mutation
          of earlier indexes are not rechecked, and later assignments remain
          ordinary JavaScript mutability.
        </Paragraph>
      </Stack>
    </ApiReferenceLayout>
  );
}
