// WHY: `typedStruct`, `guardIn` and the `discriminatedUnion` factories take
// only a type argument. Plain JavaScript can still pass the inner arguments to
// that first call and get the inner function back instead of a guard. Used as
// a guard, it then throws an unrelated error or returns a function, which
// reads as true. Reading `arguments.length` once per factory call keeps the
// declared signatures and leaves the returned guards unchanged.

/**
 * Throws when a factory that takes only a type argument receives arguments.
 *
 * @param name Factory name shown in the error message.
 * @param parameters Parameters of the returned function, such as `guard`.
 * @param argumentCount `arguments.length` of the factory call.
 * @throws {TypeError} When the factory call received any argument.
 */
export const assertNoFactoryArguments = (
  name: string,
  parameters: string,
  argumentCount: number
): void => {
  if (argumentCount === 0) return;

  throw new TypeError(
    `${name} takes no arguments. Call it as ${name}()(${parameters}).`
  );
};
