import Image from 'next/image';

import { CodeBlock } from '@/components/code/code-block';
import {
  GuideArticle,
  GuideCallout,
  GuideHeader,
  GuideList,
  GuideSection
} from '@/components/guides/guide-layout';
import { GuidePager } from '@/components/guides/pager';
import { GuideTable } from '@/components/guides/guide-table';
import { Paragraph } from '@/components/ui/paragraph';
import { TextLink } from '@/components/ui/text-link';
import { GUIDE_PATHS } from '@/constants/guides';
import { API_REFERENCE_PATHS } from '@/lib/api-metadata';
import { createGuideMetadata } from '@/lib/guide-metadata';

export const metadata = createGuideMetadata(
  GUIDE_PATHS.standardSchemaValidators
);

const outputFirstZod = `import { isString } from 'is-kit';
import * as z from 'zod';

const User = z.object({
  name: z.string(),
});
const input: unknown = { name: 'Ada', extra: true };

const result = await User['~standard'].validate(input);

if (result.issues === undefined) {
  const value = result.value;
  // Ordinary object schemas in Zod 4.6.7 return a clone and drop unknown keys.
  if (isString(value.name)) {
    value.name.toUpperCase();
  }
} else {
  result.issues[0]?.message;
}

const failure = await z.string()['~standard'].validate(1);
if (failure.issues !== undefined) {
  failure.issues[0]?.message;
}`;

const outputFirstValibot = `import { isString } from 'is-kit';
import * as v from 'valibot';

const User = v.object({
  name: v.string(),
});
const input: unknown = { name: 'Ada', extra: true };

const result = await User['~standard'].validate(input);

if (result.issues === undefined) {
  const value = result.value;
  if (isString(value.name)) {
    value.name.toUpperCase();
  }
} else {
  result.issues[0]?.message;
}

const failure = await v.string()['~standard'].validate(1);
if (failure.issues !== undefined) {
  failure.issues[0]?.message;
}`;

const asyncSchemas = `import * as z from 'zod';
import * as v from 'valibot';

const zodSchema = z.string().refine(async (value) => value.length > 0);
const valibotSchema = v.pipeAsync(
  v.string(),
  v.checkAsync(async (value) => value.length > 0),
);

const zodResult = await zodSchema['~standard'].validate('hi');
if (zodResult.issues === undefined) {
  zodResult.value.toUpperCase();
}

const valibotResult = await valibotSchema['~standard'].validate('hi');
if (valibotResult.issues === undefined) {
  valibotResult.value.toUpperCase();
}`;

const coercedOutput = `import {
  and,
  constraint,
  isNumberPrimitive,
  safeParse,
} from 'is-kit';
import * as z from 'zod';
import * as v from 'valibot';

const zodInput = '42';
const zodResult = await z.coerce.number()['~standard'].validate(zodInput);

if (zodResult.issues === undefined) {
  const value = zodResult.value; // 42
  const positive = and(
    isNumberPrimitive,
    constraint((item: number) => item > 0),
  );
  const parsed = safeParse(positive, value);
  if (parsed.valid) {
    parsed.value.toFixed(0);
  }
}

zodInput.toUpperCase(); // original input is still the string '42'

const valibotInput = '42';
const valibotResult = await v
  .pipe(
    v.unknown(),
    v.transform((value) => Number(value)),
  )
  ['~standard'].validate(valibotInput);

if (valibotResult.issues === undefined) {
  valibotResult.value.toFixed(0); // 42
}

valibotInput.toUpperCase();`;

const transformOutput = `import * as z from 'zod';

const input = '  Ada  ';
const result = await z.string().trim()['~standard'].validate(input);

if (result.issues === undefined) {
  result.value; // 'Ada'
}

input; // still '  Ada  '`;

const subsetFailure = `import * as z from 'zod';

const value = -1;
const result = await z.number().positive()['~standard'].validate(value);

result.issues !== undefined; // true
typeof value === 'number'; // still true`;

const mutationExample = `import * as z from 'zod';

const mutating = z.unknown().transform((value) => {
  if (typeof value === 'object' && value !== null) {
    Object.assign(value, { mutated: true });
  }
  return value;
});

const input = { name: 'Ada' };
const result = await mutating['~standard'].validate(input);

if (result.issues === undefined) {
  result.value === input; // true
}

input; // { name: 'Ada', mutated: true }`;

const asyncPromise = `import * as z from 'zod';

const schema = z.string().refine(async (value) => value.length > 0);
const pending = schema['~standard'].validate('hi');

pending instanceof Promise; // true

// Await first, then inspect the result.
const result = await pending;
result.issues === undefined;`;

const conditionalAcceptance = `import { and, constraint, isString, safeParse, safeParseWith } from 'is-kit';
import * as z from 'zod';

// This schema is known to validate strings synchronously and not mutate them.
const nonemptySchema = z.string().min(1);

const isNonempty = and(
  isString,
  constraint((value: string) => {
    const result = nonemptySchema['~standard'].validate(value);

    // Standard Schema types allow a Promise. Treat a Promise as failure here.
    // This recipe is only for a schema already known to be synchronous.
    if (result instanceof Promise) {
      return false;
    }

    return result.issues === undefined;
  }),
);

const accepted = safeParse(isNonempty, 'Ada');
// accepted.valid is true; accepted.value is the original string 'Ada'

const rejected = safeParseWith(isNonempty)('');
// rejected.valid is false

const input: unknown = 'Ada';
if (isNonempty(input)) {
  input; // still unknown: a Check does not narrow either branch
}`;

const filtering = `import { and, constraint, isString } from 'is-kit';
import * as z from 'zod';

const values: unknown[] = ['Ada', '', 1];
const nonempty = z.string().min(1);

const accepted = values.filter((value) => {
  const result = nonempty['~standard'].validate(value);
  return !(result instanceof Promise) && result.issues === undefined;
});
// accepted is still unknown[]

const strings = values.filter(isString);
// strings is string[]
strings[0]?.toUpperCase();

const isNonempty = and(
  isString,
  constraint((value: string) => value.length > 0),
);
const kept = ['Ada', ''].filter(isNonempty);
// kept remains string[]; a Check does not narrow filter()`;

export default function StandardSchemaValidatorsGuidePage() {
  return (
    <GuideArticle>
      <GuideHeader
        breadcrumbLabel='Standard Schema validators'
        media={
          <Image
            src='/is-kit-standard-schema.gif'
            alt='Pixel-art characters walking a red carpet under a Standard Schema sign'
            width={1000}
            height={420}
            sizes='(max-width: 896px) calc(100vw - 2rem), 864px'
            preload
            className='my-4 h-auto w-full rounded-xl border'
          />
        }
        title='Use Standard Schema validators with is-kit'
        description='Await Zod or Valibot validation, work with the returned output, and keep is-kit Guards focused on original-input evidence.'
      />

      <GuideSection title='The recommended pattern'>
        <Paragraph>
          Standard Schema validators and is-kit can share a codebase. Await
          validation, then use is-kit on the value the schema returned.
        </Paragraph>
        <CodeBlock
          code={`const result = await schema['~standard'].validate(input);

if (result.issues === undefined) {
  const value = result.value;
  // Further narrow the validated output using is-kit.
}`}
          language='ts'
        />
        <Paragraph>
          Standard Schema success describes <code>result.value</code>. That
          output may be coerced, defaulted, cloned, stripped, or transformed.
          is-kit Guards, Refinements, and Checks describe the original input.
        </Paragraph>
        <GuideCallout emphasized>
          Await validation and continue with the schema output. Schema success
          is evidence about that returned value.
        </GuideCallout>
        <Paragraph>
          The supported opposite direction is{' '}
          <TextLink href={API_REFERENCE_PATHS.standardSchema}>
            <code>toStandardSchema()</code>
          </TextLink>
          , which wraps an existing Guard for Standard Schema consumers. This
          guide covers the reverse direction with existing public APIs.
        </Paragraph>
        <Paragraph>
          For workflow differences between guards and schema parsers, see the{' '}
          <TextLink href='https://github.com/necoz-oss/is-kit/pull/600'>
            Zod and Valibot comparison guide
          </TextLink>
          .
        </Paragraph>
      </GuideSection>

      <GuideSection title='Zod and Valibot'>
        <Paragraph>
          After <code>await</code>, a missing <code>issues</code> property means
          success. Failure produces an <code>issues</code> array. Handle that
          branch without claiming a type for the original input. The examples
          use Zod 4.6.7 and Valibot 1.6.0.
        </Paragraph>
        <Paragraph>Zod:</Paragraph>
        <CodeBlock code={outputFirstZod} language='ts' />
        <Paragraph>Valibot:</Paragraph>
        <CodeBlock code={outputFirstValibot} language='ts' />
        <Paragraph>
          Ordinary object schemas in these versions return a cloned object and
          drop unknown keys. Use <code>result.value</code> after success. See
          the{' '}
          <TextLink href={API_REFERENCE_PATHS.predicate}>
            Guard and Check reference
          </TextLink>{' '}
          and the{' '}
          <TextLink href={API_REFERENCE_PATHS.parse}>
            parsing reference
          </TextLink>{' '}
          for further narrowing of that output.
        </Paragraph>
      </GuideSection>

      <GuideSection title='Asynchronous schemas'>
        <Paragraph>
          Standard Schema allows <code>validate</code> to return a Promise.{' '}
          <code>await</code> handles both synchronous results and Promises.
        </Paragraph>
        <CodeBlock code={asyncSchemas} language='ts' />
      </GuideSection>

      <GuideSection title='Why reverse adapters are unsafe'>
        <Paragraph>
          An arbitrary Standard Schema validator cannot safely become{' '}
          <code>Guard&lt;Output&gt;</code> or{' '}
          <code>Check&lt;unknown, Output&gt;</code>. A Guard is a two-sided type
          predicate over the original input. A Check is one-sided successful
          evidence, and that evidence still describes the original value because{' '}
          <TextLink href={API_REFERENCE_PATHS.parse}>
            <code>safeParse</code> and <code>safeParseWith</code>
          </TextLink>{' '}
          return the original input.
        </Paragraph>
        <Paragraph>
          If a Check claimed <code>number</code> after coercion success,{' '}
          <code>safeParse</code> would return the original string while typing
          it as a number. Removing control-flow narrowing leaves that incorrect
          evidence in place.
        </Paragraph>
        <GuideTable
          columns={['Abstraction', 'Evidence', 'Safe for arbitrary schemas?']}
          rows={[
            {
              key: 'guard',
              cells: [
                'Guard<Output>',
                'Two-sided narrowing of the original input',
                'No. Success may accept inputs outside Output.'
              ]
            },
            {
              key: 'check',
              cells: [
                'Check<unknown, Output>',
                'Successful original-input evidence, exposed by parsing',
                'No. Parsing returns the original input, not the schema output.'
              ]
            },
            {
              key: 'output',
              cells: [
                'Awaited schema result',
                'Evidence about result.value',
                'Yes. Continue with is-kit on that output.'
              ]
            }
          ]}
        />
        <Paragraph>
          These observations use Zod 4.6.7 and Valibot 1.6.0. Other Standard
          Schema implementations may transform, mutate, or complete
          asynchronously in different ways.
        </Paragraph>
        <Paragraph>
          <strong>String-to-number coercion.</strong> Success can accept a
          string and return a number. After success, narrow the returned output.
          The original input may still have its earlier type.
        </Paragraph>
        <CodeBlock code={coercedOutput} language='ts' />
        <Paragraph>
          <strong>Input-to-output transformation.</strong> A same-type transform
          can still return a different value. Matching input and output types
          does not prove that the original input is the output. Discarding that
          transformed output is not inherently unsafe if existing input evidence
          remains valid.
        </Paragraph>
        <CodeBlock code={transformOutput} language='ts' />
        <Paragraph>
          <strong>Subset validation.</strong> A positive-number schema rejects{' '}
          <code>-1</code>, which is still a number. Failure is not a sound
          two-sided type predicate.
        </Paragraph>
        <CodeBlock code={subsetFailure} language='ts' />
        <Paragraph>
          <strong>Mutation of the original input.</strong> Returning the same
          reference does not prove that the input was left unchanged. Checking a
          Guard first does not freeze the value. If later schema code rewrites
          the original input, re-validate before trusting the earlier claim.
        </Paragraph>
        <CodeBlock code={mutationExample} language='ts' />
        <Paragraph>
          <strong>Asynchronous validation.</strong> A Promise is truthy and has
          no <code>issues</code> property. Inspecting a raw{' '}
          <code>validate()</code> result can misread async work as success.
        </Paragraph>
        <CodeBlock code={asyncPromise} language='ts' />
      </GuideSection>

      <GuideSection title='Conditional acceptance composition'>
        <Paragraph>
          Existing APIs can combine an is-kit Guard with an extra acceptance
          condition. The Guard establishes the type evidence. The schema only
          accepts or rejects. This is a caller-owned recipe, not a general
          adapter.
        </Paragraph>
        <Paragraph>Use it only when both of these are already known:</Paragraph>
        <GuideList>
          <li>Validation finishes synchronously.</li>
          <li>
            The schema preserves the evidence the Guard already established
            about the original input.
          </li>
        </GuideList>
        <CodeBlock code={conditionalAcceptance} language='ts' />
        <Paragraph>
          Compose with <code>and</code> and <code>constraint</code>, then read
          successful evidence from <code>safeParse</code> or{' '}
          <code>safeParseWith</code>. A Check leaves both branches unchanged.
          Guard-only APIs such as <code>andAll</code>, <code>or</code>,{' '}
          <code>not</code>, <code>struct</code>, and{' '}
          <code>toStandardSchema</code> do not accept Checks.
        </Paragraph>
        <Paragraph>
          Acceptance-only parsing keeps the original input. If{' '}
          <code>z.coerce.number()</code> accepts <code>&apos;42&apos;</code>,{' '}
          <code>safeParse</code> still returns the original string. Matching
          input and output types is not enough. Reference equality is not
          enough. A schema may return a different output while leaving the
          original input unchanged.
        </Paragraph>
        <GuideCallout>
          The schema contributes an acceptance condition, not its output type.
          If you need the transformed value, await validation and use{' '}
          <code>result.value</code>.
        </GuideCallout>
      </GuideSection>

      <GuideSection title='Asynchronous limitations'>
        <Paragraph>
          This pattern is unsafe for arbitrary Standard Schema validators:
        </Paragraph>
        <CodeBlock
          code={`schema['~standard'].validate(value).issues`}
          language='ts'
        />
        <Paragraph>
          <code>validate</code> may return a Promise. A Promise has no{' '}
          <code>issues</code> property, so both <code>issues == null</code> and{' '}
          <code>issues === undefined</code> can look like success before the
          async work finishes. TypeScript also types Zod and Valibot{' '}
          <code>validate</code> as <code>Result | Promise&lt;Result&gt;</code>,
          so reading <code>issues</code> without awaiting or narrowing the
          Promise does not compile.
        </Paragraph>
        <Paragraph>
          A rejected Promise is a separate failure mode. Detecting a Promise and
          throwing synchronously does not attach a rejection handler, so a later
          rejection can become unhandled. Returning <code>false</code> for a
          Promise hides the async result. Await validation instead, then work
          with the validated output.
        </Paragraph>
        <Paragraph>
          is-kit Guard, Refine, and Check composition stays synchronous.
        </Paragraph>
      </GuideSection>

      <GuideSection title='Filtering semantics'>
        <Paragraph>
          Boolean acceptance, Guard narrowing, and Check evidence are different
          operations. A boolean filter or Check can keep original values without
          narrowing the array. A Guard narrows because it is a two-sided type
          predicate over the original input. Successful Check evidence is
          available from parsing, which returns the original accepted value.
        </Paragraph>
        <CodeBlock code={filtering} language='ts' />
      </GuideSection>

      <GuideSection title='What this guide does not add'>
        <GuideList>
          <li>
            No <code>fromStandardSchema()</code> or other reverse adapter.
          </li>
          <li>No asynchronous is-kit composition.</li>
          <li>No transformation, coercion, or structured-error engine.</li>
          <li>No change to Guard, Refine, Check, or parsing contracts.</li>
        </GuideList>
        <Paragraph>
          Keep using{' '}
          <TextLink href={API_REFERENCE_PATHS.standardSchema}>
            <code>toStandardSchema()</code>
          </TextLink>{' '}
          when a Guard needs to satisfy a Standard Schema consumer. When a Zod
          or Valibot schema is the source of truth, await that schema and use
          is-kit on the output.
        </Paragraph>
      </GuideSection>
      <GuidePager currentHref={GUIDE_PATHS.standardSchemaValidators} />
    </GuideArticle>
  );
}
