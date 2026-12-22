import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { TextLink } from '@/components/ui/text-link';
import { GUIDE_PATHS } from '@/constants/guides';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.standardSchema);

const sample = `import { isString, toStandardSchema } from 'is-kit';

const schema = toStandardSchema(isString);
const success = schema['~standard'].validate('hello');
// { value: 'hello' }
const failure = schema['~standard'].validate(42);
// { issues: [{ message: 'Invalid value' }] }

type SchemaTypes = NonNullable<typeof schema['~standard']['types']>;
type Input = SchemaTypes['input']; // string
type Output = SchemaTypes['output']; // string`;

const formSample = `import { useForm } from '@tanstack/react-form';
import { isString, struct, toStandardSchema } from 'is-kit';

const isUser = struct({ name: isString });
const userSchema = toStandardSchema(isUser);

function useUserForm() {
  return useForm({
    defaultValues: { name: '' },
    validators: { onChange: userSchema },
    onSubmit: async ({ value }) => console.log(value),
  });
}`;

export default function StandardSchemaPage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.standardSchema}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>toStandardSchema</Heading>
          <Paragraph>
            Wrap an existing guard for tools that accept the{' '}
            <a href='https://standardschema.dev/' className='underline'>
              Standard Schema v1 specification
            </a>
            . This common interface lets those tools validate values and infer
            input and output types without knowing about is-kit guards.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
        <Paragraph>
          Validation is synchronous and returns the original value on success. A
          false result produces a generic issue without a field path. As with{' '}
          <code>safeParse</code>, exceptions thrown by the guard propagate
          unchanged.
        </Paragraph>
        <Paragraph>
          This adapter is the supported direction from an is-kit Guard to a
          Standard Schema consumer. To use an existing Zod or Valibot schema
          with is-kit, await that schema and continue with the returned output.
          See{' '}
          <TextLink href={GUIDE_PATHS.standardSchemaValidators}>
            Standard Schema validators with is-kit
          </TextLink>
          .
        </Paragraph>
      </Stack>

      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Adapter conformance checklist</Heading>
          <Paragraph>
            These checks cover <code className='mx-1'>toStandardSchema</code>{' '}
            and are verified in{' '}
            <a
              href='https://github.com/necoz-oss/is-kit/blob/main/tests/core/standard-schema.test.ts'
              className='underline'
            >
              <code>tests/core/standard-schema.test.ts</code>
            </a>
            . They describe this adapter and sit alongside the Standard Schema
            v1 requirements; they do not imply official certification.
          </Paragraph>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <code className='mr-1'>validate()</code> returns synchronously on
              both success and rejection, never a Promise.
            </li>
            <li>
              On success, <code>{'{ value }'}</code> holds the exact input
              reference. Compare with <code>toBe</code>, not deep equality.
            </li>
            <li>
              On rejection, returns{' '}
              <code>{"{ issues: [{ message: 'Invalid value' }] }"}</code> with
              no <code>path</code>, even when a nested <code>struct</code>{' '}
              rejects.
            </li>
            <li>
              If the guard throws, the same <code>Error</code> or non-Error
              value propagates unchanged.
            </li>
            <li>
              The adapter calls the guard once per <code>validate()</code> call
              with the original input and does not clone, normalize, or
              transform it. This does not make a user-supplied guard side-effect
              free.
            </li>
            <li>
              The <code>~standard.types</code> <code>input</code> and{' '}
              <code>output</code> types both match the guard&apos;s narrowed
              type.
            </li>
          </ul>
        </Stack>
      </Stack>

      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>Use with TanStack Form</Heading>
          <Paragraph>
            Pass the adapter to a Standard Schema validator. The original guard
            remains available for ordinary narrowing, filtering, and
            composition; use the adapter at the interoperability boundary.
          </Paragraph>
        </Stack>
        <CodeBlock code={formSample} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
