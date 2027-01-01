import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decide } from '../engine/bot.ts';
import { newGame, play } from '../engine/game.ts';
import { timingOf as body } from '../ui/body/timing.ts';
import { timingOf as systems } from '../ui/systems/timing.ts';
import { timingOf as workshop } from '../ui/workshop/timing.ts';
import { PAUSE, paceOf, pauseFrom } from './pace.ts';
import { hits, recordOf, type PlayRecord } from './record.ts';
import { HUMAN } from './turn.ts';

const total = ({ show, leave, arrive, read }: ReturnType<typeof paceOf>) => show + leave + arrive + read;

/** From the moment the person plays until it is their turn again, with no pause between turns. */
function waits(rivals: number, timing: typeof systems): number[] {
  const all: number[] = [];
  for (let seed = 0; seed < 60; seed++) {
    let state = newGame(['Tú', 'B', 'C', 'D', 'E', 'F'].slice(0, rivals + 1), seed);
    let wait = 0;
    while (state.winner === null) {
      const action = decide(state);
      const after = play(action, state);
      const record = recordOf(action, state, after);
      if (state.current === HUMAN && wait > 0) {
        all.push(wait);
        wait = 0;
      }
      wait += total(paceOf(record, timing(record), { rivals, reducedMotion: false }));
      state = after;
    }
  }
  return all.sort((a, b) => a - b);
}
const median = (values: number[]) => values[Math.floor(values.length / 2)]!;

test('without a pause, turns come back soon in every theme', () => {
  for (const [name, timing] of Object.entries({ systems, workshop, body })) {
    assert.ok(median(waits(1, timing)) <= 1600, `${name}, 1 rival: ${median(waits(1, timing))}`);
    assert.ok(median(waits(5, timing)) <= 4200, `${name}, 5 rivals: ${median(waits(5, timing))}`);
  }
});

const attack = (victim: number): PlayRecord => ({
  players: [1],
  action: 'attack',
  cards: [{ id: 3, kind: 'malware', color: 'blue' }],
  effects: [{ type: 'infect', module: 9, from: victim, to: victim, before: null, step: 0 }],
});
const options = { rivals: 2, reducedMotion: false };
const moves = { leave: 0, arrive: 300 };

test('what is done to the person takes longer to be shown', () => {
  assert.ok(hits(attack(HUMAN), HUMAN));
  assert.ok(!hits(attack(2), HUMAN));
  assert.ok(paceOf(attack(HUMAN), moves, options).show > paceOf(attack(2), moves, options).show);
});

test('nobody waits to be shown their own card', () => {
  assert.equal(paceOf({ ...attack(2), players: [HUMAN] }, moves, options).show, 0);
});

test('without motion nothing moves, and there is still time to see the card', () => {
  const still = paceOf(attack(2), moves, { rivals: 5, reducedMotion: true });
  assert.equal(still.leave + still.arrive, 0);
  assert.ok(still.show >= 600);
});

test('a pause that makes no sense goes back to the usual one', () => {
  assert.equal(PAUSE.initial, 1.25);
  for (const bad of [null, '', 'x', 'NaN', '-1', '9', 'Infinity']) assert.equal(pauseFrom(bad), 1.25, String(bad));
  assert.equal(pauseFrom('0'), 0);
  assert.equal(pauseFrom('3'), 3);
  assert.equal(pauseFrom('0.7'), 0.75);
});
