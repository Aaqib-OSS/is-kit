import { define } from './define';
import type { Guard } from '@/types';
import { getTag, OBJECT_TAG_ERROR } from '@/utils/object-tags';
import { isObjectPrototype } from '@/utils/object-prototype';

type ErrorConstructorWithIsError = ErrorConstructor & {
  isError?: (value: unknown) => boolean;
};

// WHY: DOM constructors such as URL and Blob are declared as constructor
// objects with a prototype, not as the full Function interface. The helper
// only needs the prototype for typing; it checks function-ness at runtime
// before using the value as the right-hand side of `instanceof`.
type InstanceCheckTarget<T> = { readonly prototype: T };

type AnyFunction = (...args: never[]) => unknown;

// WHY: The runtime brand check also accepts a typed array whose
// BYTES_PER_ELEMENT is shadowed or whose prototype was removed, so the type
// promises nothing about that member. Declaring it optional still keeps
// ArrayBufferView, and a DataView in a union, in the false branch: narrowing
// checks subtypes, and only a type that declares BYTES_PER_ELEMENT is one.
// The type is structural and cannot see the TypedArray brand; a value typed
// exactly DataView is assignable to it and leaves the false branch (#527).
type TypedArrayView = ArrayBufferView & {
  readonly BYTES_PER_ELEMENT?: unknown;
};

// WHY: `@__PURE__` lets unused brand guards drop this frozen sentinel during
// consumer tree-shaking without changing capture semantics when retained.
const BUILTIN_BRAND_SENTINEL = /* @__PURE__ */ Object.freeze({});
// WHY: Property reads are treated as impure by bundlers; a pure IIFE keeps the
// same module-init capture while allowing unused error-brand helpers to drop.
const nativeIsError = /* @__PURE__ */ (() =>
  (Error as ErrorConstructorWithIsError).isError)();

// WHY: Calling captured built-in intrinsics verifies internal slots. Unlike
// object tags, this rejects Symbol.toStringTag spoofing while still accepting
// cross-realm instances and subclasses.
const getIntrinsicGetter = (
  prototype: object,
  key: PropertyKey
): (() => unknown) => {
  const getter = Object.getOwnPropertyDescriptor(prototype, key)?.get;

  // WHY: Standard built-in accessors should always exist. Keeping the fallback
  // callable lets the exported guard remain total in a non-conforming runtime.
  return (
    getter ??
    (() => {
      throw new TypeError(`Missing intrinsic getter: ${String(key)}`);
    })
  );
};

const defineIntrinsicBrandGuard = <T>(
  checkBrand: (value: unknown) => unknown
): Guard<T> =>
  define<T>((value) => {
    try {
      checkBrand(value);
      return true;
    } catch {
      return false;
    }
  });

// WHY: Pure IIFEs preserve module-init intrinsic capture and let unused brand
// guards drop these property reads during consumer tree-shaking.
const dateGetTime = /* @__PURE__ */ (() => Date.prototype.getTime)();
const mapHas = /* @__PURE__ */ (() => Map.prototype.has)();
const setHas = /* @__PURE__ */ (() => Set.prototype.has)();
const weakMapHas = /* @__PURE__ */ (() => WeakMap.prototype.has)();
const weakSetHas = /* @__PURE__ */ (() => WeakSet.prototype.has)();
const regExpSource = /* @__PURE__ */ (() =>
  getIntrinsicGetter(RegExp.prototype, 'source'))();
const arrayBufferByteLength = /* @__PURE__ */ (() =>
  getIntrinsicGetter(ArrayBuffer.prototype, 'byteLength'))();
const dataViewBuffer = /* @__PURE__ */ (() =>
  getIntrinsicGetter(DataView.prototype, 'buffer'))();
const typedArrayName = /* @__PURE__ */ (() =>
  Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(Uint8Array.prototype),
    Symbol.toStringTag
  )?.get)();

const defineOptionalInstanceGuard = <T>(
  constructor: InstanceCheckTarget<T> | undefined
): Guard<T> =>
  constructor === undefined
    ? define<T>(() => false)
    : define<T>(
        (value) =>
          typeof constructor === 'function' && value instanceof constructor
      );

/**
 * Checks whether a value is a function.
 *
 * @returns Predicate narrowing to a callable value.
 */
export const isFunction = /* @__PURE__ */ define<AnyFunction>(
  (value) => typeof value === 'function'
);

/**
 * Checks for non-null objects (including arrays, dates, etc.).
 *
 * @returns Predicate narrowing to `Record<PropertyKey, unknown>`.
 */
export const isObject = /* @__PURE__ */ define<Record<PropertyKey, unknown>>(
  (value) => typeof value === 'object' && value !== null
);

const readObjectProperty = (value: unknown, key: PropertyKey): unknown => {
  if (!isObject(value) && !isFunction(value)) return undefined;
  return (value as Record<PropertyKey, unknown>)[key];
};

/**
 * Checks for plain objects created by object literals or `Object.create(null)`.
 *
 * @returns Predicate narrowing to `Record<string, unknown>`.
 */
export const isPlainObject = /* @__PURE__ */ define<Record<string, unknown>>(
  (value) => {
    if (!isObject(value)) return false;
    const proto = Object.getPrototypeOf(value);
    if (proto === null || proto === Object.prototype) return true;
    // WHY: A parent with a null prototype is only plain when it is a
    // cross-realm Object.prototype, not an arbitrary Object.create(null) parent.
    return Object.getPrototypeOf(proto) === null && isObjectPrototype(proto);
  }
);

/**
 * Checks whether a value is an array.
 *
 * @returns Predicate narrowing to `readonly unknown[]`.
 */
// WHY: Pure IIFE captures `Array.isArray` at module init (same pattern as
// numeric intrinsics) so unused imports drop without re-resolving each call.
export const isArray = /* @__PURE__ */ (() =>
  define<readonly unknown[]>(Array.isArray))();

/**
 * Checks whether a value is a valid `Date` instance (not `Invalid Date`).
 *
 * From `unknown`, success establishes a valid `Date`. An already-typed `Date`
 * can still fail when it is invalid; that failure does not mean the value left
 * the `Date` type. For validity alone on a known `Date`, use a boolean
 * condition or {@link constraint} rather than relying on false-branch narrowing.
 * @returns Predicate narrowing to `Date`.
 */
export const isDate = /* @__PURE__ */ define<Date>((value) => {
  try {
    return !Number.isNaN(dateGetTime.call(value));
  } catch {
    return false;
  }
});

/**
 * Checks whether a value is a `RegExp`.
 *
 * @returns Predicate narrowing to `RegExp`.
 */
export const isRegExp = /* @__PURE__ */ defineIntrinsicBrandGuard<RegExp>(
  (value) => regExpSource.call(value)
);

/**
 * Checks whether a value is a `Map`.
 *
 * @returns Predicate narrowing to `Map<unknown, unknown>`.
 */
export const isMap = /* @__PURE__ */ defineIntrinsicBrandGuard<
  Map<unknown, unknown>
>((value) => mapHas.call(value, BUILTIN_BRAND_SENTINEL));

/**
 * Checks whether a value is a `Set`.
 *
 * @returns Predicate narrowing to `Set<unknown>`.
 */
export const isSet = /* @__PURE__ */ defineIntrinsicBrandGuard<Set<unknown>>(
  (value) => setHas.call(value, BUILTIN_BRAND_SENTINEL)
);

/**
 * Checks whether a value is a `WeakMap`.
 *
 * @returns Predicate narrowing to `WeakMap<object, unknown>`.
 */
export const isWeakMap = /* @__PURE__ */ defineIntrinsicBrandGuard<
  WeakMap<object, unknown>
>((value) => weakMapHas.call(value, BUILTIN_BRAND_SENTINEL));

/**
 * Checks whether a value is a `WeakSet`.
 *
 * @returns Predicate narrowing to `WeakSet<object>`.
 */
export const isWeakSet = /* @__PURE__ */ defineIntrinsicBrandGuard<
  WeakSet<object>
>((value) => weakSetHas.call(value, BUILTIN_BRAND_SENTINEL));

/**
 * Checks whether a value is promise-like (has a `then` function).
 *
 * @returns Predicate narrowing to `PromiseLike<unknown>`.
 */
export const isPromiseLike = /* @__PURE__ */ define<PromiseLike<unknown>>(
  (value) => isFunction(readObjectProperty(value, 'then'))
);

/**
 * Checks whether a value implements the `Iterable` protocol.
 *
 * Accepts primitive strings and objects or functions whose `Symbol.iterator`
 * property is callable. Primitive strings are accepted because they implement
 * the iterable protocol through `String.prototype[Symbol.iterator]`.
 *
 * Only checks that the iterator method is callable; the method is never
 * invoked, so this does not guarantee that it returns a valid iterator or
 * that iteration will succeed.
 *
 * @returns Predicate narrowing to `Iterable<unknown>`.
 */
export const isIterable = /* @__PURE__ */ define<Iterable<unknown>>((value) =>
  isFunction(
    // WHY: Primitive strings are iterable but are not objects, so read their
    // iterator method directly instead of through the object-only helper.
    // Uses `typeof` rather than `isString` to avoid a circular import.
    typeof value === 'string'
      ? value[Symbol.iterator]
      : readObjectProperty(value, Symbol.iterator)
  )
);

/**
 * Checks whether a value implements the `AsyncIterable` protocol.
 *
 * Only checks that `Symbol.asyncIterator` is callable; the method is never
 * invoked, so this does not guarantee that it returns a valid async iterator.
 *
 * @returns Predicate narrowing to `AsyncIterable<unknown>`.
 */
export const isAsyncIterable = /* @__PURE__ */ define<AsyncIterable<unknown>>(
  (value) => isFunction(readObjectProperty(value, Symbol.asyncIterator))
);

/**
 * Checks whether a value is an `ArrayBuffer`.
 *
 * @returns Predicate narrowing to `ArrayBuffer`.
 */
export const isArrayBuffer =
  /* @__PURE__ */ defineIntrinsicBrandGuard<ArrayBuffer>((value) =>
    arrayBufferByteLength.call(value)
  );

/**
 * Checks whether a value is a `DataView`.
 *
 * @returns Predicate narrowing to `DataView`.
 */
// WHY: Preserve the non-generic spelling in emitted declarations for TS 5.4–5.6.
export const isDataView: Guard<DataView> =
  /* @__PURE__ */ defineIntrinsicBrandGuard((value) =>
    dataViewBuffer.call(value)
  );

/**
 * Checks whether a value is a typed array view (any `ArrayBufferView` except DataView).
 *
 * @returns Predicate narrowing to `ArrayBufferView & { readonly BYTES_PER_ELEMENT?: unknown }`.
 */
// WHY: The captured %TypedArray%.prototype @@toStringTag getter checks the
// internal TypedArray name without trusting a spoofable property. It returns
// undefined for DataView and other values instead of rejecting them by exception.
// WHY: Preserve the non-generic spelling in emitted declarations for TS 5.4–5.6.
export const isTypedArray: Guard<TypedArrayView> =
  /* @__PURE__ */ define<TypedArrayView>(
    (value) => typedArrayName?.call(value) !== undefined
  );

/**
 * Checks whether a value is an `Error`.
 *
 * @returns Predicate narrowing to `Error`.
 * @see https://github.com/necoz-oss/is-kit/issues/325
 */
// WHY: Error.isError verifies the internal Error brand across realms without
// trusting Symbol.toStringTag. Older runtimes lack it, so retain the tag
// fallback and its spoofing limitation there to preserve cross-realm compatibility.
export const isError = /* @__PURE__ */ define<Error>((value) => {
  try {
    return typeof nativeIsError === 'function'
      ? nativeIsError(value)
      : value instanceof Error || getTag(value) === OBJECT_TAG_ERROR;
  } catch {
    return false;
  }
});

/**
 * Checks whether a value is a `URL` (in environments with URL available).
 *
 * @returns Predicate narrowing to `URL` when supported; otherwise always false.
 */
export const isURL = /* @__PURE__ */ defineOptionalInstanceGuard<URL>(
  typeof URL === 'undefined' ? undefined : URL
);

/**
 * Checks whether a value is a `Blob` (in environments with Blob available).
 *
 * @returns Predicate narrowing to `Blob` when supported; otherwise always false.
 */
export const isBlob = /* @__PURE__ */ defineOptionalInstanceGuard<Blob>(
  typeof Blob === 'undefined' ? undefined : Blob
);

/**
 * Checks whether a value is a `File` (in environments with File available).
 *
 * @returns Predicate narrowing to `File` when supported; otherwise always false.
 */
export const isFile = /* @__PURE__ */ defineOptionalInstanceGuard<File>(
  typeof File === 'undefined' ? undefined : File
);

/**
 * Creates a guard that checks whether a value is an instance of `constructor`.
 *
 * @param constructor Constructor used as the right-hand side of `instanceof`.
 * @returns Predicate narrowing to `InstanceType<C>`.
 */
export const isInstanceOf = <
  C extends abstract new (...args: never[]) => unknown
>(
  constructor: C
): Guard<InstanceType<C>> =>
  define<InstanceType<C>>((value) => value instanceof constructor);
