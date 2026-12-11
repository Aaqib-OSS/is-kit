import { ApiReferencePager } from '@/components/api-reference/pager';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { TextLink } from '@/components/ui/text-link';
import { GUIDE_PATHS } from '@/constants/guides';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.key);

const sampleHasKey = `import { hasKey } from 'is-kit';

const hasKind = hasKey('kind');

declare const input: unknown;
if (hasKind(input)) {
  // input: Record<'kind', unknown>
  input.kind;
}`;

const sampleHasKeys = `import { hasKeys } from 'is-kit';

const hasKindAndId = hasKeys('kind', 'id');

declare const input: unknown;
if (hasKindAndId(input)) {
  // input: Record<'kind' | 'id', unknown>
  input.kind;
  input.id;
}`;

const sampleNarrowKeyTo = `import { narrowKeyTo, or, struct, isString, isNumber, oneOfValues } from 'is-kit';

type User = { id: string; age: number; role: 'admin' | 'guest' | 'trial' };

const isUser = struct({
  id: isString,
  age: isNumber,
  role: oneOfValues('admin', 'guest', 'trial'),
});

// Build role-specific guards that also narrow the 'role' field to literals
const byRole = narrowKeyTo(isUser, 'role');
const isAdmin = byRole('admin'); // Readonly<User> & { role: 'admin' }
const isGuest = byRole('guest'); // Readonly<User> & { role: 'guest' }
const isTrial = byRole('trial'); // Readonly<User> & { role: 'trial' }

// Compose as usual
const isGuestOrTrial = or(isGuest, isTrial);

declare const input: unknown;
if (isGuestOrTrial(input)) {
  // input.role is narrowed to 'guest' | 'trial'
}`;

const sampleNarrowKeyToBaseGuard = `import { hasKeys, narrowKeyTo } from 'is-kit';

const hasNameAndRole = hasKeys('name', 'role');
const isAdmin = narrowKeyTo(hasNameAndRole, 'role')('admin');

// The base guard runs first: without an own 'name' key, 'role' is never read.
isAdmin({ role: 'admin' }); // false

let reads = 0;
const candidate = {
  name: 'Ada',
  get role() {
    reads += 1;
    return 'admin';
  },
};

isAdmin(candidate); // true — 'role' is read only after hasKeys('name', 'role') passes
reads; // 1`;

const sampleRefineKey = `import { isString, refineKey } from 'is-kit';

const hasStringValue = refineKey('value', isString);

declare let item: {
  readonly value: string | number;
  readonly id: number;
};

if (hasStringValue(item)) {
  item.value.toUpperCase(); // value: string
  item.id.toFixed(); // unrelated properties are preserved
}`;

const sampleRefineDefinedKey = `import { isString, refineDefinedKey } from 'is-kit';

const hasDefinedStringLabel = refineDefinedKey('label', isString);

declare let item: {
  readonly label?: string | number | undefined;
};

if (hasDefinedStringLabel(item)) {
  item.label.toUpperCase(); // label is present and string
}`;

const sampleRefineIndex = `import { isString, refineIndex } from 'is-kit';

const hasStringAtZero = refineIndex(0, isString);

declare const values: readonly (string | number)[];

if (hasStringAtZero(values)) {
  values[0].toUpperCase(); // values[0]: string
}`;

export default function KeyPage() {
  return (
    <Stack variant='main' className='container mx-auto px-4 py-10' gap='xl'>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h1'>key</Heading>
          <Paragraph>
            Helpers for key presence, literal narrowing, and lifting child
            refinements onto existing parent types. Use <code>hasKey</code>/
            <code>hasKeys</code> to check required own properties,{' '}
            <code>narrowKeyTo</code> for literal values, and the{' '}
            <code>refine*</code> helpers for known properties and array
            elements.
          </Paragraph>
        </Stack>
      </Stack>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>hasKey</Heading>
          <Paragraph>
            Narrow an unknown value to an object that owns a specific key. Handy
            before custom refinements or discriminated-union checks. A singleton
            literal key narrows that property; a multi-value key domain narrows
            only to <code>object</code>.
          </Paragraph>
          <Paragraph>
            <code>hasKey</code> checks own-property presence only and never
            reads the property value: own accessor properties count as present
            without invoking their getters, inherited properties (and inherited
            getters) are rejected, and null-prototype objects are supported.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleHasKey} />
      </Stack>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>hasKeys</Heading>
          <Paragraph>
            Narrow an unknown value to an object that owns all specified keys.
            Useful as a compact pre-check before discriminated-union
            refinements. Key-specific narrowing requires every argument to be a
            singleton literal key.
          </Paragraph>
          <Paragraph>
            Like <code>hasKey</code>, <code>hasKeys</code> checks own-property
            presence without reading values, so own accessor getters and
            unrelated getters are never invoked, inherited properties are
            rejected, and null-prototype objects are supported.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleHasKeys} />
      </Stack>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>narrowKeyTo</Heading>
          <Paragraph>
            Build reusable guards that narrow a property to specific literal
            values. A union or broad key remains callable as a runtime check but
            preserves only the base guard type.
          </Paragraph>
          <Paragraph>
            The base guard runs first and short-circuits: the property is only
            read — and compared with the requested literal using{' '}
            <code>Object.is</code> — after the base guard passes. A value the
            base guard rejects never has the property read, which makes{' '}
            <code>narrowKeyTo</code> a useful shape gate before touching a
            property that may be a getter.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleNarrowKeyTo} />
        <CodeBlock language='ts' code={sampleNarrowKeyToBaseGuard} />
      </Stack>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>refineKey</Heading>
          <Paragraph>
            Apply a refinement to one required property and preserve the
            narrowed property on its existing parent type. The property is read
            once and passed to the refinement once. Normal property access
            allows inherited values and accessors.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleRefineKey} />
      </Stack>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>refineDefinedKey</Heading>
          <Paragraph>
            Require and refine one optional property. A missing property or an{' '}
            <code>undefined</code> value returns <code>false</code> without
            invoking the supplied refinement. A defined inherited value is
            accepted through normal property access.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleRefineDefinedKey} />
      </Stack>
      <Stack variant='section' gap='sm'>
        <Stack gap='xs'>
          <Heading variant='h2'>refineIndex</Heading>
          <Paragraph>
            Require and refine one own element of a readonly array.
            Out-of-bounds, sparse, inherited, and <code>undefined</code>{' '}
            elements return <code>false</code> before the supplied refinement
            runs. This differs from collection guards such as{' '}
            <code>arrayOf</code> and <code>tupleOf</code>, which validate the
            value returned by indexed access, including an inherited value at
            a sparse index.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleRefineIndex} />
      </Stack>
      <Stack variant='section' gap='sm'>
        <Heading variant='h2'>Key-specific narrowing</Heading>
        <Paragraph>
          Precise property narrowing requires each key argument to identify one
          concrete runtime location. The presence and equality helpers keep
          broad keys, unions, template-literal patterns, and branded multi-value
          domains usable, but safely omit key-specific narrowing.
        </Paragraph>
        <Paragraph>
          The <code>refine*</code> helpers reject those multi-value domains
          because their known-input contract must carry one checked child value
          back onto one concrete location of the parent type.
        </Paragraph>
        <Paragraph>
          For reusable required, optional, indexed, nested, and literal property
          examples, continue with{' '}
          <TextLink href={GUIDE_PATHS.propertyRefinement}>
            Refine properties on existing TypeScript types
          </TextLink>
          . The{' '}
          <TextLink href={GUIDE_PATHS.typescriptCompilerApi}>
            TypeScript Compiler API guide
          </TextLink>
          uses the same generic pattern as an advanced example.
        </Paragraph>
      </Stack>
      <ApiReferencePager currentHref={API_REFERENCE_PATHS.key} />
    </Stack>
  );
}
