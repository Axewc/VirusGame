import { useSyncExternalStore } from 'react';
import { PAUSE } from '../game/pace.ts';
import { loadPause, savePause } from '../game/storage.ts';

let pause: number = PAUSE.initial;
const listeners = new Set<() => void>();

function change(next: number) {
  pause = next;
  for (const listener of listeners) listener();
}
void loadPause().then(change);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** What each rival waits before playing, in seconds. */
export const usePause = (): number => useSyncExternalStore(subscribe, () => pause);

export function setPause(seconds: number): void {
  change(seconds);
  void savePause(seconds);
}
