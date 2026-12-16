import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.recordOf);

const sample = `import { recordOf, isString, isNumber } from 'is-kit';

const isStringNumberRecord = recordOf(isString, isNumber);
isStringNumberRecord({ a: 1, b: 2 }); // true
isStringNumberRecord({ a: 'x' }); // false`;

const hiddenSample = `import { recordOf, isString, isNumber } from 'is-kit';

const isStringNumberRecord = recordOf(isString, isNumber);

// Hidden property with a bad value: rejected.
const bad = {};
Object.defineProperty(bad, 'x', { value: 'not a number', enumerable: false });
Object.keys(bad); // []
isStringNumberRecord(bad); // false

// Hidden property that passes the guards: accepted.
const good = { a: 1 };
Object.defineProperty(good, 'hidden', { value: 2, enumerable: false });
isStringNumberRecord(good); // true`;

const contractSample = `import { oneOfValues, recordOf, isNumber, isString } from 'is-kit';

// Symbol-keyed properties are not validated.
const withSymbol = { a: 1, [Symbol('meta')]: 'ignored' };
recordOf(isString, isNumber)(withSymbol); // true

// Numeric property keys reach the key guard as strings.
recordOf(oneOfValues('1', '2'), isNumber)({ 1: 1, 2: 2 }); // true

// The key guard limits allowed keys; it does not require them all.
const isABRecord = recordOf(oneOfValues('a', 'b'), isNumber);
isABRecord({ a: 1 }); // true
isABRecord({ a: 1, c: 3 }); // false

// Plain objects and null-prototype records are supported.
const bare = Object.create(null);
bare.a = 1;
recordOf(isString, isNumber)(bare); // true

// Arrays and objects with custom prototypes are rejected.
recordOf(isString, isNumber)([1, 2, 3]); // false
recordOf(isString, isNumber)(Object.create({ a: 1 })); // false`;

export default function RecordOfPage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.recordOf}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>recordOf</Heading>
          <Paragraph>
            Guard for plain-object records with guards for keys and values. The
            key guard limits which keys may be present; it does not require
            every key represented by its type.
          </Paragraph>
          <Paragraph>
            <code>recordOf</code> accepts ordinary plain objects and
            null-prototype records. Arrays and objects with custom prototypes
            are rejected.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>Which properties are validated</Heading>
          <Paragraph>
            <code>recordOf</code> validates every own string-keyed property,
            including non-enumerable properties. Numeric property keys are
            passed to the key guard as strings. Symbol-keyed properties are
            outside the string-keyed record contract and are not validated, so
            they never cause a rejection.
          </Paragraph>
          <Paragraph>
            Validation is a snapshot of the object during the call. Each own
            string key is read once through ordinary property access, and the
            same object reference is returned. The guard does not clone or
            freeze the record. A getter that returns a different value on a
            later read, a getter that mutates other keys while validation is
            still running, or an assignment after success can leave a record
            that no longer matches the narrowed type.
          </Paragraph>
          <Paragraph>
            Compatibility note: since v1.17.1, non-enumerable string-keyed
            properties are validated. Before that they were ignored, so an
            object with a failing hidden property used to pass.
          </Paragraph>
        </Stack>
        <CodeBlock code={hiddenSample} language='ts' />
        <CodeBlock code={contractSample} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
