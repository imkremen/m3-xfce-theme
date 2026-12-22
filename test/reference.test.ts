import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fingerprints, saved } from './reference.ts';

test('the Material themes are the same as before, to the byte', () => {
  assert.deepEqual(fingerprints(), saved());
});
