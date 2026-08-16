import { parseArgs } from 'node:util';
import { requireInitializedProject } from '../core/project.js';
import { withStore } from '../core/store.js';
import { markDone } from '../core/task.js';
import { DevTaskError } from '../utils/errors.js';

export const name = 'done';
export const summary = 'Mark a task as done';
export const usage = 'devtask done <id>';

/**
 * @param {string} value
 * @returns {number}
 */
function parseTaskId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new DevTaskError(`Invalid task id "${value}".\nUsage: ${usage}`);
  }
  return id;
}

/**
 * @param {string[]} argv
 */
export function run(argv) {
  const { positionals } = parseArgs({ args: argv, allowPositionals: true, options: {} });
  if (positionals.length === 0) {
    throw new DevTaskError(`Task id is required.\nUsage: ${usage}`);
  }
  const id = parseTaskId(positionals[0]);

  const root = requireInitializedProject();
  const task = withStore(root, (store) => {
    const index = store.tasks.findIndex((t) => t.id === id && !t.archived);
    if (index === -1) {
      throw new DevTaskError(`Task #${id} not found.`);
    }
    const updated = markDone(store.tasks[index]);
    const tasks = [...store.tasks];
    tasks[index] = updated;
    return { store: { ...store, tasks }, result: updated };
  });

  process.stdout.write(`Completed task #${task.id}: ${task.title}\n`);
}
