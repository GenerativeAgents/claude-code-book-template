import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatJson } from '../../src/formatters/json.js';
import { createTask } from '../../src/core/task.js';

test('formatJson renders an empty array for no tasks', () => {
  assert.equal(formatJson([]), '[]');
});

test('formatJson renders a compact JSON array preserving all task fields', () => {
  const task = createTask({ id: 1, title: 'Fix bug', priority: 'high', tags: ['bug'], due: '2026-08-20' });
  const output = formatJson([task]);
  assert.equal(output.includes('\n'), false);
  const parsed = JSON.parse(output);
  assert.deepEqual(parsed, [task]);
});
