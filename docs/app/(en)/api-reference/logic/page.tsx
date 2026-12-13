import { ApiReferenceLayout } from '@/components/api-reference/api-reference-layout';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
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

const sampleOr = `import { or, define, isString, isNumber } from 'is-kit';

// Predicates are evaluated in the order supplied, and evaluation stops
// after the first predicate that passes — later predicates are never run.
const isId = or(isString, isNumber);
isId('user-1'); // true — isNumber is never called
isId(123); // true — isString runs first and fails, then isNumber passes

// When no predicate matches, every predicate is evaluated exactly once.
isId(true); // false — isString and isNumber both run

// An error thrown by an invoked predicate propagates unchanged, and
// later predicates are not evaluated.
const throwing = define<unknown>(() => {
  throw new Error('guard failed');
});
or(throwing, isString)('value'); // throws Error('guard failed')

// or() with no predicates rejects every value.
or()('value'); // false`;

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
            result is a Check.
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
