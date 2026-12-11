import { expectError, expectType } from 'tsd';
import type { Predicate } from '../../src/types';
import {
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
  isInstanceOf
} from '../../src/core/object';

// =============================================
// describe: object guards (types)
// =============================================
expectType<Predicate<(...args: never[]) => unknown>>(isFunction);
expectType<Predicate<Record<PropertyKey, unknown>>>(isObject);
expectType<Predicate<Record<string, unknown>>>(isPlainObject);
expectType<Predicate<readonly unknown[]>>(isArray);
expectType<Predicate<Date>>(isDate);
expectType<Predicate<RegExp>>(isRegExp);
expectType<Predicate<Map<unknown, unknown>>>(isMap);
expectType<Predicate<Set<unknown>>>(isSet);
expectType<Predicate<WeakMap<object, unknown>>>(isWeakMap);
expectType<Predicate<WeakSet<object>>>(isWeakSet);
expectType<Predicate<PromiseLike<unknown>>>(isPromiseLike);
expectType<Predicate<Iterable<unknown>>>(isIterable);
expectType<Predicate<AsyncIterable<unknown>>>(isAsyncIterable);
expectType<Predicate<ArrayBuffer>>(isArrayBuffer);
expectType<Predicate<DataView>>(isDataView);
expectType<Predicate<ArrayBufferView>>(isTypedArray);
expectType<Predicate<Error>>(isError);
expectType<Predicate<URL>>(isURL);
expectType<Predicate<Blob>>(isBlob);
expectType<Predicate<File>>(isFile);

// =============================================
// describe: isIterable narrowing (types)
// =============================================
// it: keeps primitive strings in the positive branch and excludes them from the negative branch
const stringOrNumber = 'hello' as string | number;
if (isIterable(stringOrNumber)) {
  expectType<string>(stringOrNumber);
} else {
  expectType<number>(stringOrNumber);
}

// =============================================
// describe: isInstanceOf (types)
// =============================================
abstract class Animal {
  abstract speak(): string;
}

class Dog extends Animal {
  speak(): string {
    return 'woof';
  }
}

const isAnimal = isInstanceOf(Animal);
expectType<Predicate<Animal>>(isAnimal);

const candidate: unknown = new Dog();
if (isAnimal(candidate)) {
  expectType<Animal>(candidate);
}

class User {
  constructor(public name: string) {}
}

const isUser = isInstanceOf(User);
expectType<Predicate<User>>(isUser);

const userInput: unknown = new User('Alice');
if (isUser(userInput)) {
  expectType<User>(userInput);
  expectType<string>(userInput.name);
}

// it: constructors with optional, multiple, and rest parameters
class MultiParam {
  constructor(
    public required: string,
    public optional?: number,
    ...rest: boolean[]
  ) {}
}

const isMultiParam = isInstanceOf(MultiParam);
expectType<Predicate<MultiParam>>(isMultiParam);

// it: subclasses of abstract classes
class Cat extends Animal {
  speak(): string {
    return 'meow';
  }
}

const isCat = isInstanceOf(Cat);
expectType<Predicate<Cat>>(isCat);

// it: non-constructor values remain rejected at compile time
expectError(isInstanceOf(() => {}));
expectError(isInstanceOf(42));
