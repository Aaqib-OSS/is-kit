import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.setOf);

const sample = `import { setOf, isString } from 'is-kit';

const isStringSet = setOf(isString);
isStringSet(new Set(['a', 'b'])); // true
isStringSet(new Set(['a', 1])); // false`;

const sampleEvaluation = `import { setOf, isString } from 'is-kit';

// Values are checked in Set iteration order, and checking stops at the
// first value that fails the guard — later values are never evaluated.
const isStringSet = setOf(isString);
isStringSet(new Set(['a', 1, 'b'])); // false — 'b' is never checked

// An empty set passes because there is nothing to check.
isStringSet(new Set()); // true`;

const sampleOverriddenIterator = `import { setOf, isString } from 'is-kit';

// Overriding instance iteration methods does not bypass validation.
const spoofed = new Set<unknown>(['a', 1]);
Object.defineProperty(spoofed, Symbol.iterator, {
  value: function* () {
    yield 'a';
  },
});
Object.defineProperty(spoofed, 'values', {
  value: function* () {
    yield 'a';
  },
});

setOf(isString)(spoofed); // false — intrinsic values are still checked`;

export default function SetOfPage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.setOf}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>setOf</Heading>
          <Paragraph>
            Guard for sets where every value must satisfy the provided guard.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Evaluation order and short-circuiting</Heading>
          <Paragraph>
            Values are evaluated in Set iteration order, and evaluation stops
            after the first value that fails the guard — later values are not
            evaluated. An empty set passes because there is nothing to check.
          </Paragraph>
          <Paragraph>
            If the value guard returns <code>false</code>, <code>setOf</code>{' '}
            returns <code>false</code>. If it throws, validation stops and the
            exception propagates unchanged to the caller.
          </Paragraph>
        </Stack>
        <CodeBlock code={sampleEvaluation} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Overridden instance iterators</Heading>
          <Paragraph>
            <code>setOf</code> iterates values using intrinsic <code>Set</code>{' '}
            iteration rather than instance-overridden iteration methods such as{' '}
            <code>Symbol.iterator</code> or <code>values</code>. Overriding
            those methods on a <code>Set</code> instance does not hide invalid
            values from validation. Note that this describes instance-level
            overrides and does not protect against modifications to global
            built-ins or prototypes.
          </Paragraph>
        </Stack>
        <CodeBlock code={sampleOverriddenIterator} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
