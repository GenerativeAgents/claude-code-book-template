import { findProjectRoot, devtaskDir } from '../core/project.js';
import { initStore } from '../core/store.js';

export const name = 'init';
export const summary = 'Initialize devtask in the current project';
export const usage = 'devtask init';

/**
 * @param {string[]} _argv
 */
export function run(_argv) {
  const root = findProjectRoot(process.cwd());
  initStore(root);
  process.stdout.write(`Initialized devtask project at ${devtaskDir(root)}\n`);
}
