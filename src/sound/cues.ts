import { hits, type Effect, type PlayRecord } from '../game/record.ts';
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
  /** When each change is heard in its phase, for a theme where that depends on the play. */
  readonly at?: (record: PlayRecord, effect: Effect) => number;
  /** What is heard besides, only with motion. */
  readonly more?: (record: PlayRecord, phase: Phase) => readonly Cue[];
  /** A card of the person is taken, if it is heard. */
  readonly lift?: Sound;
  /** The end, if somebody else won and it is not heard the same. */
  readonly lost?: Sound;
};

export type Cue = { readonly sound: Sound; /** In ms. */ readonly at: number };

/** What is heard as a phase of a play starts. Without motion, all at once. */
export function cuesOf(record: PlayRecord, phase: Phase, theme: ThemeSound, still = false): Cue[] {
  const { action, effects } = record;
  if (phase !== 'leaving' && phase !== 'arriving') return [];
  const cues = new Map<string, Cue>();
  for (const effect of effects) {
    const { type, step } = effect;
    if (type === 'install' || type === 'move' || (type === 'destroy') !== (phase === 'leaving')) continue;
    // Malware that moves on is heard where it arrives.
    if (action === 'contagion' && type === 'cure') continue;
    const sound = theme.effects[type];
    const at = still ? 0 : (theme.at?.(record, effect) ?? step * theme.stagger);
    cues.set(`${sound} ${at}`, { sound, at });
  }
  if (action === 'forceDiscard' && theme.forceDiscard && phase === 'arriving') cues.set('', { sound: theme.forceDiscard, at: 0 });
  return [...cues.values(), ...((!still && theme.more?.(record, phase)) || [])];
}

/** A rival did something to the person's modules or cards. */
export const isAttack = (record: PlayRecord): boolean => hits(record, HUMAN);
