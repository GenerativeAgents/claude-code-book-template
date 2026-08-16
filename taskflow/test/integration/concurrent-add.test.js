import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readStore } from '../../src/core/store.js';

const execFileAsync = promisify(execFile);
const BIN_PATH = new URL('../../bin/devtask.js', import.meta.url).pathname;
const CONCURRENT_ADDS = 8;

test(
  'concurrent `devtask add` invocations from separate processes do not lose data or duplicate ids',
  async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'devtask-integration-concurrent-'));
    try {
      await execFileAsync(process.execPath, [BIN_PATH, 'init'], { cwd: root });

      const additions = Array.from({ length: CONCURRENT_ADDS }, (_, i) =>
        execFileAsync(process.execPath, [BIN_PATH, 'add', `Task ${i}`], { cwd: root }),
      );
      await Promise.all(additions);

      const { tasks, next_id: nextId } = readStore(root);
      assert.equal(tasks.length, CONCURRENT_ADDS);

      const ids = tasks.map((t) => t.id).sort((a, b) => a - b);
      const uniqueIds = new Set(ids);
      assert.equal(uniqueIds.size, CONCURRENT_ADDS, `expected ${CONCURRENT_ADDS} unique ids, got: ${ids}`);
      assert.deepEqual(ids, Array.from({ length: CONCURRENT_ADDS }, (_, i) => i + 1));
      assert.equal(nextId, CONCURRENT_ADDS + 1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  },
);
