import { useSyncExternalStore } from 'react';
import type { Install } from './useInstall';

type InstallEvent = Event & { prompt: () => Promise<unknown> };

const isInstalled =
  matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true);
// iPads present themselves as Macs, but with a touch screen.
const isAppleMobile =
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

let current: Install = {
  prompt: null,
  hint: isAppleMobile && !isInstalled ? 'Para instalarlo, toca Compartir y luego «Agregar a inicio».' : null,
};
const listeners = new Set<() => void>();

function update(next: Install) {
  current = next;
  for (const listener of listeners) listener();
}

// The browser fires this once, maybe before anything is on screen, so listen right away.
addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  update({
    prompt: () => {
      update({ prompt: null, hint: null });
      void (event as InstallEvent).prompt();
    },
    hint: null,
  });
});
addEventListener('appinstalled', () => update({ prompt: null, hint: null }));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useInstall = (): Install => useSyncExternalStore(subscribe, () => current);
