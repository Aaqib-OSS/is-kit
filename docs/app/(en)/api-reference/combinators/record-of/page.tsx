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

const inheritedAccessSample = `import { recordOf, isString, isNumber } from 'is-kit';

const guard = recordOf(isString, isNumber);

// Counterexample: the empty object passes, yet indexed access can resolve
// Object.prototype.toString instead of a validated number. Do not rely on this.
const empty: unknown = {};
if (guard(empty)) {
  const key = 'toString';
  const inherited = empty[key];
  console.log(inherited);
}

function readNumber(input: unknown, key: string): number | undefined {
  if (guard(input) && Object.hasOwn(input, key)) {
    const value = input[key];
    if (typeof value === 'number') return value;
  }
  return undefined;
}`;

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
            passed to the key guard as strings. Inherited and symbol-keyed
            properties are outside the string-keyed record contract and are not
            validated, so they never cause a rejection.
          </Paragraph>
          <Paragraph>
            Validation is a single-pass observation during the call, not an
            atomic snapshot. The guard returns a boolean and does not clone or
            freeze the record, so later mutations or getter changes are not
            prevented.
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
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>Inherited property access</Heading>
          <Paragraph>
            Validation covers own string-keyed properties only. It does not
            validate inherited properties. Ordinary property access can
            therefore resolve an inherited value after validation, even for an
            empty object. For example, an empty object passes{' '}
            <code>recordOf(isString, isNumber)</code>, while indexed access with
            key <code>&apos;toString&apos;</code> returns the inherited{' '}
            <code>Object.prototype.toString</code> function instead of a
            validated number. Ordinary named access such as{' '}
            <code>record.toString</code> can resolve inherited members in the
            same way.
          </Paragraph>
          <Paragraph>
            <code>noUncheckedIndexedAccess</code> addresses missing indexed
            keys; it does not exclude inherited values.{' '}
            <code>Object.hasOwn</code> checks ownership, but ownership alone
            neither proves the value type nor guarantees that a getter returns a
            stable result. Narrow the retrieved value independently for dynamic
            access.
          </Paragraph>
        </Stack>
        <CodeBlock code={inheritedAccessSample} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
