import * as init from '../commands/init.js';
import * as add from '../commands/add.js';
import * as list from '../commands/list.js';
import * as done from '../commands/done.js';
import * as remove from '../commands/remove.js';
import { DevTaskError, EXIT_CODE_ERROR, EXIT_CODE_SUCCESS } from '../utils/errors.js';

const COMMANDS = [init, add, list, done, remove];

/** @param {string} commandName */
function findCommand(commandName) {
  return COMMANDS.find((command) => command.name === commandName);
}

function printGlobalHelp() {
  const lines = [
    'Usage: devtask <command> [options]',
    '',
    'Commands:',
    ...COMMANDS.map((command) => `  ${command.name.padEnd(10)} ${command.summary}`),
    '',
    'Run `devtask <command> --help` for command-specific usage.',
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

/**
 * @param {string[]} argv arguments after the node binary and script path (process.argv.slice(2))
 * @returns {number} process exit code
 */
export function main(argv) {
  const [commandName, ...rest] = argv;

  if (commandName === undefined || commandName === '--help' || commandName === '-h') {
    printGlobalHelp();
    return EXIT_CODE_SUCCESS;
  }

  const command = findCommand(commandName);
  if (!command) {
    process.stderr.write(`Unknown command "${commandName}".\n`);
    printGlobalHelp();
    return EXIT_CODE_ERROR;
  }

  if (rest.includes('--help') || rest.includes('-h')) {
    process.stdout.write(`${command.summary}\n\nUsage: ${command.usage}\n`);
    return EXIT_CODE_SUCCESS;
  }

  try {
    command.run(rest);
    return EXIT_CODE_SUCCESS;
  } catch (err) {
    if (err instanceof DevTaskError) {
      process.stderr.write(`Error: ${err.message}\n`);
      return err.exitCode;
    }
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Unexpected error: ${message}\n`);
    return EXIT_CODE_ERROR;
  }
}
