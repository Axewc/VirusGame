import { useSyncExternalStore } from 'react';
import { PAUSE } from '../game/pace.ts';
import { loadPause, loadToured, savePause, saveToured } from '../game/storage.ts';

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

// Until it is known, as if they had seen it: better not to show it than to show it twice.
let toured = true;
void loadToured().then((seen) => {
  toured = seen;
});

/** Whether the tutorial has to open by itself. Only looked at when a screen opens. */
export const needsTour = (): boolean => !toured;

export function setToured(): void {
  if (toured) return;
  toured = true;
  void saveToured();
}
