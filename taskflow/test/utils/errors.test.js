import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DevTaskError, EXIT_CODE_SUCCESS, EXIT_CODE_ERROR } from '../../src/utils/errors.js';

test('DevTaskError defaults exitCode to 1', () => {
  const err = new DevTaskError('boom');
  assert.equal(err.exitCode, 1);
  assert.equal(err.message, 'boom');
  assert.equal(err.name, 'DevTaskError');
  assert.ok(err instanceof Error);
});

test('DevTaskError accepts a custom exitCode', () => {
  const err = new DevTaskError('boom', { exitCode: 2 });
  assert.equal(err.exitCode, 2);
});

test('exit code constants', () => {
  assert.equal(EXIT_CODE_SUCCESS, 0);
  assert.equal(EXIT_CODE_ERROR, 1);
});
