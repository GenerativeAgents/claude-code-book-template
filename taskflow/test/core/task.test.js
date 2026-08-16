import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIORITY_VALUES,
  STATUS_VALUES,
  isValidPriority,
  isValidStatus,
  validateTitle,
  validatePriority,
  validateStatus,
  validateDue,
  validateTags,
  createTask,
  markDone,
  archiveTask,
} from '../../src/core/task.js';
import { DevTaskError } from '../../src/utils/errors.js';

test('PRIORITY_VALUES and STATUS_VALUES expose the three allowed values each', () => {
  assert.deepEqual(PRIORITY_VALUES, ['high', 'medium', 'low']);
  assert.deepEqual(STATUS_VALUES, ['todo', 'in_progress', 'done']);
});

test('isValidPriority / isValidStatus', () => {
  assert.equal(isValidPriority('high'), true);
  assert.equal(isValidPriority('urgent'), false);
  assert.equal(isValidStatus('in_progress'), true);
  assert.equal(isValidStatus('blocked'), false);
});

test('validateTitle trims and rejects empty titles', () => {
  assert.equal(validateTitle('  hello  '), 'hello');
  assert.throws(() => validateTitle(''), DevTaskError);
  assert.throws(() => validateTitle('   '), DevTaskError);
  assert.throws(() => validateTitle(undefined), DevTaskError);
});

test('validatePriority / validateStatus reject invalid values', () => {
  assert.equal(validatePriority('high'), 'high');
  assert.throws(() => validatePriority('urgent'), DevTaskError);
  assert.equal(validateStatus('done'), 'done');
  assert.throws(() => validateStatus('blocked'), DevTaskError);
});

test('validateDue accepts null/undefined and well-formed dates, rejects malformed ones', () => {
  assert.equal(validateDue(undefined), null);
  assert.equal(validateDue(null), null);
  assert.equal(validateDue('2026-08-20'), '2026-08-20');
  assert.throws(() => validateDue('20-08-2026'), DevTaskError);
});

test('validateTags dedupes, trims, and rejects non-string entries', () => {
  assert.deepEqual(validateTags(undefined), []);
  assert.deepEqual(validateTags([' bug ', 'bug', 'auth']), ['bug', 'auth']);
  assert.throws(() => validateTags(['bug', 42]), DevTaskError);
  assert.throws(() => validateTags('bug'), DevTaskError);
});

test('createTask builds a todo task with defaults', () => {
  const task = createTask({ id: 1, title: 'Write tests' });
  assert.equal(task.id, 1);
  assert.equal(task.title, 'Write tests');
  assert.equal(task.description, null);
  assert.equal(task.priority, 'medium');
  assert.deepEqual(task.tags, []);
  assert.equal(task.due, null);
  assert.equal(task.status, 'todo');
  assert.equal(task.archived, false);
  assert.equal(task.created_at, task.updated_at);
});

test('createTask propagates validation errors for bad input', () => {
  assert.throws(() => createTask({ id: 1, title: '' }), DevTaskError);
  assert.throws(() => createTask({ id: 1, title: 'x', priority: 'urgent' }), DevTaskError);
});

test('markDone transitions todo/in_progress to done and rejects already-done tasks', () => {
  const task = createTask({ id: 1, title: 'x' });
  const done = markDone(task);
  assert.equal(done.status, 'done');
  assert.equal(done.id, task.id);
  assert.match(done.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.throws(() => markDone(done), DevTaskError);
});

test('archiveTask marks a task as archived and rejects double-archiving', () => {
  const task = createTask({ id: 1, title: 'x' });
  const archived = archiveTask(task);
  assert.equal(archived.archived, true);
  assert.throws(() => archiveTask(archived), DevTaskError);
});
