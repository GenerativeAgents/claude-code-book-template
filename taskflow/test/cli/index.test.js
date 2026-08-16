import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { main } from '../../src/cli/index.js';
import { initStore } from '../../src/core/store.js';

async function makeInitializedProject() {
  const root = await mkdtemp(path.join(tmpdir(), 'devtask-cli-test-'));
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

/** @param {() => number} fn */
function captureOutput(fn) {
  const originalOut = process.stdout.write.bind(process.stdout);
  const originalErr = process.stderr.write.bind(process.stderr);
  let stdout = '';
  let stderr = '';
  process.stdout.write = (chunk) => {
    stdout += chunk;
    return true;
  };
  process.stderr.write = (chunk) => {
    stderr += chunk;
    return true;
  };
  let exitCode;
  try {
    exitCode = fn();
  } finally {
    process.stdout.write = originalOut;
    process.stderr.write = originalErr;
  }
  return { stdout, stderr, exitCode };
}

test('main with no arguments prints global help and exits 0', () => {
  const { stdout, exitCode } = captureOutput(() => main([]));
  assert.match(stdout, /Usage: devtask <command>/);
  assert.match(stdout, /init/);
  assert.match(stdout, /add/);
  assert.equal(exitCode, 0);
});

test('main --help prints global help and exits 0', () => {
  const { stdout, exitCode } = captureOutput(() => main(['--help']));
  assert.match(stdout, /Usage: devtask <command>/);
  assert.equal(exitCode, 0);
});

test('main with an unknown command prints an error and help, exits 1', () => {
  const { stdout, stderr, exitCode } = captureOutput(() => main(['bogus']));
  assert.match(stderr, /Unknown command "bogus"/);
  assert.match(stdout, /Usage: devtask <command>/);
  assert.equal(exitCode, 1);
});

test('main <command> --help prints command usage and exits 0', () => {
  const { stdout, exitCode } = captureOutput(() => main(['add', '--help']));
  assert.match(stdout, /Usage: devtask add/);
  assert.equal(exitCode, 0);
});

test('main dispatches to the command and exits 0 on success', async () => {
  const root = await makeInitializedProject();
  try {
    const { stdout, exitCode } = await withCwd(root, () =>
      captureOutput(() => main(['add', 'Fix bug'])),
    );
    assert.match(stdout, /Added task #1: Fix bug/);
    assert.equal(exitCode, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('main converts a DevTaskError into a stderr message and its exit code', async () => {
  const root = await makeInitializedProject();
  try {
    const { stderr, exitCode } = await withCwd(root, () =>
      captureOutput(() => main(['done', '999'])),
    );
    assert.match(stderr, /Error: Task #999 not found\./);
    assert.equal(exitCode, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('main converts an unexpected (non-DevTaskError) error into a generic stderr message and exits 1', async () => {
  const root = await makeInitializedProject();
  try {
    const { stderr, exitCode } = await withCwd(root, () =>
      captureOutput(() => main(['add', 'title', '--bogus'])),
    );
    assert.match(stderr, /Unexpected error:/);
    assert.equal(exitCode, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
