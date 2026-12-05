import { expectAssignable, expectType } from 'tsd';
import { isString, struct, toStandardSchema } from 'is-kit';
import type { Predicate } from 'is-kit';

// =============================================
// describe: toStandardSchema
// =============================================
// it: preserves input and output types for Standard Schema consumers
const schema = toStandardSchema(isString);
type Types = NonNullable<(typeof schema)['~standard']['types']>;
expectType<string>({} as Types['input']);
expectType<string>({} as Types['output']);
schema['~standard'].validate('value', { libraryOptions: {} });

// it: returns a synchronous success or failure result
type ValidationResult =
  | { readonly value: string; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<{ readonly message: string }> };
expectType<ValidationResult>(schema['~standard'].validate('value'));

// it: is structurally compatible with the Standard Schema v1 contract
type StandardSchemaV1<Input, Output> = {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
      options?:
        | { readonly libraryOptions?: Record<string, unknown> | undefined }
        | undefined
    ) =>
      | { readonly value: Output; readonly issues?: undefined }
      | { readonly issues: ReadonlyArray<{ readonly message: string }> }
      | Promise<
          | { readonly value: Output; readonly issues?: undefined }
          | { readonly issues: ReadonlyArray<{ readonly message: string }> }
        >;
    readonly types?:
      | { readonly input: Input; readonly output: Output }
      | undefined;
  };
};
expectAssignable<StandardSchemaV1<string, string>>(schema);

// it: leaves the adapted guard's own narrowing unchanged
const isUser = struct({ name: isString } as const);
const userSchema = toStandardSchema(isUser);
expectType<Predicate<Readonly<{ name: string }>>>(isUser);

declare let userCandidate: unknown;
if (isUser(userCandidate)) {
  expectType<Readonly<{ name: string }>>(userCandidate);
}

// it: carries the guard's narrowed type into the schema types
type UserTypes = NonNullable<(typeof userSchema)['~standard']['types']>;
expectType<Readonly<{ name: string }>>({} as UserTypes['input']);
expectType<Readonly<{ name: string }>>({} as UserTypes['output']);
