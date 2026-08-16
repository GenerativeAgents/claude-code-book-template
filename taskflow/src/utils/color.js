const ANSI_CODES = {
  red: 31,
  green: 32,
  yellow: 33,
  cyan: 36,
  dim: 2,
};

const ESC = String.fromCharCode(27);

/**
 * Determines whether ANSI color output should be produced, honoring the
 * NO_COLOR convention (https://no-color.org/) and falling back to plain
 * text whenever stdout is not a TTY (e.g. piped to a file or another tool).
 * @param {NodeJS.WriteStream} [stream]
 * @returns {boolean}
 */
export function isColorEnabled(stream = process.stdout) {
  if (process.env.NO_COLOR !== undefined) {
    return false;
  }
  return Boolean(stream && stream.isTTY);
}

/**
 * @param {string} text
 * @param {keyof typeof ANSI_CODES} colorName
 * @param {NodeJS.WriteStream} [stream]
 * @returns {string}
 */
export function colorize(text, colorName, stream = process.stdout) {
  if (!isColorEnabled(stream)) {
    return text;
  }
  const code = ANSI_CODES[colorName];
  return `${ESC}[${code}m${text}${ESC}[0m`;
}

/** @param {string} text @param {NodeJS.WriteStream} [stream] */
export const red = (text, stream) => colorize(text, 'red', stream);
/** @param {string} text @param {NodeJS.WriteStream} [stream] */
export const green = (text, stream) => colorize(text, 'green', stream);
/** @param {string} text @param {NodeJS.WriteStream} [stream] */
export const yellow = (text, stream) => colorize(text, 'yellow', stream);
/** @param {string} text @param {NodeJS.WriteStream} [stream] */
export const cyan = (text, stream) => colorize(text, 'cyan', stream);
/** @param {string} text @param {NodeJS.WriteStream} [stream] */
export const dim = (text, stream) => colorize(text, 'dim', stream);
