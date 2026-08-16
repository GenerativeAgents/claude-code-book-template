/**
 * Renders tasks as a compact JSON array (one line, no indentation) so the
 * output is convenient to pipe into tools like `jq` or scripts.
 * @param {import('../core/task.js').Task[]} tasks
 * @returns {string}
 */
export function formatJson(tasks) {
  return JSON.stringify(tasks);
}
