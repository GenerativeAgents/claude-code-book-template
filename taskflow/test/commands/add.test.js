import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run } from '../../src/commands/add.js';
import { initStore, readStore } from '../../src/core/store.js';
import { DevTaskError } from '../../src/utils/errors.js';

async function makeInitializedProject() {
  const root = await mkdtemp(path.join(tmpdir(), 'devtask-cmd-add-test-'));
  await mkdir(path.join(root, '.git'));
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

test('add appends a new task with defaults', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      run(['Fix login bug']);
    });
    const { tasks } = readStore(root);
    assert.equal(tasks.length, 1);
    assert.equal(tasks[0].title, 'Fix login bug');
    assert.equal(tasks[0].priority, 'medium');
    assert.equal(tasks[0].status, 'todo');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('add accepts an unquoted multi-word title by joining positionals', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      run(['Fix', 'login', 'bug']);
    });
    const { tasks } = readStore(root);
    assert.equal(tasks[0].title, 'Fix login bug');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('add applies --priority, --tag (repeatable), --due, and --description', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      run(['Fix bug', '--priority', 'high', '--tag', 'bug', '--tag', 'auth', '--due', '2026-08-20', '--description', 'details']);
    });
    const { tasks } = readStore(root);
    assert.equal(tasks[0].priority, 'high');
    assert.deepEqual(tasks[0].tags, ['bug', 'auth']);
    assert.equal(tasks[0].due, '2026-08-20');
    assert.equal(tasks[0].description, 'details');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('add increments the id counter across multiple tasks', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      run(['First']);
      run(['Second']);
    });
    const { tasks, next_id: nextId } = readStore(root);
    assert.deepEqual(tasks.map((t) => t.id), [1, 2]);
    assert.equal(nextId, 3);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('add rejects an empty title', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      assert.throws(() => run([]), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('add rejects an invalid priority', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      assert.throws(() => run(['Fix bug', '--priority', 'urgent']), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('add throws when the project is not initialized', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'devtask-cmd-add-uninit-test-'));
  try {
    await withCwd(root, () => {
      assert.throws(() => run(['Fix bug']), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
