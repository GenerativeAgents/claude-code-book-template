import { parseArgs } from 'node:util';
import { requireInitializedProject } from '../core/project.js';
import { readStore } from '../core/store.js';
import { validatePriority, validateStatus } from '../core/task.js';
import { isOverdue } from '../utils/date.js';
import { formatTable } from '../formatters/table.js';
import { formatJson } from '../formatters/json.js';
import { DevTaskError } from '../utils/errors.js';

export const name = 'list';
export const summary = 'List tasks, optionally filtered';
export const usage =
  'devtask list [--priority high|medium|low] [--tag <tag>]... [--status todo|in_progress|done] [--overdue] [--format table|json]';

const VALID_FORMATS = ['table', 'json'];

/**
 * @param {string[]} argv
 */
export function run(argv) {
  const { values } = parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      priority: { type: 'string' },
      tag: { type: 'string', multiple: true },
      status: { type: 'string' },
      overdue: { type: 'boolean' },
      format: { type: 'string' },
    },
  });

  const format = values.format ?? 'table';
  if (!VALID_FORMATS.includes(format)) {
    throw new DevTaskError(`Invalid format "${format}". Must be one of: ${VALID_FORMATS.join(', ')}.`);
  }
  if (values.priority !== undefined) {
    validatePriority(values.priority);
  }
  if (values.status !== undefined) {
    validateStatus(values.status);
  }

  const root = requireInitializedProject();
  const { tasks } = readStore(root);

  const filtered = tasks.filter((task) => {
    if (task.archived) {
      return false;
    }
    if (values.priority !== undefined && task.priority !== values.priority) {
      return false;
    }
    if (values.status !== undefined && task.status !== values.status) {
      return false;
    }
    const tagFilter = values.tag;
    if (tagFilter && tagFilter.length > 0 && !task.tags.some((tag) => tagFilter.includes(tag))) {
      return false;
    }
    if (values.overdue && !(isOverdue(task.due) && task.status !== 'done')) {
      return false;
    }
    return true;
  });

  const output = format === 'json' ? formatJson(filtered) : formatTable(filtered);
  process.stdout.write(`${output}\n`);
}
