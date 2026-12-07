import { ApiReferencePager } from '@/components/api-reference/pager';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(
  API_REFERENCE_PATHS.discriminatedUnion
);

const sample = `import {
  discriminatedUnion,
  isNumber,
  oneOfValues,
  typedStruct,
} from 'is-kit';

type Event =
  | { kind: 'click'; x: number; y: number }
  | { kind: 'scroll'; delta: number };

const eventUnion = discriminatedUnion<Event>();

export const isEvent = eventUnion('kind', ['click', 'scroll'], {
  click: typedStruct<Extract<Event, { kind: 'click' }>>()({
    kind: oneOfValues('click'),
    x: isNumber,
    y: isNumber,
  }),
  scroll: typedStruct<Extract<Event, { kind: 'scroll' }>>()({
    kind: oneOfValues('scroll'),
    delta: isNumber,
  }),
});

isEvent({ kind: 'click', x: 12, y: 24 }); // true
isEvent({ kind: 'hover', target: 'button' }); // false

// The discriminant must be the input's own property.
isEvent({ x: 12, y: 24 }); // false: no kind at all

const clickPrototype = { kind: 'click' } as const;
const inheritedClick = Object.assign(Object.create(clickPrototype), {
  x: 12,
  y: 24,
});

isEvent(inheritedClick); // false: x and y are valid, but kind is inherited

// TypeScript error: the scroll branch is required.
eventUnion('kind', ['click', 'scroll'], {
  click: typedStruct<Extract<Event, { kind: 'click' }>>()({
    kind: oneOfValues('click'),
    x: isNumber,
    y: isNumber,
  }),
});`;

export default function DiscriminatedUnionPage() {
  return (
    <Stack variant='main' className='container mx-auto px-4 py-10' gap='xl'>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>discriminatedUnion</Heading>
          <Paragraph>
            Creates an exhaustive guard for a union with a shared literal
            discriminant. The guard selects a branch from the input's
            discriminant value, then delegates to that branch guard.
          </Paragraph>
          <Paragraph>
            The discriminant is read from the input as an{' '}
            <strong>own property</strong>. A missing discriminant and an
            inherited one are both rejected, even when every other field is
            valid, so{' '}
            <code>
              Object.create({'{'} kind: 'click' {'}'})
            </code>{' '}
            is not a <code>click</code>. Being an own property is the only
            requirement for reading it: a non-enumerable or accessor
            discriminant is still read, and the discriminant is read from any
            object or function, not only a plain object. The selected branch
            guard then decides whether the input is valid.
          </Paragraph>
          <Paragraph>
            For open inputs, <code>discriminatedUnionWithFallback</code>{' '}
            classifies undeclared discriminants into one explicit, canonical
            fallback variant. Its fallback tag must have a distinct runtime key
            from the known branch values, so <code>1</code> also reserves{' '}
            <code>'1'</code>. The fallback factory creates a plain-record
            payload for that variant or returns <code>undefined</code> to mark
            the input invalid; malformed known branches, non-plain payloads, and
            payloads with custom prototypes, accessor fields, or function fields
            never produce a fallback. Payload types must have a finite property
            shape, not a broad or patterned index signature. The classifier
            returns the standard tagged parse result.
          </Paragraph>
          <Paragraph>
            The fallback applies to <em>undeclared own</em> discriminants only.
            An own <code>string</code>, <code>number</code>, <code>symbol</code>
            , or boolean value outside the declared tuple reaches the fallback
            factory. A missing or inherited discriminant, or one of an
            unsupported type (such as <code>null</code>, <code>undefined</code>,
            a <code>bigint</code>, or an object), returns{' '}
            <code>{'{ valid: false }'}</code> without calling it. A declared
            value whose branch guard fails is also rejected rather than
            reclassified, so a malformed <code>click</code> never becomes the
            fallback variant.
          </Paragraph>
          <Paragraph>
            The value tuple and branch map must each contain every discriminant
            value. Pair it with <code>typedStruct</code> to check each branch's
            fields against its existing TypeScript type.
          </Paragraph>
          <Paragraph>
            The discriminant must be a required finite literal{' '}
            <code>string</code>, <code>number</code>, <code>symbol</code>, or
            boolean property on every union member. Broad <code>string</code>,{' '}
            <code>number</code>, and <code>symbol</code> values are rejected
            because a branch map cannot represent them exhaustively. Infinite
            template-literal types are rejected for the same reason. Boolean
            branches use <code>true</code> and <code>false</code> object keys,
            which makes <code>ok</code>-based Result types a natural fit.
          </Paragraph>
          <Paragraph>
            Discriminants that coerce to the same object key, such as{' '}
            <code>1</code> and <code>'1'</code>, are rejected because a branch
            map cannot represent them separately.
          </Paragraph>
          <Paragraph>
            For a <code>__proto__</code> discriminant, use the computed key{' '}
            <code>['__proto__']</code> (or a null-prototype map). An uncomputed
            object-literal key changes the map's prototype instead of creating a
            branch entry.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
      <ApiReferencePager currentHref={API_REFERENCE_PATHS.discriminatedUnion} />
    </Stack>
  );
}
