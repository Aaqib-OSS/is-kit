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

declare const input: unknown;

const result = await User['~standard'].validate(input);

if (result.issues === undefined) {
  const value = result.value;
  // value is the schema output: { name: string }
  if (isString(value.name)) {
    value.name.toUpperCase();
  }
} else {
  result.issues[0]?.message;
}`;

const outputFirstValibot = `import { isString } from 'is-kit';
import * as v from 'valibot';

const User = v.object({
  name: v.string(),
});

declare const input: unknown;

const result = await User['~standard'].validate(input);

if (result.issues === undefined) {
  const value = result.value;
  if (isString(value.name)) {
    value.name.toUpperCase();
  }
} else {
  result.issues[0]?.message;
}`;

const asyncZod = `import * as z from 'zod';

const nonempty = z.string().refine(async (value) => value.length > 0);

declare const input: unknown;

const result = await nonempty['~standard'].validate(input);

if (result.issues === undefined) {
  const value = result.value;
  value.toUpperCase();
}`;

const asyncValibot = `import * as v from 'valibot';

const nonempty = v.pipeAsync(
  v.string(),
  v.checkAsync(async (value) => value.length > 0),
);

declare const input: unknown;

const result = await nonempty['~standard'].validate(input);

if (result.issues === undefined) {
  result.value.toUpperCase();
}`;

const coercedZod = `import { isNumberPrimitive } from 'is-kit';
import * as z from 'zod';

const Count = z.coerce.number();
const input = '42';

const result = await Count['~standard'].validate(input);

if (result.issues === undefined) {
  const value = result.value;
  // value is 42, a number
  if (isNumberPrimitive(value)) {
    value.toFixed(0);
  }
}

// The original input is still the string '42'.
input.toUpperCase();`;

const transformedValibot = `import { isNumberPrimitive } from 'is-kit';
import * as v from 'valibot';

const Count = v.pipe(
  v.unknown(),
  v.transform((value) => Number(value)),
);
const input = '42';

const result = await Count['~standard'].validate(input);

if (result.issues === undefined) {
  const value = result.value;
  if (isNumberPrimitive(value)) {
    value.toFixed(0);
  }
}

input.toUpperCase();`;

const failureExample = `import * as z from 'zod';
import * as v from 'valibot';

const zodFailure = await z.string()['~standard'].validate(1);
if (zodFailure.issues !== undefined) {
  zodFailure.issues[0]?.message;
}

const valibotFailure = await v.string()['~standard'].validate(1);
if (valibotFailure.issues !== undefined) {
  valibotFailure.issues[0]?.message;
}`;

const furtherNarrow = `import {
  and,
  constraint,
  isNumberPrimitive,
  safeParse,
} from 'is-kit';
import * as z from 'zod';

const result = await z.coerce.number()['~standard'].validate('42');

if (result.issues === undefined) {
  const positive = and(
    isNumberPrimitive,
    constraint((value: number) => value > 0),
  );
  const parsed = safeParse(positive, result.value);

  if (parsed.valid) {
    parsed.value.toFixed(0); // number
  }
}`;

const coercionCounterexample = `import * as z from 'zod';
import * as v from 'valibot';

const zodInput = '42';
const zodResult = await z.coerce.number()['~standard'].validate(zodInput);
// Success: zodResult.value is 42
// The original input remains the string '42'
typeof zodInput === 'string';

const valibotInput = '42';
const valibotResult = await v
  .pipe(
    v.unknown(),
    v.transform((value) => Number(value)),
  )
  ['~standard'].validate(valibotInput);
// Success: valibotResult.value is 42
typeof valibotInput === 'string';`;

const transformCounterexample = `import * as z from 'zod';

const input = '  Ada  ';
const result = await z.string().trim()['~standard'].validate(input);

if (result.issues === undefined) {
  result.value; // 'Ada'
}

input; // still '  Ada  '`;

const subsetCounterexample = `import * as z from 'zod';

const value = -1;
const result = await z.number().positive()['~standard'].validate(value);

result.issues !== undefined; // true
typeof value === 'number'; // still true`;

const mutationCounterexample = `import * as z from 'zod';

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

const asyncPromiseCounterexample = `import * as z from 'zod';

const schema = z.string().refine(async (value) => value.length > 0);
const pending = schema['~standard'].validate('hi');

pending instanceof Promise; // true

// Do not read pending.issues. Await first, then inspect the result.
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

declare const input: unknown;
if (isNonempty(input)) {
  input; // still unknown: a Check does not narrow either branch
}`;

const acceptanceOnly = `import { constraint, safeParse } from 'is-kit';
import * as z from 'zod';

const acceptsCoercedNumber = constraint((value: unknown) => {
  const result = z.coerce.number()['~standard'].validate(value);

  if (result instanceof Promise) {
    return false;
  }

  return result.issues === undefined;
});

const parsed = safeParse(acceptsCoercedNumber, '42');
if (parsed.valid) {
  parsed.value; // original input '42', not the coerced number
  typeof parsed.value === 'string';
}`;

const discardedTransform = `import { isString } from 'is-kit';
import * as z from 'zod';

const input: unknown = '  Ada  ';

if (isString(input)) {
  const result = await z.string().trim()['~standard'].validate(input);

  // The schema output is 'Ada'. Discarding it does not by itself
  // invalidate the Guard evidence that input is a string.
  if (result.issues === undefined) {
    input.toUpperCase(); // still '  ADA  '
  }
}`;

const filterBoolean = `import * as z from 'zod';

const values: unknown[] = ['Ada', '', 1];
const nonempty = z.string().min(1);

const accepted = values.filter((value) => {
  const result = nonempty['~standard'].validate(value);
  return !(result instanceof Promise) && result.issues === undefined;
});
// accepted is still unknown[]`;

const filterGuard = `import { isString } from 'is-kit';

const values: unknown[] = ['Ada', '', 1];
const strings = values.filter(isString);
// strings is string[]
strings[0]?.toUpperCase();`;

const filterCheck = `import { and, constraint, isString } from 'is-kit';

const isNonempty = and(
  isString,
  constraint((value: string) => value.length > 0),
);

const values = ['Ada', ''];
const kept = values.filter(isNonempty);
// kept remains string[]; a Check does not narrow filter()`;

const parseCheck = `import { and, constraint, isString, safeParse } from 'is-kit';

const isNonempty = and(
  isString,
  constraint((value: string) => value.length > 0),
);

const result = safeParse(isNonempty, 'Ada');
if (result.valid) {
  result.value.toUpperCase(); // successful Check evidence is string
}`;

export default function StandardSchemaValidatorsGuidePage() {
  return (
    <GuideArticle>
      <GuideHeader
        breadcrumbLabel='Standard Schema validators'
        title='Use Standard Schema validators with is-kit'
        description='Await Zod or Valibot validation, work with the returned output, and keep is-kit Guards focused on original-input evidence.'
      />

      <GuideSection title='The recommended pattern'>
        <Paragraph>
          Standard Schema validators and is-kit can share a codebase. The safe
          default is output-first: await validation, then use is-kit on the
          value the schema actually returned.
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
          Those are different kinds of evidence.
        </Paragraph>
        <GuideCallout emphasized>
          Await validation and continue with the schema output. Do not treat
          schema success as proof that the original input has the output type.
        </GuideCallout>
        <Paragraph>
          is-kit still supports the opposite direction:{' '}
          <TextLink href={API_REFERENCE_PATHS.standardSchema}>
            <code>toStandardSchema()</code>
          </TextLink>{' '}
          wraps an existing Guard for Standard Schema consumers. This guide
          covers the reverse direction with existing public APIs. It does not
          introduce a reverse adapter.
        </Paragraph>
        <Paragraph>
          For workflow differences between guards and schema parsers, see the{' '}
          <TextLink href='https://github.com/necoz-oss/is-kit/pull/600'>
            Zod and Valibot comparison guide
          </TextLink>
          . This page stays focused on evidence boundaries.
        </Paragraph>
      </GuideSection>

      <GuideSection title='Synchronous schemas'>
        <Paragraph>
          Zod and Valibot both expose Standard Schema validation. After{' '}
          <code>await</code>, a missing <code>issues</code> property means
          success. The examples below use Zod 4.6.7 and Valibot 1.6.0.
        </Paragraph>
        <Paragraph>Zod:</Paragraph>
        <CodeBlock code={outputFirstZod} language='ts' />
        <Paragraph>Valibot:</Paragraph>
        <CodeBlock code={outputFirstValibot} language='ts' />
        <Paragraph>
          Ordinary object schemas in these versions return a cloned object and
          drop unknown keys. Use <code>result.value</code>, not the original
          input, after success.
        </Paragraph>
      </GuideSection>

      <GuideSection title='Asynchronous schemas'>
        <Paragraph>
          Standard Schema allows <code>validate</code> to return a Promise.{' '}
          <code>await</code> handles both synchronous results and Promises, so
          the same pattern works for async refinements and checks.
        </Paragraph>
        <Paragraph>Zod:</Paragraph>
        <CodeBlock code={asyncZod} language='ts' />
        <Paragraph>Valibot:</Paragraph>
        <CodeBlock code={asyncValibot} language='ts' />
      </GuideSection>

      <GuideSection title='Transformed and coerced output'>
        <Paragraph>
          Coercion and transforms can accept one type and return another. After
          success, narrow the returned output. The original input may still have
          its earlier type.
        </Paragraph>
        <Paragraph>Zod coercion:</Paragraph>
        <CodeBlock code={coercedZod} language='ts' />
        <Paragraph>Valibot transform:</Paragraph>
        <CodeBlock code={transformedValibot} language='ts' />
      </GuideSection>

      <GuideSection title='Validation failures'>
        <Paragraph>
          Failure produces an <code>issues</code> array. Handle that branch
          without claiming a type for the original input. is-kit does not add a
          second structured-error model on top of the schema result.
        </Paragraph>
        <CodeBlock code={failureExample} language='ts' />
      </GuideSection>

      <GuideSection title='Further narrowing with is-kit'>
        <Paragraph>
          After schema success, is-kit can narrow the output further. Guards
          still describe the value they receive. Pass <code>result.value</code>,
          not the original input, when the schema may have changed the value.
        </Paragraph>
        <CodeBlock code={furtherNarrow} language='ts' />
        <Paragraph>
          See the{' '}
          <TextLink href={API_REFERENCE_PATHS.predicate}>
            Guard and Check reference
          </TextLink>{' '}
          and the{' '}
          <TextLink href={API_REFERENCE_PATHS.parse}>
            parsing reference
          </TextLink>{' '}
          for the evidence those APIs return.
        </Paragraph>
      </GuideSection>

      <GuideSection title='Why reverse adapters are unsafe'>
        <Paragraph>
          An arbitrary Standard Schema validator cannot safely become{' '}
          <code>Guard&lt;Output&gt;</code> or{' '}
          <code>Check&lt;unknown, Output&gt;</code>. A Guard is a two-sided type
          predicate over the original input. A Check is one-sided successful
          evidence, but that evidence still has to describe the original value
          because{' '}
          <TextLink href={API_REFERENCE_PATHS.parse}>
            <code>safeParse</code> and <code>safeParseWith</code>
          </TextLink>{' '}
          return the original input.
        </Paragraph>
        <Paragraph>
          Removing control-flow narrowing does not make incorrect Check evidence
          sound. If a Check claimed <code>number</code> after coercion success,{' '}
          <code>safeParse</code> would return the original string while typing
          it as a number.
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
      </GuideSection>

      <GuideSection title='Counterexamples'>
        <Paragraph>
          These observations use Zod 4.6.7 and Valibot 1.6.0. Other Standard
          Schema implementations may transform, mutate, or complete
          asynchronously in different ways.
        </Paragraph>
        <Paragraph>
          <strong>String-to-number coercion.</strong> Success can accept a
          string and return a number. Treating that success as{' '}
          <code>Guard&lt;number&gt;</code> would claim the original string is a
          number.
        </Paragraph>
        <CodeBlock code={coercionCounterexample} language='ts' />
        <Paragraph>
          <strong>Input-to-output transformation.</strong> A same-type transform
          can still return a different value. Matching input and output types
          does not prove that the original input is the output.
        </Paragraph>
        <CodeBlock code={transformCounterexample} language='ts' />
        <Paragraph>
          <strong>Subset validation.</strong> A positive-number schema rejects{' '}
          <code>-1</code>, which is still a number. Failure is not a sound
          two-sided type predicate.
        </Paragraph>
        <CodeBlock code={subsetCounterexample} language='ts' />
        <Paragraph>
          <strong>Mutation of the original input.</strong> Returning the same
          reference does not prove that the input was left unchanged.
        </Paragraph>
        <CodeBlock code={mutationCounterexample} language='ts' />
        <Paragraph>
          <strong>Asynchronous validation.</strong> A Promise is truthy and has
          no <code>issues</code> property. Inspecting a raw{' '}
          <code>validate()</code> result can misread async work as success.
        </Paragraph>
        <CodeBlock code={asyncPromiseCounterexample} language='ts' />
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
          Acceptance-only parsing keeps the original input. Schema success does
          not replace that value with the schema output:
        </Paragraph>
        <CodeBlock code={acceptanceOnly} language='ts' />
        <Paragraph>
          Matching input and output types is not enough. Reference equality is
          not enough. A schema may return a different output while leaving the
          original input unchanged. Discarding that transformed output is not
          inherently unsafe if the existing input evidence remains valid:
        </Paragraph>
        <CodeBlock code={discardedTransform} language='ts' />
        <Paragraph>
          Mutation can invalidate previously established evidence. Checking a
          Guard first does not freeze the value. If later schema code rewrites
          the original input, re-validate before trusting the earlier claim.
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
          is-kit Guard, Refine, and Check composition stays synchronous. This
          guide does not add asynchronous is-kit composition.
        </Paragraph>
      </GuideSection>

      <GuideSection title='Filtering semantics'>
        <Paragraph>
          Boolean acceptance, Guard narrowing, and Check evidence are different
          operations. Do not declare a type predicate that claims more than
          validation established.
        </Paragraph>
        <Paragraph>
          Boolean acceptance filtering keeps original values and does not narrow
          the array type:
        </Paragraph>
        <CodeBlock code={filterBoolean} language='ts' />
        <Paragraph>
          Guard filtering narrows because the Guard is a two-sided type
          predicate over the original input:
        </Paragraph>
        <CodeBlock code={filterGuard} language='ts' />
        <Paragraph>
          A Check can filter by boolean acceptance, but it does not narrow the
          array:
        </Paragraph>
        <CodeBlock code={filterCheck} language='ts' />
        <Paragraph>
          Successful Check evidence is available from parsing, which returns the
          original accepted value:
        </Paragraph>
        <CodeBlock code={parseCheck} language='ts' />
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

      <GuideSection title='Summary' className='border-t pt-8'>
        <GuideList>
          <li>
            Await Standard Schema validation and continue with{' '}
            <code>result.value</code>.
          </li>
          <li>
            Schema success is evidence about the returned output, not
            necessarily the original input.
          </li>
          <li>
            Do not wrap arbitrary schemas as Guards or output-bearing Checks.
          </li>
          <li>
            Guard-plus-acceptance composition is conditional on synchronous
            validation and preserved input evidence.
          </li>
          <li>
            Use Guards for type-narrowing filters. Boolean acceptance and Checks
            do not narrow.
          </li>
        </GuideList>
      </GuideSection>
      <GuidePager currentHref={GUIDE_PATHS.standardSchemaValidators} />
    </GuideArticle>
  );
}
