import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.typedStruct);

const sample = `import { isNumber, isString, optionalKey, typedStruct } from 'is-kit';

type User = {
  id: number;
  name: string;
  nickname?: string;
};

const isUser = typedStruct<User>()({
  id: isNumber,
  name: isString,
  nickname: optionalKey(isString),
});

isUser({ id: 1, name: 'Neko' }); // true
isUser({ id: 1, name: 'Neko', nickname: 'nya' }); // true
isUser({ id: 1, name: 'Neko', extra: true }); // true (extra keys allowed by default)
isUser({ id: 1, name: 'Neko', nickname: 123 }); // false

const isExactUser = typedStruct<User>()(
  {
    id: isNumber,
    name: isString,
    nickname: optionalKey(isString),
  },
  { exact: true }
);

isExactUser({ id: 1, name: 'Neko' }); // true
isExactUser({ id: 1, name: 'Neko', extra: true }); // false (extra keys rejected)

// typedStruct checks the hand-written struct fields against User.
typedStruct<User>()({
  id: isNumber,
  // TypeScript error: missing name and nickname fields
});

typedStruct<User>()({
  id: isNumber,
  name: isNumber,
  // TypeScript error: name must use a string guard
  nickname: optionalKey(isString),
});

// OpenAPI-generated types can be used the same way.
type PostResponse = {
  id: number;
  title: string;
  summary?: string;
};

const isPostResponse = typedStruct<PostResponse>()({
  id: isNumber,
  title: isString,
  summary: optionalKey(isString),
});`;

export default function TypedStructPage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.typedStruct}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>typedStruct</Heading>
          <Paragraph>
            Typed wrapper around <code>struct</code> for keeping hand-written
            object guards in sync with an existing object type.
          </Paragraph>
          <Paragraph>
            Optional keys in the target type must still be declared with{' '}
            <code>optionalKey(...)</code>. This makes drift visible when the
            target type changes. This helper is not an OpenAPI validator or a
            schema generator.
          </Paragraph>
          <Paragraph>
            As with <code>struct</code>, optional keys may be genuinely absent;
            present own values must pass their guards, while inherited-only
            values are rejected. This applies in exact mode too. Inputs that
            previously passed with unvalidated inherited optional values are now
            rejected.
          </Paragraph>
          <Paragraph>
            Drift detection is limited to string-keyed properties. Numeric and
            symbol properties are excluded from <code>TypedStructShape</code>{' '}
            and cannot be declared or validated by the resulting guard.
          </Paragraph>
          <Paragraph>
            Like <code>struct</code>, extra properties are allowed by default.
            Pass <code>{'{ exact: true }'}</code> as the second argument to the
            shape builder to reject any extra own enumerable string-keyed
            properties not declared in the shape.
          </Paragraph>
          <Paragraph>
            Runtime validation matches <code>struct</code>: a boolean
            single-pass observation over plain data, with no cloning or
            freezing. Effectful accessors are outside the ordinary-data
            contract.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
    </ApiReferenceLayout>
  );
}
