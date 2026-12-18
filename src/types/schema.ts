import type { GuardedOf, Predicate } from './core';

/**
 * Marks a `struct` schema field as optional at the key level.
 */
export type OptionalSchemaField<G extends Predicate<unknown>> = Readonly<{
  optional: true;
  guard: G;
}>;

/**
 * Field accepted by `struct` schemas.
 */
export type SchemaField =
  | Predicate<unknown>
  | OptionalSchemaField<Predicate<unknown>>;

/**
 * Object schema consumed by `struct`.
 */
export type Schema = Readonly<Record<string, SchemaField>>;

/**
 * Configures object-key validation for `struct` and `typedStruct`.
 */
export type StructOptions = Readonly<{
  /** Rejects extra own enumerable string-key properties when enabled. */
  exact?: boolean;
}>;

/**
 * Object schema shape preserving concrete keys.
 */
export type SchemaShape<S extends object> = Readonly<{
  [K in keyof S]: SchemaField;
}>;

/**
 * Schema shape accepted by `struct`, limited to JavaScript string and numeric keys.
 *
 * Numeric keys are included because JavaScript normalizes them to string property
 * keys during enumeration. Symbol keys are excluded because `struct` does not
 * enumerate them at runtime.
 */
export type StructSchemaShape<S extends SchemaShape<S>> = Extract<
  keyof S,
  symbol
> extends never
  ? S
  : never;

type Simplify<T> = { [K in keyof T]: T[K] };

type InferSchemaField<F> =
  F extends Predicate<unknown>
    ? GuardedOf<F>
    : F extends OptionalSchemaField<infer G>
      ? GuardedOf<G>
      : never;

// WHY: `S[K] extends OptionalSchemaField<...>` is non-distributive, so a mixed
// required/optional union is classified as required even though runtime can
// accept a missing key. Distribute first and treat the key as optional when
// any supported alternative permits absence.
type HasOptionalSchemaDefinition<F> =
  F extends OptionalSchemaField<Predicate<unknown>> ? true : false;

type RequiredSchemaKeys<S extends SchemaShape<S>> = {
  [K in keyof S]-?: true extends HasOptionalSchemaDefinition<S[K]> ? never : K;
}[keyof S];

type OptionalSchemaKeys<S extends SchemaShape<S>> = {
  [K in keyof S]-?: true extends HasOptionalSchemaDefinition<S[K]> ? K : never;
}[keyof S];

/**
 * Infers the readonly object type produced by a `struct` schema.
 */
export type InferSchema<S extends SchemaShape<S>> = Simplify<
  {
    readonly [K in RequiredSchemaKeys<S>]: InferSchemaField<S[K]>;
  } & {
    readonly [K in OptionalSchemaKeys<S>]?: InferSchemaField<S[K]>;
  }
>;

/**
 * Extracts optional keys from an object type.
 */
export type OptionalObjectKeys<T> = {
  // WHY: The first condition identifies broad index-signature keys, which
  // existing consumers treat as optional. For concrete keys, comparing the
  // picked field with its required form detects the declared optional
  // modifier without consulting inherited Object.prototype members. Using
  // `never` avoids interference from those inherited members.
  [K in keyof T]-?: {} extends Record<K, never>
    ? K
    : Pick<T, K> extends Required<Pick<T, K>>
      ? never
      : K;
}[keyof T];

/**
 * Extracts required keys from an object type.
 */
export type RequiredObjectKeys<T> = Exclude<keyof T, OptionalObjectKeys<T>>;

/**
 * String-keyed schema shape checked against an existing object type by
 * `typedStruct`. Numeric and symbol properties are excluded.
 */
export type TypedStructShape<T extends object> = {
  readonly [K in Extract<RequiredObjectKeys<T>, string>]-?: Predicate<T[K]>;
} & {
  readonly [K in Extract<OptionalObjectKeys<T>, string>]-?: OptionalSchemaField<
    Predicate<T[K]>
  >;
};

/**
 * Keeps a schema type while rejecting keys outside the expected shape.
 */
export type NoExtraKeys<S, Shape> = S & {
  readonly [K in Exclude<keyof S, keyof Shape>]: never;
};

/**
 * Field set accepted by `typedStruct` for a target object type.
 */
export type TypedStructFields<
  T extends object,
  S extends TypedStructShape<T>
> = NoExtraKeys<S, TypedStructShape<T>>;
