import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { TextLink } from '@/components/ui/text-link';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.primitive);

const sample = `import {
  isString,
  isNumber,
  isNumberPrimitive,
  isFiniteNumber,
  isInteger,
  isSafeInteger,
  isPositive,
  isNegative,
  isZero,
  isNaN,
  isInfiniteNumber,
  isBoolean,
  isUndefined,
  isNull,
  isNil,
  isNotNil,
  isBigInt,
  isSymbol,
  isPrimitive,
} from 'is-kit';

isString('a'); // true
isNumber(123); // true
isBoolean(false); // true
isUndefined(undefined); // true
isNull(null); // true
isNil(undefined); // true
isNil(null); // true
isNil(0); // false
isNotNil('value'); // true
isNotNil(null); // false
isBigInt(10n); // true
isSymbol(Symbol('x')); // true

// Check any JavaScript primitive in one go
isPrimitive('x'); // true
isPrimitive(123); // true
isPrimitive(NaN); // true (use isNumber for finite only)
isPrimitive({}); // false

// Numeric helpers
isNumberPrimitive(NaN); // true
isFiniteNumber(123); // true
isInteger(42); // true
isSafeInteger(2 ** 53); // false
isPositive(0); // false
isNegative(-0); // false
isZero(-0); // true
isNaN(NaN); // true
isInfiniteNumber(Infinity); // true`;

export default function PrimitivePage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.primitive}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>primitive</Heading>
          <Paragraph>
            Use <code className='mx-1'>isPrimitive</code> to accept any
            primitive (string, number, boolean, bigint, symbol, undefined,
            null), <code className='mx-1'>isNil</code> for a focused{' '}
            <code>null | undefined</code> check, and{' '}
            <code className='mx-1'>isNotNil</code> for its generic inverse.
            Numeric helpers are available:{' '}
            <code className='mx-1'>isInteger</code>,
            <code className='mx-1'>isSafeInteger</code>,
            <code className='mx-1'>isPositive</code>,
            <code className='mx-1'>isNegative</code>,
            <code className='mx-1'>isZero</code>,
            <code className='mx-1'>isNaN</code>,
            <code className='mx-1'>isInfiniteNumber</code>.
          </Paragraph>
          <Paragraph>
            Use <code>isNumberPrimitive</code> to distinguish numbers from other
            types. It accepts the full number primitive domain, including{' '}
            <code>NaN</code>, <code>Infinity</code>, and <code>-Infinity</code>.
            Use <code>isNumber</code> to validate finite numbers, or{' '}
            <code>isFiniteNumber</code> for a value already known to be a
            number. Both reject <code>NaN</code> and infinities, so a false
            result can still leave a number at runtime. Other numeric helpers
            such as <code>isPositive</code> can also reject numbers. TypeScript
            may still exclude <code>number</code> from a{' '}
            <code>number | string</code> false branch after those helpers, which
            is unsound. For custom numeric constraints, compose a{' '}
            <TextLink href={API_REFERENCE_PATHS.predicate}>Check</TextLink>.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
