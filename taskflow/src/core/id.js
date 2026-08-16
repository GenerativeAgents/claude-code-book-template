/**
 * Allocates the next task ID from the store's running counter.
 * IDs are per-project sequential integers (not UUIDs) so they stay short
 * and easy to type on the command line; ids are never reused, even after
 * a task is hard-deleted.
 * @param {number} currentNextId
 * @returns {{ id: number, nextId: number }} the newly allocated id, and the
 *   updated counter to persist back onto the store
 */
export function allocateId(currentNextId) {
  return { id: currentNextId, nextId: currentNextId + 1 };
}
