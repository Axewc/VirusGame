import type { Effect, PlayRecord } from '../game/record.ts';
import { HUMAN } from '../game/turn.ts';
import type { Phase } from '../game/useGame.ts';
import type { Sound } from './waves.ts';

const SOUND_OF: Record<Effect['type'], Sound | null> = {
  infect: 'shutter',
  cure: 'shutter',
  protect: 'bar',
  immunize: 'bar',
  unprotect: 'bar',
  destroy: 'drop',
  // Only what changes a module's luck is heard.
  install: null,
  move: null,
};

export type Cue = { readonly sound: Sound; /** In ms. */ readonly at: number };

/** What is heard as a phase of a play starts. `stagger` is the time between the pairs of a contagion. */
export function cuesOf({ effects }: PlayRecord, phase: Phase, stagger: number): Cue[] {
  if (phase !== 'leaving' && phase !== 'arriving') return [];
  const cues = new Map<string, Cue>();
  for (const { type, step } of effects) {
    const sound = SOUND_OF[type];
    if (!sound || (type === 'destroy') !== (phase === 'leaving')) continue;
    const at = step * stagger;
    // A shutter that goes up as another comes down is heard once.
    cues.set(`${sound} ${at}`, { sound, at });
  }
  return [...cues.values()];
}

/** A rival did something to the person's modules or cards. */
export function isAttack({ players, action, effects }: PlayRecord): boolean {
  return players[0] !== HUMAN && (action === 'forceDiscard' || effects.some((effect) => effect.from === HUMAN));
}
