const TYPESCRIPT_VERSION_PATTERN =
  /^(?:Version\s+)?(\d+)\.(\d+)(?:\.(\d+))?(?:[-+][0-9A-Za-z.-]+)?$/;

/**
 * Returns whether a TypeScript version includes the stable 7.1 AST API.
 * @param versionOutput Version string or `tsc --version` output.
 * @returns Whether TypeScript 7.1 or later is available.
 */
export const supportsTypeScript71Ast = (versionOutput) => {
  const match = TYPESCRIPT_VERSION_PATTERN.exec(versionOutput.trim());
  if (!match) {
    throw new Error(`Could not parse TypeScript version: ${versionOutput}`);
  }

  const major = Number(match[1]);
  const minor = Number(match[2]);
  return major > 7 || (major === 7 && minor >= 1);
};
