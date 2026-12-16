import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.arrayOf);

const sample = `import { arrayOf, nonEmptyArrayOf, isString } from 'is-kit';

const isStringArray = arrayOf(isString);
isStringArray(['a', 'b']); // true
isStringArray(['a', 1]); // false

const isNonEmptyStringArray = nonEmptyArrayOf(isString);
isNonEmptyStringArray([]); // false
isNonEmptyStringArray(['a']); // true`;

const sampleEvaluation = `import {
  arrayOf,
  nonEmptyArrayOf,
  isString,
  isUndefined,
  oneOf
} from 'is-kit';

// Elements are checked in index order, and checking stops at the first failure.
const isStringArray = arrayOf(isString);
isStringArray(['a', 1, 'b']); // false — 'b' is never checked

// With no inherited value, a sparse hole is read as 'undefined'.
const sparse = ['a', , 'c'];
isStringArray(sparse); // false — the hole reads as 'undefined'

const isStringOrUndefinedArray = arrayOf(oneOf(isString, isUndefined));
isStringOrUndefinedArray(sparse); // true — the guard accepts 'undefined'

// An empty array passes 'arrayOf' but fails 'nonEmptyArrayOf'.
isStringArray([]); // true
nonEmptyArrayOf(isString)([]); // false`;

export default function ArrayOfPage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.arrayOf}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>arrayOf</Heading>
          <Paragraph>
            Guard for homogeneous arrays with an element guard. Use{' '}
            <code>nonEmptyArrayOf(...)</code> when empty arrays should fail.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Evaluation order and sparse arrays</Heading>
          <Paragraph>
            Elements are checked in index order, and checking stops after the
            first element that fails the guard — later elements are never
            evaluated. Array elements are validated through indexed property
            access. A sparse hole reads as <code>undefined</code> when no
            inherited value exists. If the prototype chain provides a value at
            that index, that inherited value is validated instead; collection
            guards do not require own elements. This differs from{' '}
            <code>refineIndex</code>, which requires an own element. An empty
            array passes <code>arrayOf</code> because there is nothing to check;
            use <code>nonEmptyArrayOf</code> when an empty array should fail.
          </Paragraph>
          <Paragraph>
            <code>arrayOf</code> returns a boolean after reading visited indexes
            during the call. It does not clone or freeze the array. Prefer plain
            arrays: effectful index accessors or Proxies that keep expanding{' '}
            <code>length</code> are outside the ordinary-data contract.{' '}
            <code>tupleOf</code> checks length once before reading elements.
          </Paragraph>
        </Stack>
        <CodeBlock code={sampleEvaluation} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
