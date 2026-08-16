import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run as runList } from '../../src/commands/list.js';
import { initStore, writeStore } from '../../src/core/store.js';
import { createTask } from '../../src/core/task.js';

const EXPECTED_KEYS = [
  'id',
  'title',
  'description',
  'priority',
  'tags',
  'due',
  'status',
  'archived',
  'created_at',
  'updated_at',
].sort();

async function withCwd(root, fn) {
  const originalCwd = process.cwd();
  process.chdir(root);
  try {
    return fn();
  } finally {
    process.chdir(originalCwd);
  }
}

function captureStdout(fn) {
  const original = process.stdout.write.bind(process.stdout);
  let output = '';
  process.stdout.write = (chunk) => {
    output += chunk;
    return true;
  };
  try {
    fn();
  } finally {
    process.stdout.write = original;
  }
  return output;
}

test('`devtask list --format json` output matches the documented tasks.json field schema', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'devtask-integration-json-schema-'));
  try {
    initStore(root);
    writeStore(root, {
      version: 1,
      next_id: 2,
      tasks: [createTask({ id: 1, title: 'x', priority: 'high', tags: ['bug'], due: '2026-08-20' })],
    });

    const output = await withCwd(root, () => captureStdout(() => runList(['--format', 'json'])));
    const parsed = JSON.parse(output);

    assert.equal(Array.isArray(parsed), true);
    assert.equal(parsed.length, 1);
    assert.deepEqual(Object.keys(parsed[0]).sort(), EXPECTED_KEYS);
    // internal-only store fields (e.g. next_id) must never leak into output
    assert.equal('next_id' in parsed[0], false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
