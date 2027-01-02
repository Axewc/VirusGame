import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Mate } from '../online/feed.ts';
import { castOf } from './cast.ts';

const mate = (over: Partial<Mate>): Mate => ({ name: '', kind: 'person', bot: 0, away: false, silent: false, ...over }) as Mate;

test('no two seats get the same drawing, and bots keep the one of their name', () => {
  for (const kinds of ['ppp', 'p3', 'p3p1', 'ppppp5', 'p12345']) {
    const cast = castOf([...kinds].map((c) => (c === 'p' ? mate({}) : mate({ kind: 'bot', bot: Number(c) }))));
    assert.equal(new Set(cast.map(({ stone }) => stone)).size, cast.length);
    assert.ok(cast.every(({ bot, stone }) => bot === 0 || bot === stone));
  }
});

test('nobody speaks for a person, or for whoever took their place', () => {
  const cast = castOf([mate({}), mate({ away: true }), mate({ silent: true }), mate({ kind: 'standIn' }), mate({ kind: 'bot', bot: 1 })]);
  assert.deepEqual(cast.map(({ bot }) => bot), [0, 0, 0, 0, 1]);
  assert.deepEqual(cast.map(({ mark }) => mark), ['', 'ausente', 'sin señal', 'bot', 'bot']);
});
