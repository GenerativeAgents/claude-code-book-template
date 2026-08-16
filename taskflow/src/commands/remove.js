import { parseArgs } from 'node:util';
import { requireInitializedProject } from '../core/project.js';
import { withStore } from '../core/store.js';
import { archiveTask } from '../core/task.js';
import { DevTaskError } from '../utils/errors.js';

export const name = 'remove';
export const summary = 'Remove a task (archive by default, or delete permanently with --hard)';
export const usage = 'devtask remove <id> [--hard]';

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
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { hard: { type: 'boolean' } },
  });
  if (positionals.length === 0) {
    throw new DevTaskError(`Task id is required.\nUsage: ${usage}`);
  }
  const id = parseTaskId(positionals[0]);
  const hard = values.hard ?? false;

  const root = requireInitializedProject();
  const removedTitle = withStore(root, (store) => {
    const index = store.tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new DevTaskError(`Task #${id} not found.`);
    }
    const title = store.tasks[index].title;
    if (hard) {
      const tasks = store.tasks.filter((t) => t.id !== id);
      return { store: { ...store, tasks }, result: title };
    }
    const updated = archiveTask(store.tasks[index]);
    const tasks = [...store.tasks];
    tasks[index] = updated;
    return { store: { ...store, tasks }, result: title };
  });

  const verb = hard ? 'Deleted' : 'Removed';
  process.stdout.write(`${verb} task #${id}: ${removedTitle}\n`);
}
