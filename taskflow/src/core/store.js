import {
  readFileSync,
  writeFileSync,
  copyFileSync,
  existsSync,
  unlinkSync,
  openSync,
  closeSync,
  renameSync,
  mkdirSync,
} from 'node:fs';
import { DevTaskError } from '../utils/errors.js';
import { devtaskDir, tasksFilePath } from './project.js';

const LOCK_RETRY_INTERVAL_MS = 20;
const LOCK_MAX_RETRIES = 50; // ~1s worst case before giving up
const SUPPORTED_VERSION = 1;

/**
 * @typedef {object} Store
 * @property {number} version
 * @property {number} next_id
 * @property {import('./task.js').Task[]} tasks
 */

/** @param {string} projectRoot */
function lockFilePath(projectRoot) {
  return `${tasksFilePath(projectRoot)}.lock`;
}

/** @param {string} projectRoot */
function backupFilePath(projectRoot) {
  return `${tasksFilePath(projectRoot)}.bak`;
}

/** @param {number} ms */
function sleepSync(ms) {
  const sharedBuffer = new SharedArrayBuffer(4);
  const view = new Int32Array(sharedBuffer);
  Atomics.wait(view, 0, 0, ms);
}

/**
 * Acquires an exclusive lock on the project's tasks.json by atomically
 * creating a lock file (`wx` = fail if it already exists). Retries with a
 * fixed backoff while another process holds the lock, and gives up after
 * LOCK_MAX_RETRIES attempts rather than hanging forever.
 * @param {string} projectRoot
 */
export function acquireLock(projectRoot) {
  const lockPath = lockFilePath(projectRoot);
  for (let attempt = 0; attempt <= LOCK_MAX_RETRIES; attempt += 1) {
    try {
      const fd = openSync(lockPath, 'wx');
      closeSync(fd);
      return;
    } catch (err) {
      if (/** @type {NodeJS.ErrnoException} */ (err).code !== 'EEXIST') {
        throw err;
      }
      if (attempt === LOCK_MAX_RETRIES) {
        throw new DevTaskError(
          'Another devtask process appears to be running in this project. Please try again.',
        );
      }
      sleepSync(LOCK_RETRY_INTERVAL_MS);
    }
  }
}

/** @param {string} projectRoot */
export function releaseLock(projectRoot) {
  const lockPath = lockFilePath(projectRoot);
  if (existsSync(lockPath)) {
    unlinkSync(lockPath);
  }
}

/**
 * Reads and parses tasks.json. Safe to call without holding the lock:
 * writeStore always replaces the file via an atomic rename, so a reader
 * never observes a partially-written file.
 * @param {string} projectRoot
 * @returns {Store}
 */
export function readStore(projectRoot) {
  const filePath = tasksFilePath(projectRoot);
  const raw = readFileSync(filePath, 'utf8');
  /** @type {any} */
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new DevTaskError(`Failed to parse ${filePath}. The file may be corrupted.`);
  }
  if (data.version !== SUPPORTED_VERSION) {
    throw new DevTaskError(
      `Unsupported tasks.json schema version "${data.version}". Expected ${SUPPORTED_VERSION}.`,
    );
  }
  return data;
}

/**
 * Persists the store to disk, keeping a single-generation backup of the
 * previous contents (tasks.json.bak) and writing atomically (write to a
 * temp file, then rename) so a crash mid-write cannot corrupt tasks.json.
 * @param {string} projectRoot
 * @param {Store} data
 */
export function writeStore(projectRoot, data) {
  const filePath = tasksFilePath(projectRoot);
  if (existsSync(filePath)) {
    copyFileSync(filePath, backupFilePath(projectRoot));
  }
  const tempPath = `${filePath}.tmp-${process.pid}`;
  writeFileSync(tempPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  renameSync(tempPath, filePath);
}

/**
 * Creates the initial (empty) tasks.json for a project.
 * @param {string} projectRoot
 */
export function initStore(projectRoot) {
  if (existsSync(tasksFilePath(projectRoot))) {
    throw new DevTaskError('devtask is already initialized in this project.');
  }
  mkdirSync(devtaskDir(projectRoot), { recursive: true });
  writeStore(projectRoot, { version: SUPPORTED_VERSION, next_id: 1, tasks: [] });
}

/**
 * Runs `updaterFn` against the current store under an exclusive lock,
 * persists whatever store it returns, and hands back its `result`. This is
 * the single write path used by every mutating command (add/done/remove),
 * so locking and backup behavior only needs to be implemented once.
 * @template T
 * @param {string} projectRoot
 * @param {(store: Store) => { store: Store, result: T }} updaterFn
 * @returns {T}
 */
export function withStore(projectRoot, updaterFn) {
  acquireLock(projectRoot);
  try {
    const current = readStore(projectRoot);
    const { store: next, result } = updaterFn(current);
    writeStore(projectRoot, next);
    return result;
  } finally {
    releaseLock(projectRoot);
  }
}
