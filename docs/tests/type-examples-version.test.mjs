import assert from 'node:assert/strict';
import test from 'node:test';

import { supportsTypeScript71Ast } from './typescript-version.mjs';

test('enables TypeScript 7.1 AST examples starting at TypeScript 7.1', () => {
  assert.equal(supportsTypeScript71Ast('Version 6.0.3'), false);
  assert.equal(supportsTypeScript71Ast('Version 7.0.2'), false);
  assert.equal(supportsTypeScript71Ast('Version 7.1.2'), true);
  assert.equal(supportsTypeScript71Ast('Version 7.12.0'), true);
});

test('parses package, prerelease, and build version strings', () => {
  assert.equal(supportsTypeScript71Ast('6.0.3'), false);
  assert.equal(supportsTypeScript71Ast('Version 7.1.0-dev.20261220.1'), true);
  assert.equal(supportsTypeScript71Ast('Version 7.1.2+build.1'), true);
});

test('rejects unrecognized compiler version output', () => {
  assert.throws(
    () => supportsTypeScript71Ast('TypeScript version unknown'),
    /Could not parse TypeScript version/
  );
});
