import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { TextLink } from '@/components/ui/text-link';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.logic);

const sample = `import { and, constraint, isNumberPrimitive, isString, not, oneOfValues, or } from 'is-kit';

const isId = or(isString, isNumberPrimitive);
isId('user-1'); // true
isId(123); // true
not(isString)(123); // true

// Guard + Check → Check<unknown, number>
const positive = and(isNumberPrimitive, constraint((n: number) => n > 0));

// Check + Guard → Check<unknown, 1 | 2 | 3>
const smallChoice = and(positive, oneOfValues(1, 2, 3));

// Check + Check → Check<unknown, number>
const inRange = and(positive, constraint((n: number) => n <= 10));

function bounded(useStrictLimit: boolean) {
  const limit = useStrictLimit
    ? constraint((n: number) => n <= 5)
    : constraint((n: number | string) => typeof n === 'number' && n <= 10);
  return and(positive, limit); // Check<unknown, number>
}`;

const sampleAndAll = `import { andAll, isString } from 'is-kit';

const isArticleStatus = (value: string): value is 'draft' | 'published' =>
  value === 'draft' || value === 'published';
const isPublished = (value: 'draft' | 'published'): value is 'published' =>
  value === 'published';
const isPublishedStatus = andAll(isString, isArticleStatus, isPublished);

isPublishedStatus('published'); // true
isPublishedStatus('draft'); // false`;

const sampleGuardIn = `import { and, constraint, equals, guardIn, isNumberPrimitive, struct } from 'is-kit';

// Adapt a guard to a broader domain, then compose extra rules
type Circle = { kind: 'circle'; radius: number };
type Shape =
  | { kind: 'rect'; width: number; height: number }
  | Circle;

const isCircle = struct({
  kind: equals('circle' as const),
  radius: isNumberPrimitive,
});
// isCircle: Guard<Circle>

// Make it work as a refinement within Shape
const circleInShape = guardIn<Shape>()(isCircle); // Refine<Shape, Circle>

// Add a runtime-only rule (type stays Circle)
const positiveRadius = constraint((circle: Circle) => circle.radius > 0);

const validCircle = and(circleInShape, positiveRadius); // Check<Shape, Circle>

const shapeCircleValid: Shape = { kind: 'circle', radius: 10 };
const shapeCircleNegativeRadius: Shape = { kind: 'circle', radius: -1 };
const shapeRect: Shape = { kind: 'rect', width: 8, height: 5 };

validCircle(shapeCircleValid); // true
validCircle(shapeCircleNegativeRadius); // false (radius not positive)
validCircle(shapeRect); // false (not a circle)`;

const sampleOr = `import { or, define, isString, isNumberPrimitive } from 'is-kit';

// Predicates are evaluated in the order supplied, and evaluation stops
// after the first predicate that passes — later predicates are never run.
const isId = or(isString, isNumberPrimitive);
isId('user-1'); // true — stops at isString
isId(123); // true — passes isNumberPrimitive

// When no predicate matches, every predicate is evaluated exactly once.
isId(true); // false — both predicates run

// An error thrown by an invoked predicate propagates unchanged, and
// later predicates are not evaluated.
const throwing = define<unknown>(() => {
  throw new Error('guard failed');
});
or(throwing, isString)('value'); // throws Error('guard failed')

// or() with no predicates rejects every value.
or()('value'); // false`;

const troubleshootingInput = `import { and, isNumberPrimitive, isString } from 'is-kit';

const isOne = (value: number): value is 1 => value === 1;
// @ts-expect-error A number refinement cannot accept the string output.
and(isString, isOne);
const numberOne = and(isNumberPrimitive, isOne);
const stringOne = and(isString, (value: string): value is '1' => value === '1');`;

const troubleshootingOrder = `import { and, andAll, isString, type Guard } from 'is-kit';

const isStatus = (value: string): value is 'a' | 'b' => value === 'a' || value === 'b';
const isA = (value: 'a' | 'b'): value is 'a' => value === 'a';
// @ts-expect-error isA cannot accept every string.
andAll(isString, isA, isStatus);
const ordered = andAll(isString, isStatus, isA);
const status: Guard<'a' | 'b'> = and(isString, isStatus);
const explicit = andAll(status, isA);`;

const troubleshootingCheck = `import { and, constraint, isNumberPrimitive, safeParse, type Check, type Guard } from 'is-kit';

// @ts-expect-error A Check is not a two-sided Guard.
const positiveGuard: Guard<number> = and(isNumberPrimitive, constraint((n: number) => n > 0));
const positive: Check<unknown, number> = and(isNumberPrimitive, constraint((n: number) => n > 0));
const result = safeParse(positive, 3);
if (result.valid) result.value.toFixed();`;

export default function LogicPage() {
  return (
    <ApiReferenceLayout currentHref={API_REFERENCE_PATHS.logic}>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>logic</Heading>
          <Paragraph>
            <code>and</code> evaluates its precondition first and runs the
            condition only when the precondition passes. Either operand can be a
            Guard, Refinement, or Check. If either operand is a Check, the
            result is a Check. See{' '}
            <TextLink href='#composition-errors'>composition errors</TextLink>{' '}
            for help with TypeScript diagnostics.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
        <Paragraph>
          The composed Check accepts the first stage&apos;s input domain. Every
          possible success from the first stage must fit the second stage&apos;s
          input domain. With a conditional validator, that domain is shared by
          all alternatives. Both possible limits in the example accept numbers,
          so either can check the first stage&apos;s successful value.
        </Paragraph>
      </Stack>
      <Stack variant='section' gap='md' id='composition-errors'>
        <Heading variant='h2'>Troubleshooting composition errors</Heading>
        <Paragraph>
          When an overload fails, look for the first relevant input/output
          incompatibility: each stage must accept every value the previous stage
          can pass. Diagnostics vary by TypeScript version; the last overload
          alone may not explain the cause. Lines marked{' '}
          <code>@ts-expect-error</code> are intentionally invalid. Remove the
          directive to see the diagnostic.
        </Paragraph>
        <Paragraph>
          A number refinement cannot follow a string guard. Choose a number
          precondition, or use a typed callback that honestly refines strings. A
          representative diagnostic says{' '}
          <code>No overload matches this call</code> and points to incompatible
          string and number parameters.
        </Paragraph>
        <CodeBlock code={troubleshootingInput} language='ts' />
        <Paragraph>
          Put the refinement establishing a narrower status before the one that
          requires it. An explicitly typed intermediate Guard can make each
          stage clear. A representative overload diagnostic points out that a
          string cannot be passed to a refinement expecting the status union.
        </Paragraph>
        <CodeBlock code={troubleshootingOrder} language='ts' />
        <Paragraph>
          A positivity constraint rejects some numbers, so its result is a
          Check, not a two-sided Guard. Keep the inferred Check or annotate it,
          and use <code>safeParse</code> to obtain evidence on success. Use the
          number guard alone when only number narrowing is needed. An
          illustrative diagnostic says <code>Check&lt;unknown, number&gt;</code>{' '}
          is not assignable to <code>Guard&lt;number&gt;</code> because its
          signature must be a type predicate.
        </Paragraph>
        <CodeBlock code={troubleshootingCheck} language='ts' />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>or</Heading>
          <Paragraph>
            Predicates are evaluated in the order supplied, and evaluation stops
            after the first predicate that passes — later predicates are never
            run. When no predicate matches, every predicate is evaluated exactly
            once. An error thrown by an invoked predicate propagates unchanged,
            and <code>or()</code> with no predicates rejects every value.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleOr} />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>andAll</Heading>
          <Paragraph>
            Chain multiple refinements after a precondition. Steps are evaluated
            in order, and evaluation stops after the first failing step so later
            refinements are not invoked.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleAndAll} />
      </Stack>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h2'>guardIn</Heading>
          <Paragraph>
            Adapt a guard to a broader domain and keep composing.
          </Paragraph>
        </Stack>
        <CodeBlock language='ts' code={sampleGuardIn} />
      </Stack>
    </ApiReferenceLayout>
  );
}
