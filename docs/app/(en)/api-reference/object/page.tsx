import { ApiReferencePager } from '@/components/api-reference/pager';
import { CodeBlock } from '@/components/code/code-block';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { API_REFERENCE_PATHS, createApiMetadata } from '@/lib/api-metadata';

export const metadata = createApiMetadata(API_REFERENCE_PATHS.object);

const sample = `import {
  isFunction,
  isObject,
  isPlainObject,
  isArray,
  isDate,
  isRegExp,
  isMap,
  isSet,
  isWeakMap,
  isWeakSet,
  isPromiseLike,
  isIterable,
  isAsyncIterable,
  isArrayBuffer,
  isDataView,
  isTypedArray,
  isError,
  isURL,
  isBlob,
  isFile,
  isInstanceOf,
} from 'is-kit';

// Function / Object basics
isFunction(() => {}); // true
isObject({}); // true
isObject(null); // false
isPlainObject({ a: 1 }); // true
isPlainObject(Object.create(null)); // true
class Custom {}
isPlainObject(new Custom()); // false
isPlainObject(Object.create(Object.create(null))); // false

// Collections
isArray([]); // true
isMap(new Map()); // true
isSet(new Set()); // true
isWeakMap(new WeakMap()); // true
isWeakSet(new WeakSet()); // true

// Date / RegExp
isDate(new Date()); // true
isDate(new Date('invalid')); // false
isRegExp(/abc/); // true

// Promise-like / Iterables
isPromiseLike(Promise.resolve()); // true
isPromiseLike({ then() {} }); // true
isIterable(new Set([1, 2, 3])); // true
isIterable('hello'); // true (primitive strings are iterable)
// Only checks for a callable Symbol.iterator; it is never invoked.
isIterable({ [Symbol.iterator]: () => 42 }); // true, but spreading it throws
const asyncGen = (async function* () { yield 1; })();
isAsyncIterable(asyncGen); // true

// Binary data
isArrayBuffer(new ArrayBuffer(8)); // true
isDataView(new DataView(new ArrayBuffer(8))); // true
isTypedArray(new Uint8Array([1, 2])); // true

// Errors and web types
isError(new Error('boom')); // true
isURL(new URL('https://example.com')); // true
isBlob(new Blob(['hi'])); // true
isFile(new File(['hi'], 'greeting.txt')); // true

// Constructor-based guard factory
class Animal {}
class Dog extends Animal {}
const isAnimal = isInstanceOf(Animal);
isAnimal(new Dog()); // true
isAnimal({}); // false`;

export default function ObjectPage() {
  return (
    <Stack variant='main' className='container mx-auto px-4 py-10' gap='xl'>
      <Stack variant='section' gap='md'>
        <Stack gap='xs'>
          <Heading variant='h1'>object</Heading>
          <Paragraph>
            Object/collection/structured data guards. Includes
            <code className='mx-1'>isInstanceOf</code> for creating reusable
            constructor-based guards. <code className='mx-1'>isURL</code>,{' '}
            <code className='mx-1'>isBlob</code>, and{' '}
            <code className='mx-1'>isFile</code> return <code>false</code> in
            runtimes that do not provide the corresponding constructor.
          </Paragraph>
          <Paragraph>
            <code className='mr-1'>isPlainObject</code> accepts ordinary plain
            objects, <code>null</code>-prototype objects (
            <code>Object.create(null)</code>), and plain objects created in
            other JavaScript realms. It rejects objects with custom prototypes,
            such as class instances or objects inheriting from a custom{' '}
            <code>null</code>-prototype parent.
          </Paragraph>
          <Paragraph>
            <code className='mr-1'>isIterable</code> and{' '}
            <code>isAsyncIterable</code> only check that{' '}
            <code>Symbol.iterator</code> or <code>Symbol.asyncIterator</code> is
            a callable method. They never invoke it, so passing the guard does
            not guarantee that the method returns a valid iterator or that
            iteration will succeed. <code className='mr-1'>isIterable</code>
            also accepts primitive strings, such as <code>'hello'</code>,
            because strings implement the iterable protocol; v1.17.1 and earlier
            returned <code>false</code> for them.
          </Paragraph>
        </Stack>
        <CodeBlock code={sample} language='ts' />
      </Stack>
      <ApiReferencePager currentHref={API_REFERENCE_PATHS.object} />
    </Stack>
  );
}
