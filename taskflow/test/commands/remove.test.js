import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run } from '../../src/commands/remove.js';
import { initStore, readStore, writeStore } from '../../src/core/store.js';
import { createTask, archiveTask } from '../../src/core/task.js';
import { DevTaskError } from '../../src/utils/errors.js';

async function makeInitializedProject() {
  const root = await mkdtemp(path.join(tmpdir(), 'devtask-cmd-remove-test-'));
  initStore(root);
  return root;
}

async function withCwd(root, fn) {
  const originalCwd = process.cwd();
  process.chdir(root);
  try {
    await fn();
  } finally {
    process.chdir(originalCwd);
  }
}

function seedTasks(root, tasks) {
  writeStore(root, { version: 1, next_id: tasks.length + 1, tasks });
}

test('remove archives the task by default, keeping it in the file', async () => {
  const root = await makeInitializedProject();
  try {
    seedTasks(root, [createTask({ id: 1, title: 'x' })]);
    await withCwd(root, () => run(['1']));
    const { tasks } = readStore(root);
    assert.equal(tasks.length, 1);
    assert.equal(tasks[0].archived, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('remove --hard deletes the task from the file entirely', async () => {
  const root = await makeInitializedProject();
  try {
    seedTasks(root, [createTask({ id: 1, title: 'x' }), createTask({ id: 2, title: 'y' })]);
    await withCwd(root, () => run(['1', '--hard']));
    const { tasks } = readStore(root);
    assert.deepEqual(tasks.map((t) => t.id), [2]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('remove throws when the task is already archived', async () => {
  const root = await makeInitializedProject();
  try {
    seedTasks(root, [archiveTask(createTask({ id: 1, title: 'x' }))]);
    await withCwd(root, () => {
      assert.throws(() => run(['1']), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('remove --hard works even on an already-archived task', async () => {
  const root = await makeInitializedProject();
  try {
    seedTasks(root, [archiveTask(createTask({ id: 1, title: 'x' }))]);
    await withCwd(root, () => run(['1', '--hard']));
    const { tasks } = readStore(root);
    assert.equal(tasks.length, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('remove throws when the id does not exist', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      assert.throws(() => run(['999']), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('remove throws when the project is not initialized', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'devtask-cmd-remove-uninit-test-'));
  try {
    await withCwd(root, () => {
      assert.throws(() => run(['1']), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
