import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  findProjectRoot,
  devtaskDir,
  tasksFilePath,
  isInitialized,
  requireInitializedProject,
} from '../../src/core/project.js';
import { DevTaskError } from '../../src/utils/errors.js';

async function makeTempDir() {
  return mkdtemp(path.join(tmpdir(), 'devtask-project-test-'));
}

test('findProjectRoot finds an ancestor .git directory', async () => {
  const root = await makeTempDir();
  try {
    await mkdir(path.join(root, '.git'));
    const nested = path.join(root, 'src', 'nested');
    await mkdir(nested, { recursive: true });
    assert.equal(findProjectRoot(nested), root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('findProjectRoot falls back to startDir when no .git is found', async () => {
  const root = await makeTempDir();
  try {
    assert.equal(findProjectRoot(root), root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('devtaskDir and tasksFilePath build paths under the project root', () => {
  const root = '/example/project';
  assert.equal(devtaskDir(root), path.join(root, '.devtask'));
  assert.equal(tasksFilePath(root), path.join(root, '.devtask', 'tasks.json'));
});

test('isInitialized reflects whether tasks.json exists', async () => {
  const root = await makeTempDir();
  try {
    assert.equal(isInitialized(root), false);
    await mkdir(devtaskDir(root));
    await writeFile(tasksFilePath(root), '{}');
    assert.equal(isInitialized(root), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('requireInitializedProject throws DevTaskError when not initialized', async () => {
  const root = await makeTempDir();
  try {
    assert.throws(() => requireInitializedProject(root), DevTaskError);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('requireInitializedProject returns the project root when initialized', async () => {
  const root = await makeTempDir();
  try {
    await mkdir(devtaskDir(root));
    await writeFile(tasksFilePath(root), '{}');
    assert.equal(requireInitializedProject(root), root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
