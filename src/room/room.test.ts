import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decide } from '../engine/bot.ts';
import { legalMoves } from '../engine/moves.ts';
import type { Action, GameState } from '../engine/types.ts';
import { SKINS } from '../game/skins.ts';
import { hiddenIn, isHidden, receive } from '../game/view.ts';
import { handle, type Reply, type Store } from './handle.ts';
import { markOf, originOf, pacer } from './pace.ts';
import { codeFrom, PROTOCOL, requestFrom } from './request.ts';
import { apply, nameFrom, newRoom, SILENCE, type Command, type Dice, type Outcome, type Refusal, type Room, type Seen, type Snapshot } from './room.ts';

const diceOf = (seed: number): Dice => {
  let n = seed;
  return { id: () => `id-${n++}`, below: (max) => (n = (n * 48271 + 11) % 2147483647) % max };
};
const dice = diceOf(7);
const ok = (result: Outcome | Refusal): Outcome => {
  assert.notEqual(typeof result, 'string', String(result));
  return result as Outcome;
};
const act = (room: Room, user: string, command: Command, now = 0) => ok(apply(room, user, command, now, dice)).room;

/** A room with these people, and as many bots, already playing. Ana has the turn. */
function table(people: readonly string[], bots: number, now = 0, limit: 45 | 90 | 0 = 45): Room {
  let room = newRoom(people[0]!, people[0]!, 'AAAAAA', now, dice) as Room;
  for (const name of people.slice(1)) room = act(room, name, { type: 'join', name }, now);
  for (let i = 0; i < bots; i++) room = act(room, people[0]!, { type: 'addBot' }, now);
  room = act(room, people[0]!, { type: 'limit', limit }, now);
  const first: Dice = { id: dice.id, below: (n) => (n > 6 ? 12345 : 0) };
  return ok(apply(room, people[0]!, { type: 'start' }, now, first)).room;
}
const turnOf = (room: Room) => room.seats[room.game!.current]!;
/** Whoever has the turn plays, if they are a person. */
const playOne = (room: Room, now: number): Outcome => {
  const seat = room.game!.current;
  const action = decide(room.game!);
  const count = room.seats.length;
  const mine = action.type === 'swapSystems' ? { ...action, player: (action.player - seat + count) % count } : action;
  return ok(apply(room, turnOf(room).user!, { type: 'play', turn: room.turn, action: mine }, now, dice));
};

test('people come in with a name, and only the host runs the room', () => {
  let room = newRoom('ana', 'Ana', 'AAAAAA', 0, dice) as Room;
  const no = (user: string, command: Command) => apply(room, user, command, 0, dice);
  assert.equal(no('beto', { type: 'join', name: ' ána ' }), 'nameTaken');
  assert.equal(no('beto', { type: 'join', name: 'Tú' }), 'badName');
  assert.equal(no('beto', { type: 'sync' }), 'noRoom');
  assert.equal(no('ana', { type: 'start' }), 'needPeople');
  room = act(room, 'beto', { type: 'join', name: 'Beto' });
  assert.equal(act(room, 'beto', { type: 'join', name: 'Otro' }).seats.length, 2);
  for (const command of [{ type: 'start' }, { type: 'addBot' }, { type: 'limit', limit: 0 }, { type: 'remove', seat: room.seats[0]!.id }] as const) {
    assert.equal(no('beto', command), 'notHost');
  }
  for (let i = 0; i < 4; i++) room = act(room, 'ana', { type: 'addBot' });
  assert.deepEqual(room.seats.map((seat) => seat.bot), [0, 0, 1, 2, 3, 4]);
  assert.equal(no('ana', { type: 'addBot' }), 'full');
  assert.equal(no('caro', { type: 'join', name: 'Caro' }), 'full');
  // The number of a bot that left is free again.
  room = act(act(room, 'ana', { type: 'remove', seat: room.seats[2]!.id }), 'ana', { type: 'addBot' });
  assert.deepEqual(room.seats.map((seat) => seat.bot), [0, 0, 2, 3, 4, 1]);
  room = act(room, 'ana', { type: 'remove', seat: room.seats[1]!.id });
  assert.equal(no('beto', { type: 'join', name: 'Beto' }), 'removed');
  assert.equal(no('beto', { type: 'sync' }), 'noRoom');
});

test('names are short, readable and not invisible', () => {
  assert.equal(nameFrom('  Ana   Luz '), 'Ana Luz');
  for (const name of ['Ñandú', 'José-Ma.', '李小龙', "O'Hara"]) assert.equal(nameFrom(name), name);
  for (const name of ['', 'A', 'Una muy larga', 'Ana\u202e', 'A\u200bna', '<b>', 'Ana\nLuz', '😀😀', 'Ana\u3164', '\u3164\u3164']) assert.equal(nameFrom(name), null, name);
});

test('the clock: a bot plays for whoever runs out of time, and after two it stops waiting', () => {
  let room = table(['ana', 'beto'], 0);
  const wait = (user: string, now: number) => ok(apply(room, user, { type: 'sync' }, now, dice));
  room = wait('ana', 40_000).room;
  assert.equal(wait('beto', 46_000).seen.length, 0, 'the network has a moment');
  let out = wait('beto', 47_001);
  assert.equal(out.seen.length, 1);
  room = out.room;
  assert.equal(room.seats[0]!.missed, 1);
  // Three more seconds, to see what was played.
  assert.equal(room.since + room.watch, 50_001);
  room = playOne(room, 50_000).room;
  assert.equal(turnOf(room).user, 'ana');
  room = act(room, 'ana', { type: 'sync' }, 90_000);
  room = act(room, 'beto', { type: 'sync' }, 101_000);
  assert.equal(room.seats[0]!.missed, 2);
  // Away: Beto plays, and a bot plays for Ana at once.
  out = playOne(room, 102_000);
  assert.equal(out.seen.length, out.room.phase === 'finished' ? 1 : 2);
  room = act(out.room, 'ana', { type: 'back' }, 103_000);
  assert.equal(room.seats[0]!.missed, 0);
});

test('whoever asks for more time gets twice as much, and without a limit nobody is hurried', () => {
  let room = act(table(['ana', 'beto'], 0), 'ana', { type: 'slow', slow: true });
  room = act(room, 'ana', { type: 'sync' }, 50_000);
  assert.equal(ok(apply(room, 'beto', { type: 'sync' }, 91_000, dice)).seen.length, 0);
  assert.equal(ok(apply(room, 'beto', { type: 'sync' }, 92_001, dice)).seen.length, 1);

  let free = table(['ana', 'beto'], 0, 0, 0);
  for (let now = 0; now < 3_600_000; now += 20_000) {
    for (const user of ['ana', 'beto']) {
      const out = ok(apply(free, user, { type: 'sync' }, now, dice));
      assert.equal(out.seen.length, 0);
      free = out.room;
    }
  }
});

test('somebody who gives no sign is waited for once, and comes back to their own turn', () => {
  let room = table(['ana', 'beto'], 0, 0, 0);
  const late = SILENCE + 30_000;
  room = act(room, 'ana', { type: 'sync' }, late - 1000);
  room = playOne(room, late).room;
  assert.equal(turnOf(room).user, 'beto');
  const at = (now: number) => ok(apply(room, 'ana', { type: 'sync' }, now, dice));
  assert.equal(at(late + 9_000).seen.length, 0);
  const back = ok(apply(room, 'beto', { type: 'sync' }, late + 9_000, dice));
  assert.equal(back.seen.length, 0);
  assert.equal(back.room.since, late + 9_000);
  room = at(late + 10_001).room;
  assert.equal(turnOf(room).user, 'ana');
  assert.ok(room.seats[1]!.skipped);
  assert.equal(room.seats[1]!.missed, 0);
  const next = playOne(room, late + 11_000);
  if (next.room.phase === 'playing') assert.equal(turnOf(next.room).user, 'ana', 'nobody waits for Beto again');
});

test('with nobody there the table waits, and whoever returns has all their time', () => {
  let room = table(['ana', 'beto'], 2);
  const later = 3_600_000;
  const out = ok(apply(room, 'ana', { type: 'sync' }, later, dice));
  assert.equal(out.seen.length, 0);
  assert.equal(out.room.since, later);
  assert.equal(out.room.acted, 0, 'being there is not doing something');
  assert.equal(act(out.room, 'ana', { type: 'back' }, later).acted, 0);
  room = out.room;
  assert.equal(turnOf(room).user, 'ana');
});

test('a stand-in takes the place of whoever leaves, and the room ends with the last person', () => {
  let room = table(['ana', 'beto', 'caro'], 0);
  room = act(room, 'ana', { type: 'leave' });
  assert.equal(room.seats[0]!.kind, 'standIn');
  assert.equal(room.seats[0]!.name, 'ana');
  assert.equal(room.host, 'beto');
  assert.ok(room.turn > 0, 'the stand-in plays at once');
  assert.equal(apply(room, 'ana', { type: 'sync' }, 0, dice), 'noRoom');
  assert.equal(apply(room, 'ana', { type: 'join', name: 'ana' }, 0, dice), 'started');
  room = act(act(room, 'beto', { type: 'leave' }), 'caro', { type: 'leave' });
  assert.equal(room.phase, 'closed');
});

test('a play counts once, in its turn, and only if it is legal', () => {
  const room = table(['ana', 'beto'], 0);
  const play = (user: string, turn: number, action: Action) => apply(room, user, { type: 'play', turn, action }, 0, dice);
  const mine = legalMoves(room.game!)[0]!;
  assert.equal(play('beto', room.turn, mine), 'stale');
  assert.equal(play('ana', room.turn + 1, mine), 'stale');
  assert.equal(play('ana', room.turn - 1, mine), 'stale');
  assert.equal(play('ana', room.turn, { type: 'discard', cards: [room.game!.players[1]!.hand[0]!.id] }), 'illegal');
  assert.equal(play('ana', room.turn, { type: 'swapSystems', card: 67, player: 5 }), 'illegal');
  assert.equal(ok(play('ana', room.turn, mine)).seen.length, 1);
});

test('a play that comes too late does not count, unless they were away', () => {
  const late = (room: Room, now: number) =>
    ok(apply(room, 'ana', { type: 'play', turn: room.turn, action: { type: 'discard', cards: [room.game!.players[0]!.hand[2]!.id] } }, now, dice));
  const room = act(table(['ana', 'beto'], 0), 'ana', { type: 'sync' }, 40_000);
  assert.equal(late(room, 46_900).room.seats[0]!.missed, 0);
  const out = late(room, 48_000);
  assert.equal(out.seen.length, 1);
  assert.equal(out.room.seats[0]!.missed, 1);
  // Nobody was there, so the clock waited for them.
  assert.equal(late(table(['ana', 'beto'], 0), 200_000).room.seats[0]!.missed, 0);
});

test('the time of a turn is not cut short while it runs', () => {
  let room = act(table(['ana', 'beto'], 0), 'ana', { type: 'slow', slow: true });
  room = act(room, 'ana', { type: 'slow', slow: false }, 50_001);
  assert.equal(turnOf(room).user, 'ana');
  assert.equal(turnOf(act(act(room, 'ana', { type: 'sync' }, 90_000), 'beto', { type: 'sync' }, 92_001)).user, 'beto');
  // Somebody fast does not take from the next one the time to see what came before.
  let busy = table(['ana', 'beto', 'caro'], 0);
  busy = playOne(busy, 0).room;
  busy = playOne(busy, 500).room;
  if (busy.phase === 'playing') assert.equal(busy.since + busy.watch, 6_000);
});

test('the room goes to somebody who wants another game', () => {
  let room = table(['ana', 'beto', 'caro', 'dani'], 0);
  for (let now = 0; room.phase === 'playing'; now += 100) room = playOne(room, now).room;
  room = act(act(room, 'caro', { type: 'again' }), 'dani', { type: 'again' });
  room = act(room, 'ana', { type: 'leave' });
  assert.equal(room.host, 'caro');
  assert.equal(act(room, 'caro', { type: 'start' }).seats.length, 2);
  // And when the one who has it gives no sign.
  let quiet = act(newRoom('ana', 'Ana', 'AAAAAA', 0, dice) as Room, 'beto', { type: 'join', name: 'Beto' });
  quiet = act(quiet, 'beto', { type: 'sync' }, SILENCE + 1);
  assert.equal(quiet.host, 'beto');
});

test('with nobody playing, bots do not finish the game on their own', () => {
  let room = table(['ana', 'beto'], 3);
  let now = 0;
  // Both let their turns go by, with the screen open.
  for (; now < 1_000_000; now += 1_000) for (const user of ['ana', 'beto']) room = act(room, user, { type: 'sync' }, now);
  assert.equal(room.phase, 'playing');
  assert.deepEqual(room.seats.slice(0, 2).map((seat) => seat.missed), [2, 2]);
  const { turn } = room;
  room = act(room, 'ana', { type: 'sync' }, now + 50_000);
  assert.equal(room.turn, turn);
});

test('anything, in any order: the table always makes sense', () => {
  const users = ['ana', 'beto', 'caro', 'dani'];
  for (let seed = 1; seed <= 60; seed++) {
    const chance = diceOf(seed * 977);
    let room = newRoom('ana', 'ana', 'AAAAAA', 0, chance) as Room;
    let now = 0;
    for (let i = 0; i < 400 && room.phase !== 'closed'; i++) {
      now += [0, 300, 5_000, 30_000, 70_000][chance.below(5)]!;
      const user = users[chance.below(4)]!;
      const seat = room.seats.findIndex((one) => one.user === user);
      const moves = room.game && room.game.winner === null && room.game.current === seat ? legalMoves(room.game) : [];
      const pick = moves[chance.below(Math.max(1, moves.length))];
      const count = room.seats.length;
      const action = pick?.type === 'swapSystems' ? { ...pick, player: (pick.player - seat + count) % count } : pick;
      const command = (
        [
          { type: 'join', name: user },
          { type: 'sync' },
          { type: 'sync' },
          { type: 'addBot' },
          { type: 'remove', seat: room.seats[chance.below(count)]!.id },
          { type: 'limit', limit: ([45, 90, 0] as const)[chance.below(3)]! },
          { type: 'start' },
          { type: 'start' },
          { type: 'back' },
          { type: 'slow', slow: chance.below(2) === 0 },
          { type: 'again' },
          chance.below(12) === 0 ? { type: 'leave' } : { type: 'sync' },
        ] satisfies Command[]
      )[chance.below(12)]!;
      const result = apply(room, user, action && chance.below(3) > 0 ? { type: 'play', turn: room.turn, action } : command, now, chance);
      if (typeof result === 'string') continue;
      const next = result.room;
      assert.ok(next.revision >= room.revision && next.turn >= room.turn && next.turn >= next.start);
      assert.equal(next.game === null, next.phase === 'lobby' || (next.phase === 'closed' && !next.game));
      if (next.phase !== 'closed') assert.equal(next.seats.filter((one) => one.user === next.host).length, 1);
      if (next.game) {
        const { players, deck, discardPile } = next.game;
        const cards = [...deck, ...discardPile, ...players.flatMap((p) => [...p.hand, ...p.system.flatMap((m) => m.attached)])];
        assert.equal(cards.length + players.reduce((sum, p) => sum + p.system.length, 0), 68);
        assert.equal(players.length, next.seats.length);
        assert.equal(next.unseen.length, next.seats.length);
      }
      room = next;
    }
  }
});

test('a turn that runs out is played and kept when somebody asks', async () => {
  const store = memory();
  const chance = diceOf(5);
  let now = 0;
  let code = '';
  const ask = (user: string, command: unknown, from: number | null = null) =>
    handle(store, user, { protocol: PROTOCOL, code, from, command }, () => now, chance);
  code = (await ask('ana', { type: 'create', name: 'Ana' })).room!.code;
  await ask('beto', { type: 'join', name: 'Beto' });
  const begun = (await ask('ana', { type: 'start' })).room!;
  assert.ok(begun.view && begun.left === 45_000 && begun.silent.every((one) => !one));
  for (const at of [26_000, 47_001]) {
    now = at;
    await ask('ana', { type: 'sync' });
    await ask('beto', { type: 'sync' });
  }
  const after = (await ask('beto', { type: 'sync' }, begun.turn)).room!;
  assert.equal(after.turn, begun.turn + 1);
  assert.equal(after.steps.length, 1);
  assert.ok(after.left! > 40_000);
  now = 47_001 + SILENCE + 1;
  const alone = (await ask('beto', { type: 'sync' })).room!;
  assert.equal(alone.silent.filter(Boolean).length, 1);

  // A device that stayed in the last game gets the new table, and not plays that it cannot follow.
  const old = JSON.parse(store.rooms.get(code)!.text) as Room;
  let room = act(old, 'ana', { type: 'sync' }, now);
  for (; room.phase === 'playing'; now += 100) room = playOne(room, now).room;
  const last = room.turn;
  room = act(act(act(room, 'ana', { type: 'again' }, now), 'caro', { type: 'join', name: 'Caro' }, now), 'beto', { type: 'again' }, now);
  store.rooms.set(code, { text: JSON.stringify(act(room, room.host, { type: 'start' }, now)), stamp: 1 });
  const stale = (await ask('ana', { type: 'sync' }, last)).room!;
  assert.ok(stale.view && stale.view.players.length === 3 && stale.steps.length === 0);
});

test('between reading the room and its plays, others can go on: nobody gets a play that is not theirs', async () => {
  const store = memory();
  const chance = diceOf(3);
  const base = table(['ana', 'beto', 'caro'], 0);
  await store.create(base);
  const one = playOne(base, 0);
  await store.save(one.room, 1, one.seen, true);
  const two = playOne(one.room, 0);
  const slow: Store = {
    ...store,
    load: async (code) => {
      const loaded = await store.load(code);
      if (loaded?.stamp === 2) await store.save(two.room, 2, two.seen, true);
      return loaded;
    },
  };
  const { room } = await handle(slow, 'beto', { protocol: PROTOCOL, code: 'AAAAAA', from: base.turn, command: { type: 'sync' } }, () => 0, chance);
  assert.deepEqual(room!.steps, [one.seen[0]!.steps[1]]);
  assert.equal(room!.turn, one.room.turn);
});

test('another game: only those who want it, and new people', () => {
  let room = table(['ana', 'beto', 'caro'], 1);
  for (let now = 0; room.phase === 'playing'; now += 100) room = playOne(room, now).room;
  assert.equal(room.phase, 'finished');
  assert.equal(apply(room, 'dani', { type: 'join', name: 'Dani' }, 0, dice), 'started');
  room = act(room, 'beto', { type: 'again' });
  assert.equal(room.phase, 'lobby');
  assert.equal(room.game, null);
  room = act(room, 'dani', { type: 'join', name: 'Dani' });
  // Ana created it and is still there, so it is still hers. By starting she says she wants to play.
  room = act(room, 'ana', { type: 'start' });
  assert.deepEqual(room.seats.map((seat) => seat.user ?? 'bot').sort(), ['ana', 'beto', 'bot', 'dani']);
  assert.ok(room.start > 0 && room.turn >= room.start);
});

test('only what is understood whole comes in', () => {
  const ask = (command: unknown, rest = {}) => requestFrom({ protocol: PROTOCOL, code: 'abc-234', command, ...rest });
  assert.deepEqual(ask({ type: 'sync' }), { from: null, code: 'ABC234', command: { type: 'sync' } });
  assert.equal(requestFrom({ protocol: 99, command: { type: 'sync' } }), 'outdated');
  assert.equal(codeFrom('ABC10O'), null);
  for (const body of [null, 1, 'x', [], {}]) assert.ok([null, 'outdated'].includes(requestFrom(body) as null));
  const bad: unknown[] = [
    null,
    { type: 'nothing' },
    { type: '__proto__' },
    { type: 'limit', limit: 1 },
    { type: 'limit', limit: '45' },
    { type: 'join', name: 'x'.repeat(61) },
    { type: 'play', turn: 0 },
    { type: 'play', turn: -1, action: { type: 'install', card: 0 } },
    ...[
      { type: 'pass' },
      { type: 'install', card: '0' },
      { type: 'install', card: 1.5 },
      { type: 'install', card: NaN },
      { type: 'discard', cards: [1, 2, 3, 4] },
      { type: 'discard', cards: '123' },
      { type: 'swapSystems', card: 1, player: 6 },
      { type: 'contagion', card: 1, transfers: [{ from: 1 }] },
      { type: 'contagion', card: 1, transfers: Array(6).fill({ from: 1, to: 2 }) },
    ].map((action) => ({ type: 'play', turn: 0, action })),
  ];
  for (const command of bad) assert.equal(ask(command), null, JSON.stringify(command));
  for (const from of [-1, 1.5, '3', {}]) assert.equal(ask({ type: 'sync' }, { from }), null);
  // Nothing else travels with it.
  assert.deepEqual(ask({ type: 'play', turn: 0, action: { type: 'install', card: 0, more: 1 }, user: 'ana' }), {
    from: null,
    code: 'ABC234',
    command: { type: 'play', turn: 0, action: { type: 'install', card: 0 } },
  });
});

/** Like the database: everything goes in and out as text. */
function memory(): Store & { readonly rooms: Map<string, { text: string; stamp: number }> } {
  const rooms = new Map<string, { text: string; stamp: number }>();
  const plays = new Map<string, string[]>();
  return {
    rooms,
    load: async (code) => {
      const kept = rooms.get(code);
      return kept ? { room: JSON.parse(kept.text) as Room, stamp: kept.stamp } : null;
    },
    create: async (room) => !rooms.has(room.code) && !!rooms.set(room.code, { text: JSON.stringify(room), stamp: 1 }),
    save: async (room, stamp, seen) => {
      if (rooms.get(room.code)?.stamp !== stamp) return false;
      rooms.set(room.code, { text: JSON.stringify(room), stamp: stamp + 1 });
      plays.set(room.id, [...(plays.get(room.id) ?? []), ...seen.map((one) => JSON.stringify(one))]);
      return true;
    },
    steps: async (room, seat, from, to) =>
      (plays.get(room) ?? []).map((text) => JSON.parse(text) as Seen).filter((one) => one.turn > from && one.turn <= to).map((one) => one.steps[seat]!),
    allow: async () => true,
  };
}

test('whole games through the door: everybody follows the same table, and nobody gets what is not theirs', async () => {
  for (const [count, bots, seed] of [[2, 0, 1], [2, 2, 2], [3, 1, 3], [4, 0, 4], [6, 0, 5], [2, 4, 6]] as const) {
    const store = memory();
    const chance = diceOf(seed * 1000);
    let now = 1_000_000;
    const users = Array.from({ length: count }, (_, i) => `user-secret-${i}`);
    const screens = users.map(() => ({ game: null as GameState | null, turn: null as number | null, room: null as Snapshot | null }));
    let code = '';
    const ask = async (who: number, command: unknown): Promise<Reply> => {
      const screen = screens[who]!;
      const reply = await handle(store, users[who]!, { protocol: PROTOCOL, code, from: screen.turn, command }, () => now, chance);
      const text = JSON.stringify(reply);
      for (const user of users) assert.ok(!text.includes(user), 'who somebody is stays in the server');
      const { room } = reply;
      if (room) {
        if (room.view) screen.game = room.view;
        for (const step of room.steps) {
          screen.game = receive({ game: screen.game!, notes: room.seats.map(() => ''), tossed: hiddenIn(screen.game!) }, step, SKINS.systems).session.game;
        }
        screen.turn = room.phase === 'lobby' ? null : room.turn;
        screen.room = room;
        for (const view of [room.view, ...room.steps.map((step) => step.view)]) {
          if (!view) continue;
          assert.ok(view.deck.every(isHidden) && view.players.slice(1).every((p) => p.hand.every(isHidden)) && view.random === '0');
        }
      }
      return reply;
    };

    const made = await ask(0, { type: 'create', name: 'Persona 0' });
    assert.ok(made.ok);
    code = made.room!.code;
    for (let i = 1; i < count; i++) assert.ok((await ask(i, { type: 'join', name: `Persona ${i}` })).ok);
    for (let i = 0; i < bots; i++) assert.ok((await ask(0, { type: 'addBot' })).ok);
    assert.ok((await ask(0, { type: 'start' })).ok);

    for (let guard = 0; guard < 800; guard++) {
      now += 500;
      // Somebody may miss some, and then follow from where they were.
      for (let i = 0; i < count; i++) if ((guard + i) % 3 !== 0) await ask(i, { type: 'sync' });
      const who = screens.findIndex(({ room, game }) => room?.phase === 'playing' && game?.current === 0);
      if (screens.every(({ room }) => room?.phase === 'finished')) break;
      if (who < 0) continue;
      const { game, turn } = screens[who]!;
      const reply = await ask(who, { type: 'play', turn, action: decide(game!) });
      assert.ok(reply.ok || reply.why === 'stale', JSON.stringify(reply).slice(0, 200));
    }
    const kept = JSON.parse(store.rooms.get(code)!.text) as Room;
    assert.equal(kept.phase, 'finished');
    screens.forEach(({ game, room }, i) => {
      assert.equal(game!.winner, (kept.game!.winner! - room!.you + room!.seats.length) % room!.seats.length, `screen ${i}`);
      game!.players.forEach((player, place) => assert.deepEqual(player.system, kept.game!.players[(place + room!.you) % room!.seats.length]!.system));
    });
  }
});

test('two at once: both are heard, one after the other', async () => {
  const store = memory();
  const chance = diceOf(99);
  const ask = (user: string, code: string, command: unknown) => handle(store, user, { protocol: PROTOCOL, code, command }, () => 5, chance);
  const { room } = await ask('ana', '', { type: 'create', name: 'Ana' });
  const replies = await Promise.all(['b', 'c', 'd', 'e', 'f', 'g'].map((user) => ask(user, room!.code, { type: 'join', name: `Juan ${user}` })));
  assert.equal(replies.filter((reply) => reply.ok).length, 5);
  assert.equal(replies.filter((reply) => !reply.ok && reply.why === 'full').length, 1);
});

test('a flood has an end: in each window, for each one, and without filling the memory', () => {
  const can = pacer(3, 1_000);
  assert.deepEqual([1, 2, 3, 4].map(() => can('a', 500)), [true, true, true, false]);
  assert.ok(can('b', 500) && can('a', 1_000));
  for (let i = 0; i < 50_000; i++) can(`x${i}`, 1_000);
  assert.ok(can('a', 1_000));
});

test('a network is one address, or one block of them, and its mark does not say which', async () => {
  assert.equal(originOf(' 203.0.113.7 '), '203.0.113.7');
  assert.equal(originOf('::ffff:203.0.113.7'), '203.0.113.7');
  assert.equal(originOf('2001:db8:0:1:aaaa::1'), originOf('2001:0DB8:0000:0001:ffff:1:2:3'));
  assert.notEqual(originOf('2001:db8:0:1::1'), originOf('2001:db8:0:2::1'));
  assert.equal(originOf('2001:db8::1'), '2001:db8:0:0');
  assert.equal(originOf('::1'), '0:0:0:0');
  for (const bad of [null, '', 'x', '1.2.3', "1.1.1.1'; drop", 'a'.repeat(200), '203.0.113.7, 1.1.1.1']) assert.equal(originOf(bad), null);
  const mark = await markOf('203.0.113.7', 'secret');
  assert.match(mark, /^[0-9a-f]{32}$/);
  assert.equal(mark, await markOf('203.0.113.7', 'secret'));
  assert.notEqual(mark, await markOf('203.0.113.7', 'other'));
});

test('everything that is asked counts, and whoever asks too much does not get to the room', async () => {
  const asked: string[] = [];
  const store: Store = { ...memory(), allow: async (_, what) => (asked.push(what), false), load: async () => assert.fail('it was read') };
  for (const command of [{ type: 'sync' }, { type: 'play', turn: 0, action: { type: 'install', card: 0 } }, { type: 'join', name: 'Ana' }, { type: 'start' }]) {
    const reply = await handle(store, 'ana', { protocol: PROTOCOL, code: 'AAAAAA', command }, () => 0, dice);
    assert.ok(!reply.ok && reply.why === 'tooMany');
  }
  assert.deepEqual(asked, ['often', 'often', 'join', 'other']);
});
