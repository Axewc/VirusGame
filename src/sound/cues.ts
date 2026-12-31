import type { Effect, PlayRecord } from '../game/record.ts';
import { HUMAN } from '../game/turn.ts';
import type { Phase } from '../game/useGame.ts';
import type { Sound } from './waves.ts';

/** What a theme sounds like. Only what changes a module's luck is heard: not installing, nor moving. */
export type ThemeSound = {
  readonly effects: Record<Exclude<Effect['type'], 'install' | 'move'>, Sound>;
  /** When everybody else is left without cards, if it is heard. */
  readonly forceDiscard?: Sound;
  /** The person's turn. Also what is heard when sound is turned on. */
  readonly turn: Sound;
  /** The end of the game, with motion and without it. */
  readonly end: Cue;
  readonly stillEnd: Sound;
  /** The time between the pairs of a contagion, in ms. */
  readonly stagger: number;
};

export type Cue = { readonly sound: Sound; /** In ms. */ readonly at: number };

/** What is heard as a phase of a play starts. Without motion, all at once. */
export function cuesOf({ action, effects }: PlayRecord, phase: Phase, theme: ThemeSound, still = false): Cue[] {
  if (phase !== 'leaving' && phase !== 'arriving') return [];
  const cues = new Map<string, Cue>();
  for (const { type, step } of effects) {
    if (type === 'install' || type === 'move' || (type === 'destroy') !== (phase === 'leaving')) continue;
    // Malware that moves on is heard where it arrives.
    if (action === 'contagion' && type === 'cure') continue;
    const sound = theme.effects[type];
    const at = still ? 0 : step * theme.stagger;
    cues.set(`${sound} ${at}`, { sound, at });
  }
  if (action === 'forceDiscard' && theme.forceDiscard && phase === 'arriving') cues.set('', { sound: theme.forceDiscard, at: 0 });
  return [...cues.values()];
}

/** A rival did something to the person's modules or cards. */
export function isAttack({ players, action, effects }: PlayRecord): boolean {
  return players[0] !== HUMAN && (action === 'forceDiscard' || effects.some((effect) => effect.from === HUMAN));
}
