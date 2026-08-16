const COLUMNS = /** @type {const} */ ([
  { key: 'id', header: 'ID' },
  { key: 'priority', header: 'PRIORITY' },
  { key: 'status', header: 'STATUS' },
  { key: 'title', header: 'TITLE' },
  { key: 'due', header: 'DUE' },
  { key: 'tags', header: 'TAGS' },
]);

/**
 * @param {import('../core/task.js').Task} task
 * @param {(typeof COLUMNS)[number]['key']} key
 * @returns {string}
 */
function cellValue(task, key) {
  if (key === 'due') {
    return task.due ?? '-';
  }
  if (key === 'tags') {
    return task.tags.length > 0 ? task.tags.join(',') : '-';
  }
  return String(task[key]);
}

/**
 * Renders tasks as a human-readable, column-aligned table with an
 * upper-cased header row (docs/development-guidelines.md styling rules).
 * @param {import('../core/task.js').Task[]} tasks
 * @returns {string}
 */
export function formatTable(tasks) {
  if (tasks.length === 0) {
    return 'No tasks found.';
  }

  const rows = tasks.map((task) => COLUMNS.map((column) => cellValue(task, column.key)));
  const widths = COLUMNS.map((column, columnIndex) =>
    Math.max(column.header.length, ...rows.map((row) => row[columnIndex].length)),
  );

  const renderRow = (/** @type {string[]} */ cells) =>
    cells.map((cell, columnIndex) => cell.padEnd(widths[columnIndex])).join('  ').trimEnd();

  const headerRow = renderRow(COLUMNS.map((column) => column.header));
  const dataRows = rows.map((row) => renderRow(row));

  return [headerRow, ...dataRows].join('\n');
}
