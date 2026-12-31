import { useSyncExternalStore } from 'react';
import { loadSound, saveSound } from '../game/storage.ts';
import { waveOf, type Sound } from './waves.ts';

export const hasSound = typeof AudioContext !== 'undefined';

let on = false;
let context: AudioContext | null = null;
let askedAt = 0;
const waves = new Map<Sound, AudioBuffer>();
const playing = new Map<AudioBufferSourceNode, GainNode>();
const listeners = new Set<() => void>();

// Whoever plays with their own music on keeps hearing it, and a silenced iPhone stays silent.
if ('audioSession' in navigator) (navigator.audioSession as { type: string }).type = 'ambient';

/** Browsers only let sound start from a tap or a key, and iPhones may stop it at any time. */
async function wake(): Promise<void> {
  context ??= new AudioContext();
  if (context.state !== 'running') await context.resume().catch(() => {});
}
const onGesture = () => {
  if (on && context?.state !== 'running') void wake();
};
if (hasSound) {
  for (const gesture of ['touchend', 'click', 'keydown']) addEventListener(gesture, onGesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!context || !on) return;
    if (document.hidden) {
      // Cut now: with the clock stopped, a fade would be heard on the way back.
      for (const [source, gain] of playing) {
        gain.disconnect();
        source.stop();
      }
      playing.clear();
      void context.suspend().catch(() => {});
    }
    if (!document.hidden) void wake();
  });
  void loadSound().then((saved) => {
    if (saved) change(true);
  });
}

function change(next: boolean) {
  on = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useSound = (): boolean => useSyncExternalStore(subscribe, () => on);

/** Turning it on is heard at once, with `sample`: that is how one knows it works. */
export function setSound(next: boolean, sample: Sound): void {
  change(next);
  void saveSound(next);
  if (!next) return hush();
  const asked = Date.now();
  askedAt = asked;
  // An iPhone may take its time, and then it would be a turn sound out of place.
  void wake().then(() => {
    if (askedAt === asked && Date.now() - asked < 500) play(sample);
  });
}

/** `delay` in ms. What cannot be heard now is not kept for later. */
export function play(sound: Sound, delay = 0): void {
  if (!on || !context || context.state !== 'running' || document.hidden) return;
  let buffer = waves.get(sound);
  if (!buffer) {
    const wave = waveOf(sound, context.sampleRate);
    buffer = context.createBuffer(1, wave.length, context.sampleRate);
    buffer.copyToChannel(wave, 0);
    waves.set(sound, buffer);
  }
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  source.connect(gain).connect(context.destination);
  source.onended = () => playing.delete(source);
  playing.set(source, gain);
  source.start(context.currentTime + delay / 1000);
}

/** Stops everything, also what was about to start. */
export function hush(): void {
  if (!context) return;
  const now = context.currentTime;
  for (const [source, gain] of playing) {
    // Not all at once: that would click.
    gain.gain.setTargetAtTime(0, now, 0.01);
    source.stop(now + 0.05);
  }
  playing.clear();
}
