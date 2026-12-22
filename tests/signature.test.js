import test from 'node:test';
import assert from 'node:assert/strict';
import { createSignature, normalizeFailure } from '../src/index.js';

test('normalizes volatile numbers and paths', () => {
  const one = normalizeFailure(
    'AssertionError at /build/run/42/test.js:123 after commit 12abcdef123456'
  );
  const two = normalizeFailure(
    'AssertionError at /build/run/99/test.js:456 after commit 98fedcb987654'
  );

  assert.equal(createSignature(one), createSignature(two));
});

test('distinguishes different failure summaries', () => {
  const one = createSignature('Timeout waiting for database connection');
  const two = createSignature('Authentication token expired');

  assert.notEqual(one, two);
});
