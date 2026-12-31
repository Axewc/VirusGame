import type { Action, Card, GameState, Module } from '../engine/types.ts';
import { locate } from '../engine/rules.ts';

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
  };
}

function change({ status: old }: Module, { status: now }: Module): Effect['type'] | null {
  if (old === now) return null;
  if (now === 'infected') return 'infect';
  if (now === 'protected') return 'protect';
  if (now === 'immunized') return 'immunize';
  return old === 'infected' ? 'cure' : 'unprotect';
}
