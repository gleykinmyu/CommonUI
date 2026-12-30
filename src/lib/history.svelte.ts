/** History for immutable snapshots. A new edit discards the redo branch. */
export function createHistory<T>(initial: T, capacity = 50) {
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
    commit(next: T) {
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
    reset(next: T) {
      states = [next];
      index = 0;
    },
  };
}
