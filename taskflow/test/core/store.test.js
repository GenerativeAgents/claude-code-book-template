import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  initStore,
  readStore,
  writeStore,
  withStore,
  acquireLock,
  releaseLock,
} from '../../src/core/store.js';
import { tasksFilePath } from '../../src/core/project.js';
import { DevTaskError } from '../../src/utils/errors.js';

const STORE_MODULE_URL = new URL('../../src/core/store.js', import.meta.url);

async function makeTempDir() {
  return mkdtemp(path.join(tmpdir(), 'devtask-store-test-'));
}

test('initStore creates .devtask/tasks.json with the initial empty state', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    assert.ok(existsSync(tasksFilePath(root)));
    const data = readStore(root);
    assert.deepEqual(data, { version: 1, next_id: 1, tasks: [] });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('initStore throws when already initialized', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    assert.throws(() => initStore(root), DevTaskError);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('writeStore round-trips data through readStore', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    const next = { version: 1, next_id: 2, tasks: [{ id: 1, title: 'x' }] };
    writeStore(root, /** @type {any} */ (next));
    assert.deepEqual(readStore(root), next);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('writeStore keeps a single-generation backup of the previous contents', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    const first = readStore(root);
    writeStore(root, { version: 1, next_id: 5, tasks: [] });
    const backupPath = `${tasksFilePath(root)}.bak`;
    assert.ok(existsSync(backupPath));
    const backupContents = JSON.parse(await readFile(backupPath, 'utf8'));
    assert.deepEqual(backupContents, first);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('readStore rejects an unsupported schema version', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    await writeFile(tasksFilePath(root), JSON.stringify({ version: 2, next_id: 1, tasks: [] }));
    assert.throws(() => readStore(root), DevTaskError);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('readStore rejects malformed JSON', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    await writeFile(tasksFilePath(root), '{ not valid json');
    assert.throws(() => readStore(root), DevTaskError);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('withStore persists the updater result and returns its result value', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    const result = withStore(root, (store) => ({
      store: { ...store, next_id: store.next_id + 1, tasks: [{ id: 1, title: 'added' }] },
      result: 'created',
    }));
    assert.equal(result, 'created');
    assert.deepEqual(readStore(root).tasks, [{ id: 1, title: 'added' }]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('withStore releases the lock even when the updater throws', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    assert.throws(() => {
      withStore(root, () => {
        throw new DevTaskError('boom');
      });
    }, DevTaskError);
    assert.equal(existsSync(`${tasksFilePath(root)}.lock`), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('acquireLock throws after exhausting retries when the lock is already held', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    acquireLock(root); // held by "another process" for the rest of this test
    assert.throws(() => acquireLock(root), DevTaskError);
    releaseLock(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('acquireLock blocks until a concurrent process releases the lock', async () => {
  const root = await makeTempDir();
  try {
    initStore(root);
    const scriptPath = path.join(root, 'hold-lock.mjs');
    const HOLD_MS = 300;
    await writeFile(
      scriptPath,
      [
        `import { acquireLock, releaseLock } from '${STORE_MODULE_URL.href}';`,
        `const root = process.argv[2];`,
        `acquireLock(root);`,
        `process.stdout.write('ACQUIRED\\n');`,
        `const start = Date.now();`,
        `while (Date.now() - start < ${HOLD_MS}) { /* hold the lock */ }`,
        `releaseLock(root);`,
      ].join('\n'),
    );
    const child = spawn(process.execPath, [scriptPath, root]);
    let stderrOutput = '';
    child.stderr.on('data', (chunk) => {
      stderrOutput += chunk.toString();
    });

    // Synchronize on the child's own signal that it holds the lock, rather
    // than a fixed timer, so this test isn't flaky under system load.
    await new Promise((resolve, reject) => {
      child.stdout.once('data', (chunk) => {
        if (chunk.toString().includes('ACQUIRED')) {
          resolve(undefined);
        }
      });
      child.once('error', reject);
      child.once('exit', (code) => {
        if (code !== 0) {
          reject(new Error(`child exited early with code ${code}: ${stderrOutput}`));
        }
      });
    });

    const start = Date.now();
    acquireLock(root); // should block until the child process releases it
    const elapsed = Date.now() - start;
    releaseLock(root);

    assert.ok(
      elapsed >= HOLD_MS / 2,
      `expected to wait for the concurrent lock holder, only waited ${elapsed}ms`,
    );

    await new Promise((resolve) => child.on('exit', resolve));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
