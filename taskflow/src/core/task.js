import { DevTaskError } from '../utils/errors.js';
import { isValidDateString, nowISOString } from '../utils/date.js';

export const PRIORITY_VALUES = /** @type {const} */ (['high', 'medium', 'low']);
export const STATUS_VALUES = /** @type {const} */ (['todo', 'in_progress', 'done']);
export const DEFAULT_PRIORITY = 'medium';
export const DEFAULT_STATUS = 'todo';

/** @param {string} value @returns {boolean} */
export function isValidPriority(value) {
  return PRIORITY_VALUES.includes(/** @type {any} */ (value));
}

/** @param {string} value @returns {boolean} */
export function isValidStatus(value) {
  return STATUS_VALUES.includes(/** @type {any} */ (value));
}

/**
 * @param {unknown} title
 * @returns {string}
 */
export function validateTitle(title) {
  if (typeof title !== 'string' || title.trim().length === 0) {
    throw new DevTaskError('Task title must be a non-empty string.');
  }
  return title.trim();
}

/**
 * @param {unknown} priority
 * @returns {string}
 */
export function validatePriority(priority) {
  if (!isValidPriority(/** @type {string} */ (priority))) {
    throw new DevTaskError(
      `Invalid priority "${priority}". Must be one of: ${PRIORITY_VALUES.join(', ')}.`,
    );
  }
  return /** @type {string} */ (priority);
}

/**
 * @param {unknown} status
 * @returns {string}
 */
export function validateStatus(status) {
  if (!isValidStatus(/** @type {string} */ (status))) {
    throw new DevTaskError(
      `Invalid status "${status}". Must be one of: ${STATUS_VALUES.join(', ')}.`,
    );
  }
  return /** @type {string} */ (status);
}

/**
 * @param {unknown} due
 * @returns {string | null}
 */
export function validateDue(due) {
  if (due === null || due === undefined) {
    return null;
  }
  if (!isValidDateString(/** @type {string} */ (due))) {
    throw new DevTaskError(`Invalid due date "${due}". Expected format: YYYY-MM-DD.`);
  }
  return /** @type {string} */ (due);
}

/**
 * @param {unknown} tags
 * @returns {string[]}
 */
export function validateTags(tags) {
  if (tags === undefined || tags === null) {
    return [];
  }
  if (!Array.isArray(tags) || !tags.every((tag) => typeof tag === 'string' && tag.trim().length > 0)) {
    throw new DevTaskError('Tags must be an array of non-empty strings.');
  }
  return [...new Set(tags.map((tag) => tag.trim()))];
}

/**
 * @typedef {object} Task
 * @property {number} id
 * @property {string} title
 * @property {string | null} description
 * @property {string} priority
 * @property {string[]} tags
 * @property {string | null} due
 * @property {string} status
 * @property {boolean} archived
 * @property {string} created_at
 * @property {string} updated_at
 */

/**
 * Builds a new, fully-validated task in the `todo` status.
 * @param {{ id: number, title: unknown, description?: unknown, priority?: unknown, tags?: unknown, due?: unknown }} input
 * @returns {Task}
 */
export function createTask({ id, title, description, priority = DEFAULT_PRIORITY, tags, due }) {
  const now = nowISOString();
  return {
    id,
    title: validateTitle(title),
    description: description === undefined || description === null ? null : String(description),
    priority: validatePriority(priority),
    tags: validateTags(tags),
    due: validateDue(due),
    status: DEFAULT_STATUS,
    archived: false,
    created_at: now,
    updated_at: now,
  };
}

/**
 * @param {Task} task
 * @returns {Task}
 */
export function markDone(task) {
  if (task.status === 'done') {
    throw new DevTaskError(`Task #${task.id} is already done.`);
  }
  return { ...task, status: 'done', updated_at: nowISOString() };
}

/**
 * Soft-deletes (archives) a task. Hard deletion is handled by the store,
 * which simply removes the task from the list rather than mutating it.
 * @param {Task} task
 * @returns {Task}
 */
export function archiveTask(task) {
  if (task.archived) {
    throw new DevTaskError(`Task #${task.id} is already removed.`);
  }
  return { ...task, archived: true, updated_at: nowISOString() };
}
