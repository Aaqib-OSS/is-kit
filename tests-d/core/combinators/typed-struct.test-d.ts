import { expectAssignable, expectError, expectType } from 'tsd';
import {
  arrayOf,
  oneOfValues,
  optionalKey,
  typedStruct
} from '@/core/combinators';
import { nullable, optional } from '@/core/nullish';
import { isBoolean, isNumber, isString } from '@/core/primitive';
import type { Predicate } from '@/types';
import type {
  NoExtraKeys,
  OptionalObjectKeys,
  RequiredObjectKeys,
  StructOptions,
  TypedStructFields,
  TypedStructShape
} from 'is-kit';

type User = {
  /** Stable identifier returned for the user. */
  id: string;
  /** Display name shown for the user. */
  name: string;
  /** Optional age supplied by the user profile. */
  age?: number;
};

type ApiResponse<
  Path extends string,
  Method extends string
> = Path extends '/users/{id}' ? (Method extends 'get' ? User : never) : never;

type ApiQueryParam<
  Path extends string,
  Method extends string
> = Path extends '/users/{id}'
  ? Method extends 'get'
    ? {
        /** Whether related posts should be included in the response. */
        includePosts?: boolean;
      }
    : never
  : never;

type ApiPathParam<
  Path extends string,
  Method extends string
> = Path extends '/users/{id}'
  ? Method extends 'get'
    ? {
        /** User identifier extracted from the request path. */
        id: string;
      }
    : never
  : never;

// =============================================
// describe: typedStruct
// =============================================
// it: checks struct fields against a target object type
const isUser = typedStruct<User>()({
  id: isString,
  name: isString,
  age: optionalKey(isNumber)
});
expectType<Predicate<Readonly<User>>>(isUser);

// it: can check hand-written guards against generated API-like types
type UserResponse = ApiResponse<'/users/{id}', 'get'>;
const isUserResponse = typedStruct<UserResponse>()({
  id: isString,
  name: isString,
  age: optionalKey(isNumber)
});
expectType<Predicate<Readonly<UserResponse>>>(isUserResponse);

const isUserQuery = typedStruct<ApiQueryParam<'/users/{id}', 'get'>>()({
  includePosts: optionalKey(isBoolean)
});
expectType<Predicate<Readonly<{ includePosts?: boolean }>>>(isUserQuery);

const isUserPathParams = typedStruct<ApiPathParam<'/users/{id}', 'get'>>()({
  id: isString
});
expectType<Predicate<Readonly<{ id: string }>>>(isUserPathParams);

// it: supports readonly, nullable, and nested generated API response fields
type GeneratedUserResponse = {
  /** Stable identifier returned by the generated API client. */
  readonly id: string;
  /** Nullable public profile associated with the user. */
  readonly profile: {
    /** Name rendered in public profile views. */
    readonly displayName: string;
    /** Optional profile biography represented as a nullable value. */
    readonly bio: string | null;
  } | null;
  /** Immutable labels attached to the user. */
  readonly tags: readonly string[];
  /** Optional nullable metadata returned for privileged requests. */
  readonly metadata?: {
    /** Whether the user passed the verification process. */
    readonly verified: boolean;
  } | null;
};

const isGeneratedProfile = typedStruct<
  NonNullable<GeneratedUserResponse['profile']>
>()({
  displayName: isString,
  bio: nullable(isString)
});

const isGeneratedMetadata = typedStruct<
  NonNullable<GeneratedUserResponse['metadata']>
>()({
  verified: isBoolean
});

const isGeneratedUserResponse = typedStruct<GeneratedUserResponse>()({
  id: isString,
  profile: nullable(isGeneratedProfile),
  tags: arrayOf(isString),
  metadata: optionalKey(nullable(isGeneratedMetadata))
});
expectType<Predicate<Readonly<GeneratedUserResponse>>>(isGeneratedUserResponse);

// it: preserves field guards that narrow beyond the target field types
type Content = {
  /** Discriminator identifying the content representation. */
  kind: string;
  /** Content payload before a guard narrows its representation. */
  value: string | number;
  /** Optional label before a guard narrows its representation. */
  label?: string | number;
};

const isTextContent = typedStruct<Content>()({
  kind: oneOfValues('text'),
  value: isString,
  label: optionalKey(isString)
});
expectType<
  Predicate<Readonly<{ kind: 'text'; value: string; label?: string }>>
>(isTextContent);
expectAssignable<Predicate<Readonly<Content>>>(isTextContent);

// it: takes the fields only in the second call
// @ts-expect-error: The first call only receives the target type.
typedStruct<User>({ id: isString, name: isString });

// =============================================
// describe: public type exports
// =============================================
// it: exposes typedStruct schema helper types from the package entrypoint
type PublicUserShape = TypedStructShape<User>;
type PublicUserFields = TypedStructFields<User, PublicUserShape>;
type PublicUserRequiredKeys = RequiredObjectKeys<User>;
type PublicUserOptionalKeys = OptionalObjectKeys<User>;
type PublicUserNoExtraKeys = NoExtraKeys<{ id: string }, { id: unknown }>;
const publicStructOptions: StructOptions = { exact: true };

expectAssignable<PublicUserShape>({
  id: isString,
  name: isString,
  age: optionalKey(isNumber)
});
expectAssignable<PublicUserFields>({
  id: isString,
  name: isString,
  age: optionalKey(isNumber)
});
expectAssignable<PublicUserRequiredKeys>('id');
expectAssignable<PublicUserRequiredKeys>('name');
expectType<PublicUserOptionalKeys>('age');
expectAssignable<PublicUserNoExtraKeys>({ id: 'user-1' });
expectType<StructOptions>(publicStructOptions);

typedStruct<User>()(
  {
    id: isString,
    name: isString,
    age: optionalKey(isNumber)
  },
  publicStructOptions
);

// it: rejects missing required keys
// @ts-expect-error: typedStruct must reject missing required fields.
typedStruct<User>()({
  id: isString,
  age: optionalKey(isNumber)
});

// it: rejects missing optional keys so type drift stays visible
// @ts-expect-error: typedStruct must reject omitted optional fields.
typedStruct<User>()({
  id: isString,
  name: isString
});

// it: rejects incompatible guards
typedStruct<User>()({
  id: isString,
  // @ts-expect-error: typedStruct must reject guards incompatible with the target field.
  name: isNumber,
  age: optionalKey(isNumber)
});

// it: rejects extra struct fields
typedStruct<User>()({
  id: isString,
  name: isString,
  age: optionalKey(isNumber),
  // @ts-expect-error: typedStruct must reject fields outside the target type.
  active: isBoolean
});

// it: preserves optional Object-compatible method fields
const knownMethod = () => 'ok';
const optionalMethod = typedStruct<{ toString?: () => string }>()({
  toString: optionalKey(
    (value: unknown): value is () => string => value === knownMethod
  )
});
expectType<Predicate<Readonly<{ toString?: () => string }>>>(optionalMethod);

// it: classifies optional keys overlapping Object.prototype members
type PrototypeShape = {
  toString?: string;
  valueOf?: number;
  constructor?: string;
  hasOwnProperty?: boolean;
  required: string | undefined;
  readonly label?: string;
};
expectType<OptionalObjectKeys<PrototypeShape>>(
  null as unknown as
    | 'toString'
    | 'valueOf'
    | 'constructor'
    | 'hasOwnProperty'
    | 'label'
);
expectType<RequiredObjectKeys<PrototypeShape>>(
  null as unknown as 'required'
);
expectType<OptionalObjectKeys<{ toString: string }>>(
  null as unknown as never
);
const prototypeGuard = typedStruct<{ toString?: string }>()({
  toString: optionalKey(isString)
});
expectType<Predicate<Readonly<{ toString?: string }>>>(prototypeGuard);

// it: keeps required Object-compatible methods and undefined values required
type RequiredPrototypeShape = {
  toString: () => string;
  valueOf?: () => number;
  required: string | undefined;
};
expectType<OptionalObjectKeys<RequiredPrototypeShape>>(
  null as unknown as 'valueOf'
);
expectType<RequiredObjectKeys<RequiredPrototypeShape>>(
  null as unknown as 'toString' | 'required'
);
const requiredMethod = typedStruct<{ toString: () => string }>()({
  toString: (value: unknown): value is () => string => value === knownMethod
});
expectType<Predicate<Readonly<{ toString: () => string }>>>(requiredMethod);

// it: preserves index signatures as optional keys
expectType<OptionalObjectKeys<Record<string, string>>>(
  null as unknown as string
);
expectType<RequiredObjectKeys<Record<string, string>>>(
  null as unknown as never
);
expectType<OptionalObjectKeys<Record<number, string>>>(
  null as unknown as number
);
expectType<RequiredObjectKeys<Record<number, string>>>(
  null as unknown as never
);
expectType<OptionalObjectKeys<Record<symbol, string>>>(
  null as unknown as symbol
);
expectType<RequiredObjectKeys<Record<symbol, string>>>(
  null as unknown as never
);
expectType<OptionalObjectKeys<Record<`item-${string}`, string>>>(
  null as unknown as `item-${string}`
);
expectType<RequiredObjectKeys<Record<`item-${string}`, string>>>(
  null as unknown as never
);
expectType<
  OptionalObjectKeys<{ id: string; [key: `item-${string}`]: string }>
>(null as unknown as `item-${string}`);
expectType<
  RequiredObjectKeys<{ id: string; [key: `item-${string}`]: string }>
>(null as unknown as 'id');
expectType<OptionalObjectKeys<{ id: string; [key: number]: string }>>(
  null as unknown as number
);
expectType<RequiredObjectKeys<{ id: string; [key: number]: string }>>(
  null as unknown as 'id'
);

// it: classifies representative union keys
type DiscriminatedUnion =
  | { kind: 'text'; value?: string }
  | { kind: 'count'; value: number };
expectType<OptionalObjectKeys<DiscriminatedUnion>>(
  null as unknown as 'value'
);
expectType<RequiredObjectKeys<DiscriminatedUnion>>(
  null as unknown as 'kind'
);
type DisjointUnion =
  | { id: string; label?: string }
  | { id: string; count: number };
expectType<OptionalObjectKeys<DisjointUnion>>(null as unknown as never);
expectType<RequiredObjectKeys<DisjointUnion>>(null as unknown as 'id');
type PrototypeUnion = { toString?: string } | { toString: string };
expectType<OptionalObjectKeys<PrototypeUnion>>(
  null as unknown as 'toString'
);
expectType<RequiredObjectKeys<PrototypeUnion>>(null as unknown as never);
type IndexUnion = Record<string, string> | Record<string, number>;
expectType<OptionalObjectKeys<IndexUnion>>(null as unknown as string);
expectType<RequiredObjectKeys<IndexUnion>>(null as unknown as never);

// it: preserves typedStruct usage with a string index signature
const indexedGuard = typedStruct<Record<string, string>>()({
  name: optionalKey(isString)
});
expectType<Predicate<Readonly<{ name?: string }>>>(indexedGuard);

// it: rejects mixed optional/required fields without weakening constraints
expectError(
  typedStruct<{ tag: string }>()({
    tag: Math.random() > 0.5 ? optionalKey(isString) : isString
  })
);
expectError(
  typedStruct<{ tag?: string }>()({
    tag: Math.random() > 0.5 ? optionalKey(isString) : isString
  })
);
expectError(
  typedStruct<{ tag: string | undefined }>()({
    tag: optionalKey(isString)
  })
);

const requiredUndefinedTarget = typedStruct<{ tag: string | undefined }>()({
  tag: optional(isString)
});
expectType<Predicate<Readonly<{ tag: string | undefined }>>>(
  requiredUndefinedTarget
);
const optionalUndefinedTarget = typedStruct<{
  tag?: string | undefined;
}>()({
  tag: optionalKey(optional(isString))
});
expectType<Predicate<Readonly<{ tag?: string | undefined }>>>(
  optionalUndefinedTarget
);
