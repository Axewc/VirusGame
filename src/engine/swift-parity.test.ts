import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Action, GameState } from './types.ts';
import { decide } from './bot.ts';
import { newGame, play } from './game.ts';
import { legalMoves } from './moves.ts';

// Recorded by swift/Tests/CyberSystemsTests/TraceExport.swift.
type Game = {
  players: number;
  seed: number;
  start: string;
  turns: { legalMoves: number; bot: string; action: string; after: string }[];
};
const games: Game[] = JSON.parse(readFileSync(new URL('./swift-games.json', import.meta.url), 'utf8'));

const ids = (cards: readonly { id: number }[]) => cards.map((c) => c.id).join(',');

function snapshot(state: GameState): string {
  return [
    state.current,
    state.winner ?? '-',
    state.players.map((p) => ids(p.hand)).join('|'),
    state.players.map((p) => p.system.map((m) => `${m.id}:${m.status}:${ids(m.attached)}`).join(';')).join('|'),
    ids(state.deck),
    ids(state.discardPile),
  ].join('/');
}

function text(action: Action): string {
  const { type, ...rest } = action;
  if (action.type === 'contagion') {
    return `contagion ${action.card} ${action.transfers.map((t) => `${t.from}>${t.to}`).join(' ')}`;
  }
  if (action.type === 'discard') return `discard ${action.cards.join(',')}`;
  return [type, ...Object.values(rest)].join(' ');
}

test('replays the games recorded with the Swift version', () => {
  assert.equal(games.length, 20);
  const seen = new Set<string>();
  for (const { players, seed, start, turns } of games) {
    let state = newGame(Array.from({ length: players }, (_, i) => `P${i}`), seed);
    assert.equal(snapshot(state), start);
    for (const [turn, expected] of turns.entries()) {
      const where = `${players} players, seed ${seed}, turn ${turn}`;
      const moves = legalMoves(state);
      assert.equal(moves.length, expected.legalMoves, where);
      assert.equal(text(decide(state)), expected.bot, where);
      const action = moves.find((m) => text(m) === expected.action);
      assert.ok(action, `${where}: ${expected.action} is not legal`);
      seen.add(action.type);
      state = play(action, state);
      assert.equal(snapshot(state), expected.after, where);
    }
    assert.notEqual(state.winner, null);
  }
  assert.equal(seen.size, 10, `only saw ${[...seen]}`);
});
