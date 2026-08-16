import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run } from '../../src/commands/list.js';
import { initStore, writeStore } from '../../src/core/store.js';
import { createTask, markDone, archiveTask } from '../../src/core/task.js';
import { DevTaskError } from '../../src/utils/errors.js';

async function makeInitializedProject() {
  const root = await mkdtemp(path.join(tmpdir(), 'devtask-cmd-list-test-'));
  await mkdir(path.join(root, '.git'));
  initStore(root);
  return root;
}

async function withCwd(root, fn) {
  const originalCwd = process.cwd();
  process.chdir(root);
  try {
    return await fn();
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

function seedTasks(root, tasks) {
  writeStore(root, { version: 1, next_id: tasks.length + 1, tasks });
}

test('list prints "No tasks found." for an empty project', async () => {
  const root = await makeInitializedProject();
  try {
    const output = await withCwd(root, () => captureStdout(() => run([])));
    assert.equal(output, 'No tasks found.\n');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('list excludes archived tasks by default', async () => {
  const root = await makeInitializedProject();
  try {
    const visible = createTask({ id: 1, title: 'visible' });
    const archived = archiveTask(createTask({ id: 2, title: 'gone' }));
    seedTasks(root, [visible, archived]);
    const output = await withCwd(root, () => captureStdout(() => run(['--format', 'json'])));
    const parsed = JSON.parse(output);
    assert.deepEqual(parsed.map((t) => t.id), [1]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('list filters by --priority', async () => {
  const root = await makeInitializedProject();
  try {
    seedTasks(root, [
      createTask({ id: 1, title: 'a', priority: 'high' }),
      createTask({ id: 2, title: 'b', priority: 'low' }),
    ]);
    const output = await withCwd(root, () =>
      captureStdout(() => run(['--priority', 'high', '--format', 'json'])),
    );
    assert.deepEqual(JSON.parse(output).map((t) => t.id), [1]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('list filters by --tag with OR semantics across repeated flags', async () => {
  const root = await makeInitializedProject();
  try {
    seedTasks(root, [
      createTask({ id: 1, title: 'a', tags: ['bug'] }),
      createTask({ id: 2, title: 'b', tags: ['docs'] }),
      createTask({ id: 3, title: 'c', tags: ['auth'] }),
    ]);
    const output = await withCwd(root, () =>
      captureStdout(() => run(['--tag', 'bug', '--tag', 'auth', '--format', 'json'])),
    );
    assert.deepEqual(JSON.parse(output).map((t) => t.id), [1, 3]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('list filters by --status', async () => {
  const root = await makeInitializedProject();
  try {
    seedTasks(root, [
      createTask({ id: 1, title: 'a' }),
      markDone(createTask({ id: 2, title: 'b' })),
    ]);
    const output = await withCwd(root, () =>
      captureStdout(() => run(['--status', 'done', '--format', 'json'])),
    );
    assert.deepEqual(JSON.parse(output).map((t) => t.id), [2]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('list filters by --overdue, excluding done tasks even if past due', async () => {
  const root = await makeInitializedProject();
  try {
    const overdueTodo = createTask({ id: 1, title: 'a', due: '2000-01-01' });
    const overdueDone = markDone(createTask({ id: 2, title: 'b', due: '2000-01-01' }));
    const futureDue = createTask({ id: 3, title: 'c', due: '2999-01-01' });
    seedTasks(root, [overdueTodo, overdueDone, futureDue]);
    const output = await withCwd(root, () => captureStdout(() => run(['--overdue', '--format', 'json'])));
    assert.deepEqual(JSON.parse(output).map((t) => t.id), [1]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('list rejects an invalid --format', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      assert.throws(() => run(['--format', 'xml']), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('list rejects an invalid --priority filter', async () => {
  const root = await makeInitializedProject();
  try {
    await withCwd(root, () => {
      assert.throws(() => run(['--priority', 'urgent']), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('list throws when the project is not initialized', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'devtask-cmd-list-uninit-test-'));
  try {
    await withCwd(root, () => {
      assert.throws(() => run([]), DevTaskError);
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
