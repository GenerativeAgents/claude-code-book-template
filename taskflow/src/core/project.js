import { existsSync } from 'node:fs';
import path from 'node:path';
import { DevTaskError } from '../utils/errors.js';

const DEVTASK_DIR_NAME = '.devtask';
const GIT_DIR_NAME = '.git';

/**
 * Walks up from `startDir` looking for a `.git` directory/file, returning
 * the first ancestor (including `startDir` itself) that has one. Falls
 * back to `startDir` when no `.git` is found anywhere above it.
 * @param {string} startDir
 * @returns {string}
 */
export function findProjectRoot(startDir) {
  let current = path.resolve(startDir);
  while (true) {
    if (existsSync(path.join(current, GIT_DIR_NAME))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return path.resolve(startDir);
    }
    current = parent;
  }
}

/**
 * @param {string} projectRoot
 * @returns {string} absolute path to the project's `.devtask` directory
 */
export function devtaskDir(projectRoot) {
  return path.join(projectRoot, DEVTASK_DIR_NAME);
}

/**
 * @param {string} projectRoot
 * @returns {string} absolute path to the project's `tasks.json`
 */
export function tasksFilePath(projectRoot) {
  return path.join(devtaskDir(projectRoot), 'tasks.json');
}

/**
 * @param {string} projectRoot
 * @returns {boolean}
 */
export function isInitialized(projectRoot) {
  return existsSync(tasksFilePath(projectRoot));
}

/**
 * Resolves the project root for the current working directory and asserts
 * that `devtask init` has already been run there.
 * @param {string} [cwd]
 * @returns {string} the initialized project root
 */
export function requireInitializedProject(cwd = process.cwd()) {
  const root = findProjectRoot(cwd);
  if (!isInitialized(root)) {
    throw new DevTaskError(
      'devtask is not initialized in this project. Run `devtask init` first.',
    );
  }
  return root;
}
