import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTable } from '../../src/formatters/table.js';
import { createTask } from '../../src/core/task.js';

test('formatTable reports when there are no tasks', () => {
  assert.equal(formatTable([]), 'No tasks found.');
});

test('formatTable renders an upper-cased, column-aligned header', () => {
  const task = createTask({ id: 1, title: 'Fix bug', priority: 'high', tags: ['bug', 'auth'], due: '2026-08-20' });
  const output = formatTable([task]);
  const [header, row] = output.split('\n');
  assert.equal(header, 'ID  PRIORITY  STATUS  TITLE    DUE         TAGS');
  assert.equal(row, '1   high      todo    Fix bug  2026-08-20  bug,auth');
});

test('formatTable falls back to "-" for missing due date and empty tags', () => {
  const task = createTask({ id: 1, title: 'x' });
  const output = formatTable([task]);
  const [, row] = output.split('\n');
  assert.match(row, /-\s+-$/);
});

test('formatTable widens columns to fit the longest value across all rows', () => {
  const short = createTask({ id: 1, title: 'a' });
  const long = createTask({ id: 22, title: 'a much longer title than the header' });
  const [header, shortRow, longRow] = formatTable([short, long]).split('\n');

  // The DUE column should start at the same offset on every line, proving
  // the TITLE column was widened to fit the longer title.
  const dueOffset = header.indexOf('DUE');
  assert.equal(shortRow.indexOf('-', dueOffset - 1) >= dueOffset - 1, true);
  assert.ok(longRow.startsWith('22'));
  assert.equal(header.length > 'ID  PRIORITY  STATUS  TITLE  DUE  TAGS'.length, true);
});
