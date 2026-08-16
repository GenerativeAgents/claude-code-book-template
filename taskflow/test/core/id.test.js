import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocateId } from '../../src/core/id.js';

test('allocateId returns the current counter as id and increments it', () => {
  assert.deepEqual(allocateId(1), { id: 1, nextId: 2 });
  assert.deepEqual(allocateId(7), { id: 7, nextId: 8 });
});
