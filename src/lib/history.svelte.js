/** History for immutable snapshots. A new edit discards the redo branch.
 * @template T
 * @param {T} initial
 */
export function createHistory(initial, capacity = 50) {
  const limit = Number.isFinite(capacity) ? Math.max(1, Math.floor(capacity)) : 50;
  let states = $state.raw([initial]);
  let index = $state(0);
  return {
    get value() {
      return states[index];
    },
    get canUndo() {
      return index > 0;
    },
    get canRedo() {
      return index < states.length - 1;
    },
    /** @param {T} next */
    commit(next) {
      if (Object.is(next, states[index])) return;
      states = [...states.slice(0, index + 1), next].slice(-limit - 1);
      index = states.length - 1;
    },
    undo() {
      if (index > 0) index--;
    },
    redo() {
      if (index < states.length - 1) index++;
    },
    /** @param {T} next */
    reset(next) {
      states = [next];
      index = 0;
    },
  };
}
