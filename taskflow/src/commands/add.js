import { parseArgs } from 'node:util';
import { requireInitializedProject } from '../core/project.js';
import { withStore } from '../core/store.js';
import { allocateId } from '../core/id.js';
import { createTask, DEFAULT_PRIORITY } from '../core/task.js';
import { DevTaskError } from '../utils/errors.js';

export const name = 'add';
export const summary = 'Add a new task';
export const usage = 'devtask add "<title>" [--priority high|medium|low] [--tag <tag>]... [--due YYYY-MM-DD] [--description <text>]';

/**
 * @param {string[]} argv
 */
export function run(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      priority: { type: 'string' },
      tag: { type: 'string', multiple: true },
      due: { type: 'string' },
      description: { type: 'string' },
    },
  });

  const title = positionals.join(' ').trim();
  if (title.length === 0) {
    throw new DevTaskError(`Title is required.\nUsage: ${usage}`);
  }

  const root = requireInitializedProject();
  const task = withStore(root, (store) => {
    const { id, nextId } = allocateId(store.next_id);
    const newTask = createTask({
      id,
      title,
      description: values.description,
      priority: values.priority ?? DEFAULT_PRIORITY,
      tags: values.tag,
      due: values.due,
    });
    return {
      store: { ...store, next_id: nextId, tasks: [...store.tasks, newTask] },
      result: newTask,
    };
  });

  process.stdout.write(`Added task #${task.id}: ${task.title}\n`);
}
