/**
 * Error thrown for expected, user-facing failures (validation, missing
 * project, missing task, etc). Caught at the command layer and converted
 * into a stderr message + non-zero exit code instead of a stack trace.
 */
export class DevTaskError extends Error {
  /**
   * @param {string} message
   * @param {{ exitCode?: number }} [options]
   */
  constructor(message, options = {}) {
    super(message);
    this.name = 'DevTaskError';
    this.exitCode = options.exitCode ?? 1;
  }
}

export const EXIT_CODE_SUCCESS = 0;
export const EXIT_CODE_ERROR = 1;
