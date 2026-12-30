export function createHistory<T>(
  initial: T,
  capacity?: number,
): {
  readonly value: T;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  commit(next: T): void;
  undo(): void;
  redo(): void;
  reset(next: T): void;
};
