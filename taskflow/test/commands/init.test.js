import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run } from '../../src/commands/init.js';
import { isInitialized } from '../../src/core/project.js';
import { DevTaskError } from '../../src/utils/errors.js';

async function makeTempDir() {
  return mkdtemp(path.join(tmpdir(), 'devtask-cmd-init-test-'));
}

test('init creates .devtask/tasks.json in the current directory', async () => {
  const root = await makeTempDir();
  const originalCwd = process.cwd();
  try {
    process.chdir(root);
    run([]);
    assert.equal(isInitialized(root), true);
  } finally {
    process.chdir(originalCwd);
    await rm(root, { recursive: true, force: true });
  }
});

test('init throws when the project is already initialized', async () => {
  const root = await makeTempDir();
  const originalCwd = process.cwd();
  try {
    process.chdir(root);
    run([]);
    assert.throws(() => run([]), DevTaskError);
  } finally {
    process.chdir(originalCwd);
    await rm(root, { recursive: true, force: true });
  }
});
