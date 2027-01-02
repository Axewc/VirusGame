import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { decide } from '../engine/bot.ts';
import { legalMoves } from '../engine/moves.ts';
import type { GameState } from '../engine/types.ts';
import { SKINS } from '../game/skins.ts';
import { annotate, HUMAN, mustPass, playOut, type Session } from '../game/turn.ts';
import { isHidden, receive } from '../game/view.ts';
import { handle, type Reply, type Store } from '../room/handle.ts';
import { PROTOCOL } from '../room/request.ts';
import type { Dice, Room, Snapshot } from '../room/room.ts';
import { follow, gameNow, isSame, latestOf, matesOf, named, namesAt, namesOf, provisional, sessionFrom, stepAt, viewAt, type Feed } from './feed.ts';
import { farewells } from './farewells.ts';
import { openLink, type Answer, type Ask, type Link, type Wire } from './link.ts';

const diceOf = (seed: number): Dice => {
  let n = seed;
  return { id: () => `id-${n++}`, below: (max) => (n = (n * 48271 + 11) % 2147483647) % max };
};

/** The real room, kept in memory, that tells everybody who listens. */
function server(seed: number) {
  const rooms = new Map<string, { text: string; stamp: number }>();
  const plays = new Map<string, string[]>();
  const listeners = new Set<(revision: number) => void>();
  const store: Store = {
    load: async (code) => {
      const kept = rooms.get(code);
      return kept ? { room: JSON.parse(kept.text) as Room, stamp: kept.stamp } : null;
    },
    create: async (room) => !rooms.has(room.code) && !!rooms.set(room.code, { text: JSON.stringify(room), stamp: 1 }),
    save: async (room, stamp, seen, tell) => {
      if (rooms.get(room.code)?.stamp !== stamp) return false;
      rooms.set(room.code, { text: JSON.stringify(room), stamp: stamp + 1 });
      for (const { turn, steps } of seen) plays.set(`${room.id} ${turn}`, steps.map((step) => JSON.stringify(step)));
      if (tell) for (const listener of listeners) listener(room.revision);
      return true;
    },
    steps: async (room, seat, from, to) =>
      Array.from({ length: to - from }, (_, i) => plays.get(`${room} ${from + 1 + i}`)?.[seat]).flatMap((text) => (text ? [JSON.parse(text)] : [])),
    allow: async () => true,
  };
  const dice = diceOf(seed);
  const ask = (user: string, command: Ask, code: string | null, from: number | null): Promise<Reply> =>
    handle(store, user, { protocol: PROTOCOL, command, code, from }, Date.now, dice);
  const wire = (user: string, lose: () => 'nothing' | 'question' | 'answer' | 'notice' = () => 'nothing'): Wire => ({
    ask: async (command, code, from): Promise<Answer> => {
      const fate = lose();
      if (fate === 'question') return { ok: false, why: 'offline', room: null };
      const reply = await ask(user, command, code, from);
      return fate === 'answer' ? { ok: false, why: 'offline', room: null } : (JSON.parse(JSON.stringify(reply)) as Answer);
    },
    listen: (_, onNews) => {
      const hear = (revision: number) => void (lose() !== 'notice' && onNews(revision));
      listeners.add(hear);
      return () => listeners.delete(hear);
    },
  });
  return { ask, wire };
}

const settle = async () => {
  for (let i = 0; i < 12; i++) await new Promise((done) => setImmediate(done));
};
const clock = () => mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
const pass = async (ms: number, step = 250) => {
  for (let at = 0; at < ms; at += step) {
    mock.timers.tick(step);
    await settle();
  }
};

const skin = SKINS.systems;

test('whole games arrive in order and complete, also when the network loses things', async () => {
  for (const seed of [1, 2, 3]) {
    clock();
    const { ask, wire } = server(seed);
    const chance = diceOf(seed * 77);
    const lose = () => (['question', 'answer', 'notice', 'notice'] as const)[chance.below(12)] ?? 'nothing';
    const users = ['ana', 'beto', 'caro'];
    let room = (await ask('ana', { type: 'create', name: 'Ana' }, null, null)).room!;
    const { code } = room;
    for (const user of users.slice(1)) await ask(user, { type: 'join', name: user }, code, null);
    await ask('ana', { type: 'addBot' }, code, null);
    await ask('ana', { type: 'start' }, code, null);
    const links: Link[] = [];
    for (const user of users) {
      room = (await ask(user, { type: 'sync' }, code, null)).room!;
      links.push(openLink(wire(user, seed === 1 ? undefined : lose), room));
    }
    const shown = links.map((link) => ({ at: latestOf(link.get().table!.feed), session: null as Session | null, played: -1 }));
    for (let round = 0; round < 4000 && links.some((link) => link.get().room.phase === 'playing'); round++) {
      await pass(1_000, 500);
      links.forEach((link, i) => {
        const { table } = link.get();
        const seen = shown[i]!;
        const { feed, mates } = table!;
        const names = namesAt(mates, skin);
        assert.equal(names[HUMAN], 'Tú');
        if (!seen.session || seen.at < feed.turn) Object.assign(seen, { at: latestOf(feed), session: sessionFrom(named(gameNow(feed), names)) });
        while (seen.at < latestOf(feed)) {
          const step = stepAt(feed, ++seen.at)!;
          const next = receive(seen.session!, { ...step, view: named(step.view, names) }, skin);
          assert.ok(next.record.players.length > 0);
          seen.session = next.session;
          assert.deepEqual(next.session.game, named(viewAt(feed, seen.at), names));
        }
        const game = gameNow(feed);
        if (game.winner === null && game.current === HUMAN && !mustPass(game) && seen.played !== seen.at) {
          seen.played = seen.at;
          link.play(seen.at, decide(game));
        }
      });
    }
    await pass(60_000, 1_000);
    const finals = links.map((link) => link.get());
    assert.ok(finals.every(({ room: { phase } }) => phase === 'finished'), `seed ${seed}`);
    assert.equal(new Set(finals.map(({ table }) => latestOf(table!.feed))).size, 1);
    assert.ok(finals.every(({ table, lost }) => gameNow(table!.feed).winner !== null && !lost));
    links.forEach((link) => link.close());
    mock.timers.reset();
  }
});

test('without a network it says so, keeps the play, and sends it on coming back', async () => {
  clock();
  const { ask, wire } = server(9);
  const { code } = (await ask('ana', { type: 'create', name: 'Ana' }, null, null)).room!;
  await ask('beto', { type: 'join', name: 'Beto' }, code, null);
  const begun = (await ask('ana', { type: 'start' }, code, null)).room!;
  const user = begun.view!.current === HUMAN ? 'ana' : 'beto';
  const room = (await ask(user, { type: 'sync' }, code, null)).room!;
  let cut = true;
  const link = openLink(wire(user, () => (cut ? 'question' : 'nothing')), room);
  link.play(room.turn, decide(room.view!));
  await pass(3_000);
  assert.equal(link.get().lost, true);
  cut = false;
  await pass(6_000);
  assert.equal(link.get().lost, false);
  assert.equal(latestOf(link.get().table!.feed), room.turn + 1);
  link.close();
  mock.timers.reset();
});

test('somebody who was taken out is told, and nothing more is asked', async () => {
  clock();
  const { ask, wire } = server(4);
  const { code } = (await ask('ana', { type: 'create', name: 'Ana' }, null, null)).room!;
  const room = (await ask('beto', { type: 'join', name: 'Beto' }, code, null)).room!;
  let questions = 0;
  const way = wire('beto');
  const link = openLink({ ...way, ask: (...all) => (questions++, way.ask(...all)) }, room);
  await ask('ana', { type: 'remove', seat: room.seats[1]!.id }, code, null);
  await pass(1_000);
  assert.equal(link.get().gone, 'noRoom');
  const before = questions;
  await pass(90_000, 1_000);
  assert.equal(questions, before);
  link.close();
  mock.timers.reset();
});

test('how it ended can still be looked at when the room goes back to waiting', async () => {
  clock();
  const { ask, wire } = server(6);
  const { code } = (await ask('ana', { type: 'create', name: 'Ana' }, null, null)).room!;
  await ask('beto', { type: 'join', name: 'Beto' }, code, null);
  await ask('ana', { type: 'start' }, code, null);
  for (;;) {
    const turns = await Promise.all(['ana', 'beto'].map(async (user) => ({ user, room: (await ask(user, { type: 'sync' }, code, null)).room! })));
    const mine = turns.find(({ room }) => room.view!.current === HUMAN)!;
    if (mine.room.phase === 'finished' || mine.room.view!.winner !== null) break;
    await ask(mine.user, { type: 'play', turn: mine.room.turn, action: decide(mine.room.view!) }, code, null);
  }
  const link = openLink(wire('ana'), (await ask('ana', { type: 'sync' }, code, null)).room!);
  await ask('beto', { type: 'again' }, code, null);
  await pass(1_000);
  assert.equal(link.get().room.phase, 'lobby');
  assert.notEqual(gameNow(link.get().table!.feed).winner, null);
  assert.equal(await link.ask({ type: 'again' }), null);
  assert.ok(link.get().room.seats.every(({ ready }) => ready));
  await ask('ana', { type: 'start' }, code, null);
  await pass(1_000);
  assert.equal(link.get().room.phase, 'playing');
  assert.equal(gameNow(link.get().table!.feed).winner, null);
  link.close();
  mock.timers.reset();
});

test('late and repeated answers change nothing, and a missing play asks for the whole table', async () => {
  const view = {} as GameState;
  const steps = [1, 2, 3].map((n) => ({ view: { n } }) as never);
  const feed: Feed = { turn: 10, view, steps: steps.slice(0, 2) };
  const brings = (turn: number, some: readonly never[], whole: GameState | null = null) => follow(feed, { turn, steps: some, view: whole } as Pick<Snapshot, 'turn' | 'steps' | 'view'>);
  assert.equal(brings(11, steps.slice(0, 1)), feed);
  assert.equal(brings(12, [], view), feed);
  assert.equal(latestOf(brings(13, steps)!), 13);
  assert.equal(brings(15, steps.slice(0, 1)), null);
  assert.deepEqual(brings(15, [], view), { turn: 15, view, steps: [] });
});

test('a play of the person is the same whatever the order of its parts', () => {
  assert.ok(isSame({ type: 'attack', card: 0, module: 3 }, { module: 3, card: 0, type: 'attack' } as never));
  assert.ok(!isSame({ type: 'attack', card: 0, module: 3 }, { type: 'attack', card: 0, module: 4 }));
});

test('before the server answers, no card that is not known is in the hand', async () => {
  const { ask } = server(12);
  const { code } = (await ask('ana', { type: 'create', name: 'Ana' }, null, null)).room!;
  await ask('beto', { type: 'join', name: 'Beto' }, code, null);
  await ask('ana', { type: 'start' }, code, null);
  for (const user of ['ana', 'beto']) {
    const room = (await ask(user, { type: 'sync' }, code, null)).room!;
    if (room.view!.current !== HUMAN) continue;
    const session = sessionFrom(named(room.view!, namesAt(matesOf(room), skin)));
    for (const action of legalMoves(session.game)) {
      const told = annotate(session, action, playOut(action, session.game)!, skin);
      const hand = provisional(told.session, session.game, told.record.cards).game.players[HUMAN]!.hand;
      assert.equal(hand.length, 3 - told.record.cards.length);
      assert.ok(!hand.some(isHidden));
    }
  }
});

test('a bot and a person never have the same name', () => {
  const seats = [
    { kind: 'person', name: 'kernel', bot: 0 },
    { kind: 'bot', name: '', bot: 1 },
    { kind: 'bot', name: '', bot: 2 },
  ] as const;
  assert.deepEqual(namesOf(seats, skin), ['kernel', 'Kernel (bot)', 'Pixel']);
});

const turnOf = (link: Link) => gameNow(link.get().table!.feed).current;

/** Two people at a table, with a limit, and how often the first one has asked. */
async function tableFor(seed: number, over: { answer?: () => Answer | null } = {}) {
  const { ask, wire } = server(seed);
  const made = await ask('ana', { type: 'create', name: 'Ana' }, null, null);
  const code = made.room!.code;
  await ask('beto', { type: 'join', name: 'Beto' }, code, null);
  await ask('ana', { type: 'start' }, code, null);
  const began = await ask('ana', { type: 'sync' }, code, null);
  const real = wire('ana');
  const asked: Ask[] = [];
  const counted: Wire = {
    ...real,
    ask: async (command, ...rest) => {
      asked.push(command);
      return over.answer?.() ?? real.ask(command, ...rest);
    },
  };
  return { ask, wire, code, asked, link: openLink(counted, JSON.parse(JSON.stringify(began.room)) as Snapshot) };
}

test('something else that is asked does not delay a play that has to be sent again', async () => {
  clock();
  let cut = false;
  const { link, asked } = await tableFor(5, { answer: () => (cut ? { ok: false, why: 'offline', room: null } : null) });
  while (turnOf(link) !== HUMAN) await pass(3000);
  const { room } = link.get();
  const action = legalMoves(gameNow(link.get().table!.feed))[0]!;
  cut = true;
  link.play(room.turn, action);
  await settle();
  cut = false;
  await link.ask({ type: 'slow', slow: true });
  await pass(1500);
  assert.equal(asked.filter(({ type }) => type === 'play').length, 2);
  assert.ok(link.get().room.turn > room.turn);
  link.close();
  mock.timers.reset();
});

test('a server in trouble is asked less and less, and the person is told', async () => {
  clock();
  const { link, asked } = await tableFor(6, { answer: () => ({ ok: false, why: 'busy', room: null }) });
  link.wake();
  await pass(60_000);
  assert.ok(asked.length <= 9, `${asked.length} questions`);
  assert.equal(link.get().lost, true);
  link.close();
  mock.timers.reset();
});

test('a table that everybody has left open does not ask all the time', async () => {
  clock();
  const { link, asked, wire, code, ask } = await tableFor(7);
  const other = openLink(wire('beto'), (await ask('beto', { type: 'sync' }, code, null)).room!);
  await pass(400_000, 1000);
  assert.ok(link.get().table!.mates.every(({ away }) => away));
  asked.length = 0;
  await pass(200_000, 1000);
  assert.ok(asked.length <= 12, `${asked.length} questions`);
  link.close();
  other.close();
  mock.timers.reset();
});

test('only a turn that ran out is told as played by a bot', async () => {
  clock();
  const { link, wire, code, ask } = await tableFor(8);
  const twin = openLink(wire('ana'), (await ask('ana', { type: 'sync' }, code, null)).room!);
  while (turnOf(link) !== HUMAN) await pass(3000);
  const { turn } = link.get().room;
  link.play(turn, legalMoves(gameNow(link.get().table!.feed))[0]!);
  await pass(1000);
  assert.ok(twin.get().room.turn > turn);
  assert.equal(twin.get().table!.missed, null);
  while (turnOf(link) !== HUMAN) await pass(3000);
  const mine = link.get().room.turn;
  while (link.get().room.turn === mine) await pass(3000);
  assert.equal(link.get().table!.missed, mine);
  link.close();
  twin.close();
  mock.timers.reset();
});

test('leaving is said until it is heard, unless they come back', async () => {
  clock();
  let cut = true;
  const asked: (string | null)[] = [];
  let kept: readonly string[] = [];
  const wire: Wire = {
    ask: async (_, code) => {
      asked.push(code);
      return cut ? { ok: false, why: 'offline', room: null } : { ok: true, room: null };
    },
    listen: () => () => {},
  };
  const { leave, back } = farewells(wire, (codes) => (kept = codes));
  leave('AAAAAA');
  leave('BBBBBB');
  await pass(1500);
  assert.deepEqual(kept, ['AAAAAA', 'BBBBBB']);
  assert.equal(await back('BBBBBB'), true);
  assert.equal(await back('CCCCCC'), false);
  assert.deepEqual(kept, ['AAAAAA']);
  cut = false;
  asked.length = 0;
  await pass(20_000);
  assert.deepEqual(asked, ['AAAAAA']);
  assert.deepEqual(kept, []);
  mock.timers.reset();
});

test('a goodbye said too often is said again', async () => {
  clock();
  let kept: readonly string[] = [];
  let asked = 0;
  const wire: Wire = {
    ask: async () => (++asked < 3 ? { ok: false, why: 'tooMany', room: null } : { ok: true, room: null }),
    listen: () => () => {},
  };
  farewells(wire, (codes) => (kept = codes)).leave('AAAAAA');
  await pass(500);
  assert.deepEqual(kept, ['AAAAAA']);
  await pass(5_000);
  assert.equal(asked, 3);
  assert.deepEqual(kept, []);
  mock.timers.reset();
});

test('an old version leaves the goodbye for the new one', async () => {
  let kept: readonly string[] = [];
  const wire: Wire = { ask: async () => ({ ok: false, why: 'outdated', room: null }), listen: () => () => {} };
  farewells(wire, (codes) => (kept = codes)).leave('AAAAAA');
  await settle();
  assert.deepEqual(kept, ['AAAAAA']);
});

test('asking while the server still waits for a late play does not delay the next question', async () => {
  clock();
  const { link } = await tableFor(9);
  while (turnOf(link) !== HUMAN) await pass(3000);
  const { deadline, room } = link.get();
  await pass(deadline! - Date.now() + 500);
  link.wake();
  await pass(6000);
  assert.ok(link.get().room.turn > room.turn);
  link.close();
  mock.timers.reset();
});

test('whoever is told to slow down waits, and the play is not lost', async () => {
  clock();
  const { ask, wire } = server(6);
  const { code } = (await ask('ana', { type: 'create', name: 'Ana' }, null, null)).room!;
  await ask('beto', { type: 'join', name: 'Beto' }, code, null);
  await ask('ana', { type: 'start' }, code, null);
  const first = (await ask('ana', { type: 'sync' }, code, null)).room!;
  const who = first.view!.current === HUMAN ? 'ana' : 'beto';
  const room = (await ask(who, { type: 'sync' }, code, null)).room!;
  let slow = true;
  let asked = 0;
  const real = wire(who);
  const link = openLink({ ...real, ask: async (...all) => (asked++, slow ? { ok: false, why: 'tooMany', room: null } : real.ask(...all)) }, room);
  link.play(room.turn, decide(room.view!));
  await pass(20_000);
  assert.ok(asked >= 3 && asked <= 7, String(asked));
  assert.equal(link.get().gone, null);
  assert.equal(link.get().room.turn, room.turn);
  slow = false;
  await pass(20_000);
  assert.ok(link.get().room.turn > room.turn);
  assert.equal(link.get().lost, false);
  link.close();
  mock.timers.reset();
});
