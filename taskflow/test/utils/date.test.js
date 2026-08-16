import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidDateString, isOverdue, todayDateString, nowISOString } from '../../src/utils/date.js';

test('isValidDateString accepts real calendar dates', () => {
  assert.equal(isValidDateString('2026-08-16'), true);
  assert.equal(isValidDateString('2024-02-29'), true); // leap year
});

test('isValidDateString rejects malformed or impossible dates', () => {
  assert.equal(isValidDateString('2026-13-01'), false);
  assert.equal(isValidDateString('2023-02-29'), false); // not a leap year
  assert.equal(isValidDateString('2026/08/16'), false);
  assert.equal(isValidDateString('not-a-date'), false);
  assert.equal(isValidDateString(''), false);
  // @ts-expect-error intentional non-string input
  assert.equal(isValidDateString(null), false);
});

test('isOverdue returns false when due is not set', () => {
  assert.equal(isOverdue(null, '2026-08-16'), false);
});

test('isOverdue compares against the reference date', () => {
  assert.equal(isOverdue('2026-08-01', '2026-08-16'), true);
  assert.equal(isOverdue('2026-08-16', '2026-08-16'), false);
  assert.equal(isOverdue('2026-08-20', '2026-08-16'), false);
});

test('todayDateString and nowISOString return well-formed values', () => {
  assert.match(todayDateString(), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(nowISOString(), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
});
