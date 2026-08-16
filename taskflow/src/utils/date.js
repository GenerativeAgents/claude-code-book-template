const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a string is a real calendar date in YYYY-MM-DD form.
 * @param {string} value
 * @returns {boolean}
 */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/**
 * @returns {string} the current date as YYYY-MM-DD (UTC)
 */
export function todayDateString() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * @returns {string} the current instant as an ISO 8601 datetime string
 */
export function nowISOString() {
  return new Date().toISOString();
}

/**
 * @param {string | null} due YYYY-MM-DD date string, or null when no due date is set
 * @param {string} [referenceDate] YYYY-MM-DD date string to compare against; defaults to today
 * @returns {boolean} true when due is set and strictly before referenceDate
 */
export function isOverdue(due, referenceDate = todayDateString()) {
  if (!due) {
    return false;
  }
  return due < referenceDate;
}
