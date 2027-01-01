import type { Action, Card, GameState, Module } from '../engine/types.ts';
import { healthyCount, locate, MODULES_TO_WIN } from '../engine/rules.ts';

/** What happened to one module. `step` puts in order the ones that happen one after another. */
export type Effect = {
  readonly type: 'install' | 'infect' | 'cure' | 'protect' | 'immunize' | 'unprotect' | 'destroy' | 'move';
  readonly module: number;
  /** Whose it was, and whose it is. The same player unless it moved. */
  readonly from: number;
  readonly to: number;
  /** The module as it was, if it was on the table. */
  readonly before: Module | null;
  readonly step: number;
};

/** A turn, told so that it can be shown: who played, with which cards, and what they did to the table. */
export type PlayRecord = {
  /** One player, or everybody in a row who lost their turn. */
  readonly players: readonly number[];
  readonly action: Action['type'];
  readonly cards: readonly Card[];
  readonly effects: readonly Effect[];
  /** Somebody was one module away from winning. */
  readonly tense?: boolean;
};

/** The action is needed: with the deck shuffled again, before and after do not tell which cards were played. */
export function recordOf(action: Action, before: GameState, after: GameState): PlayRecord {
  const ids = 'cards' in action ? action.cards : 'card' in action ? [action.card] : [];
  const stepOf = (id: number) =>
    action.type === 'contagion' ? action.transfers.findIndex((t) => t.from === id || t.to === id) : 0;

  const modules = new Set([...before.players, ...after.players].flatMap((p) => p.system.map((m) => m.id)));
  const effects = [...modules].flatMap((id): Effect[] => {
    const old = locate(before, id);
    const now = locate(after, id);
    const type = !old ? 'install' : !now ? 'destroy' : old.player !== now.player ? 'move' : change(old.module, now.module);
    if (!type) return [];
    const from = (old ?? now)!.player;
    return [{ type, module: id, from, to: now?.player ?? from, before: old?.module ?? null, step: stepOf(id) }];
  });
  return {
    players: [before.current],
    action: action.type,
    cards: before.players[before.current]!.hand.filter((card) => ids.includes(card.id)),
    effects: effects.sort((a, b) => a.step - b.step),
    tense: before.players.some((player) => healthyCount(player.system) >= MODULES_TO_WIN - 1),
  };
}

function change({ status: old }: Module, { status: now }: Module): Effect['type'] | null {
  if (old === now) return null;
  if (now === 'infected') return 'infect';
  if (now === 'protected') return 'protect';
  if (now === 'immunized') return 'immunize';
  return old === 'infected' ? 'cure' : 'unprotect';
}

/** Somebody else did something to the modules or the cards of `player`. */
export const hits = ({ players, action, effects }: PlayRecord, player: number): boolean =>
  players[0] !== player && (action === 'forceDiscard' || effects.some((effect) => effect.from === player));

/** Something with a place on the table: a player, one of their modules, or where their next one will go. */
export type Spot = `seat:${number}` | `module:${number}` | `empty:${number}`;

/** What a play is about to change, to point its card at. Null if it is nothing in particular. */
export function aimOf({ players, action, effects }: PlayRecord): Spot | null {
  const actor = players[0]!;
  const elsewhere = effects.find((effect) => effect.from !== actor);
  switch (action) {
    case 'install':
      return `empty:${actor}`;
    case 'swapSystems': {
      const other = elsewhere?.from ?? effects[0]?.to;
      return other === undefined ? null : `seat:${other}`;
    }
    case 'contagion': {
      const first = effects.find((effect) => effect.type === 'infect');
      return first ? `module:${first.module}` : null;
    }
    default: {
      const effect = elsewhere ?? effects[0];
      return effect ? `module:${effect.module}` : null;
    }
  }
}
