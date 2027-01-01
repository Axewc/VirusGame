import { aimOf, hits, type Effect, type PlayRecord } from '../../game/record.ts';
import { HUMAN } from '../../game/turn.ts';
import type { Phase, Timing } from '../../game/useGame.ts';
import type { Cue, ThemeSound } from '../../sound/cues.ts';

// All in ms, counted from the start of the phase.

/** What you play goes from your hand to where it lands. The card of a rival has already flown. */
export const THROW = 220;
/** Cards that go nowhere fall off your hand. */
export const FALL = 180;
/** A house gets off the ground, and then it flies. */
export const LIFT = 110;
export const FLY = 340;
/** Between one house and the next, when whole lots change places. */
export const CHAIN = 35;
/** A stone that bounces from a house to another, and the time between two of them. */
export const HOP = 240;
export const STAGGER = 150;
export const FROST = 460;
/** The ironwork comes down, and then it is heard. */
export const CLANG = 150;

/** What each change takes once it begins, apart from the moment everything stops. */
const LENGTH: Record<Effect['type'], number> = {
  install: 300,
  infect: 280,
  cure: 300,
  protect: 300,
  immunize: 450,
  unprotect: 300,
  destroy: 280,
  move: FLY + 140,
};

/** How long the whole table stops at a blow: more if it is yours, and more if the game is at stake. */
export const stopOf = (record: PlayRecord): number => (record.tense ? 110 : hits(record, HUMAN) ? 85 : 60);

const isBlow = ({ type }: Effect) => type === 'infect' || type === 'unprotect' || type === 'destroy';

/** What your card takes to get there, if it goes somewhere. */
export const leadOf = (record: PlayRecord): number =>
  record.players[0] === HUMAN && record.cards.length > 0 && record.action !== 'discard' && aimOf(record) ? THROW : 0;

/** When a change begins, in its phase: what goes away does it while leaving, and the rest while arriving. */
export function startOf(record: PlayRecord, effect: Effect): number {
  if (effect.type === 'destroy') return leadOf(record);
  if (effect.type === 'move') return record.effects.indexOf(effect) * CHAIN;
  if (record.action !== 'contagion') return 0;
  return effect.step * STAGGER + (effect.type === 'infect' ? HOP : 0);
}

export const endOf = (record: PlayRecord, effect: Effect): number =>
  startOf(record, effect) + (isBlow(effect) ? stopOf(record) : 0) + LENGTH[effect.type];

const longest = (times: readonly number[]) => Math.max(0, ...times);

export const timingOf: Timing = (record) => {
  const { action, cards, effects, players } = record;
  const lead = leadOf(record);
  return {
    leave: longest([
      lead,
      ...(players[0] === HUMAN && cards.length > 0 ? [FALL] : []),
      ...effects.filter((e) => e.type === 'destroy').map((e) => endOf(record, e)),
      ...effects.filter((e) => e.type === 'move').map(() => lead + LIFT),
    ]),
    arrive: longest([
      ...effects.filter((e) => e.type !== 'destroy').map((e) => endOf(record, e)),
      ...(action === 'forceDiscard' ? [FROST] : []),
    ]),
  };
};

/** The blow on a lot while this play goes on, and when. Null if it takes none. */
export function blowOn(record: PlayRecord, seat: number, leaving: boolean): number | null {
  const blow = record.effects.find((effect) => effect.to === seat && isBlow(effect) && (effect.type === 'destroy') === leaving);
  return blow ? startOf(record, blow) : null;
}

/** Four houses, one by one, and the roof that falls on all of them. */
export const FINALE = { each: 170, roof: 760, lands: 1000, ends: 1400 } as const;

/** What is heard apart from the blows. */
function more(record: PlayRecord, phase: Phase): Cue[] {
  const { effects } = record;
  if (phase === 'leaving') return leadOf(record) > 0 ? [{ sound: 'toss', at: 0 }] : [];
  if (effects.some(({ type }) => type === 'install')) return [{ sound: 'sprout', at: 0 }];
  return effects.some(({ type }) => type === 'move') ? [{ sound: 'toss', at: 0 }, { sound: 'sprout', at: FLY }] : [];
}

export const SOUND: ThemeSound = {
  effects: { infect: 'crack', cure: 'pane', protect: 'pane', immunize: 'iron', unprotect: 'crack', destroy: 'crush' },
  forceDiscard: 'frost',
  turn: 'chime',
  lift: 'lift',
  end: { sound: 'full', at: 0 },
  stillEnd: 'chime',
  lost: 'gravel',
  stagger: STAGGER,
  at: (record, effect) => startOf(record, effect) + (effect.type === 'immunize' ? CLANG : 0),
  more,
};
