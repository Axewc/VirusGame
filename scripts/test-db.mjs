// Tries supabase/migrations on a Postgres of its own, which it creates in a temporary folder and deletes at the end. It needs
// Postgres installed. Roles, `auth` and `realtime` are imitations of Supabase's: what depends on the real ones is not tested.
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { SECURE } from '../src/room/dice.ts';
import { handle } from '../src/room/handle.ts';
import { PROTOCOL } from '../src/room/request.ts';
import { markOf } from '../src/room/pace.ts';
import { storeOn } from '../src/room/store.ts';
import { decide } from '../src/engine/bot.ts';
import { legalMoves } from '../src/engine/moves.ts';

// Short: the path of a socket has a limit.
const home = mkdtempSync('/tmp/cs-db-');
const data = join(home, 'data');
const args = ['-h', home, '-U', 'postgres', '-d', 'postgres', '-qAtX', '-v', 'ON_ERROR_STOP=1'];
const run = promisify(execFile);
const sql = async (text) => (await run('psql', [...args, '-c', text], { maxBuffer: 1 << 26 })).stdout.trim();
const as = (role, user, text) => sql(`begin; set local role ${role}; set local app.uid = '${user}'; ${text}; commit;`);
const fails = (promise, why) => assert.rejects(promise, (error) => why.test(error.stderr) || assert.fail(error.stderr));
const quote = (value) =>
  value === null ? 'null' : typeof value === 'object' ? `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb` : typeof value === 'string' ? `'${value.replaceAll("'", "''")}'` : String(value);

const STUBS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  create schema auth; grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, is_anonymous boolean not null, created_at timestamptz not null,
    email text, phone text, email_change text, phone_change text,
    raw_user_meta_data jsonb, email_change_sent_at timestamptz);
  create table auth.mfa_factors (id uuid, friendly_name text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  create table auth.sessions (user_id uuid, created_at timestamptz, refreshed_at timestamp);
  create schema realtime; grant usage on schema realtime to anon, authenticated, service_role;
  create table realtime.messages (topic text, extension text, payload jsonb, event text, private boolean);
  alter table realtime.messages enable row level security;
  grant select, insert on realtime.messages to anon, authenticated, service_role;
  create function realtime.topic() returns text language sql stable as $$ select current_setting('app.topic', true) $$;
  create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language sql as
    $$ insert into realtime.messages values (topic, 'broadcast', payload, event, private) $$;
  create schema cron; create table cron.job_run_details (end_time timestamptz);
  create function cron.schedule(text, text, text) returns bigint language sql as $$ select 1::bigint $$;
`;

// Without a language, Postgres does not start on macOS.
const env = { ...process.env, LC_ALL: 'C' };
const SEED = Number(process.env.SEED ?? 1);
let server;
let ended;
try {
  execFileSync('initdb', ['-D', data, '-U', 'postgres', '-A', 'trust', '--no-sync'], { stdio: 'ignore', env });
  server = spawn('postgres', ['-D', data, '-k', home, '-c', 'listen_addresses=', '-c', 'fsync=off'], { stdio: 'ignore', env });
  ended = new Promise((done) => server.once('exit', done));
  for (let i = 0; ; i++) {
    try {
      await sql('select 1');
      break;
    } catch (error) {
      if (i > 50) throw error;
      await new Promise((done) => setTimeout(done, 100));
    }
  }
  await sql(STUBS);
  for (const file of readdirSync('supabase/migrations').sort()) {
    await sql(readFileSync(join('supabase/migrations', file), 'utf8').replace(/^create extension.*pg_cron;$/m, ''));
  }

  const call = async (name, params) => {
    const list = Object.entries(params).map(([key, value]) => `${key} => ${quote(value)}`);
    const text = await as('service_role', '', `select to_jsonb(public.${name}(${list.join(', ')}))`);
    return text ? JSON.parse(text) : null;
  };
  const network = await markOf('203.0.113.7', 'secret');
  const real = storeOn(call, network);
  // What each seat should get, to compare it with what the database gives back.
  const wrote = new Map();
  const store = {
    ...real,
    save: async (room, stamp, seen, tell) => {
      const saved = await real.save(room, stamp, seen, tell);
      if (saved) for (const one of seen) wrote.set(one.turn, one.steps);
      return saved;
    },
  };
  // Always the same deal, and a long one. Codes and rooms are still by chance.
  const dice = { id: SECURE.id, below: (n) => (n > 1000 ? SEED : n <= 6 ? 0 : SECURE.below(n)) };
  const ask = (user, code, command, from = null) =>
    handle(store, user, { protocol: PROTOCOL, code, from, command }, Date.now, dice);

  const [ana, beto, caro] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
  const made = await ask(ana, '', { type: 'create', name: "O'Ana" });
  assert.ok(made.ok);
  const { code, id } = made.room;
  assert.ok((await ask(beto, code, { type: 'join', name: 'Beto' })).ok);
  await ask(ana, code, { type: 'addBot' });
  const begun = await ask(ana, code, { type: 'start' });
  assert.ok(begun.ok);

  // The same play eight times at once, like a double tap on a bad network: it counts once.
  const views = { [ana]: (await ask(ana, code, { type: 'sync' })).room, [beto]: (await ask(beto, code, { type: 'sync' })).room };
  const who = [ana, beto].find((user) => views[user].view.current === 0);
  const { view, turn } = views[who];
  const action = legalMoves(view).find((one) => one.type === 'discard');
  const replies = await Promise.all(Array.from({ length: 8 }, () => ask(who, code, { type: 'play', turn, action }, turn)));
  assert.equal(replies.filter((reply) => reply.ok).length, 1);
  assert.equal(replies.filter((reply) => !reply.ok && reply.why === 'stale').length, 7);
  const after = (await ask(who, code, { type: 'sync' }, turn)).room;
  assert.equal(after.steps.length, after.turn - turn);
  assert.equal(Number(await sql(`select count(*) from rooms.steps where room_id = '${id}'`)), after.turn - 1);
  assert.equal(after.turn - wrote.size, 1);

  // Until the end: each seat gets its own plays, in order, and only the last ones are kept.
  for (let i = 0; i < 400; i++) {
    // A game of an hour in a few seconds: nobody plays so fast.
    await sql('truncate rooms.pace');
    const both = { [ana]: (await ask(ana, code, { type: 'sync' })).room, [beto]: (await ask(beto, code, { type: 'sync' })).room };
    if (both[ana].phase === 'finished') break;
    const mine = [ana, beto].find((user) => both[user].view.current === 0);
    const now = both[mine];
    // Throwing cards away makes it long.
    const moves = legalMoves(now.view);
    const next = (i < 24 && moves.find((one) => one.type === 'discard')) || decide(now.view);
    assert.ok((await ask(mine, code, { type: 'play', turn: now.turn, action: next }, now.turn)).ok);
    for (const user of [ana, beto]) {
      const from = Math.max(2, now.turn - 8);
      const { room } = await ask(user, code, { type: 'sync' }, from);
      assert.deepEqual(room.steps, Array.from({ length: room.turn - from }, (_, k) => wrote.get(from + 1 + k)[room.you]));
    }
  }
  assert.ok(wrote.size > 25);
  assert.equal(Number(await sql('select count(*) from rooms.steps')), 20);
  assert.ok((await sql(`select now() - acted_at < interval '10 seconds' from rooms.rooms`)) === 't');
  await fails(as('authenticated', ana, 'insert into rooms.steps values (gen_random_uuid(), 1, null)'), /permission denied/);

  // What travels to listen to is only a number.
  const sent = JSON.parse(await sql('select jsonb_agg(distinct m) from realtime.messages m'));
  assert.ok(sent.length > 3);
  for (const message of sent) {
    assert.deepEqual(Object.keys(message.payload), ['revision']);
    assert.ok(message.private && message.topic === `room:${id}`);
  }

  // Clients: no table, no function, and they only hear about their own room.
  for (const role of ['anon', 'authenticated']) {
    for (const table of ['rooms', 'steps', 'tries', 'pace']) {
      await fails(as(role, ana, `select * from rooms.${table}`), /permission denied/);
      await fails(as(role, ana, `delete from rooms.${table}`), /permission denied/);
    }
    await fails(as(role, ana, `select public.room_load('${code}')`), /permission denied/);
    await fails(as(role, ana, `select public.room_create('{}')`), /permission denied/);
    await fails(as(role, ana, `select public.room_save('{}', 1, '[]', false)`), /permission denied/);
    await fails(as(role, ana, `select public.room_steps('${id}', 0, 0, 9)`), /permission denied/);
    await fails(as(role, ana, `select public.room_allow('${ana}', 'join')`), /permission denied/);
    await fails(as(role, ana, `select public.room_allow('${ana}', 'join', null)`), /permission denied/);
    await fails(as(role, ana, `select rooms.hit('x', '1 minute', 1)`), /permission denied/);
    await fails(as(role, ana, 'select rooms.sweep()'), /permission denied/);
  }
  const hears = async (role, user) =>
    Number((await as(role, user, `set local app.topic = 'room:${id}'; select count(*) from realtime.messages`)).split('\n').pop());
  assert.ok((await hears('authenticated', ana)) > 0);
  assert.ok((await hears('authenticated', beto)) > 0);
  assert.equal(await hears('authenticated', caro), 0);
  assert.equal(await hears('authenticated', ''), 0);
  assert.equal(await hears('anon', ana), 0);
  await fails(as('authenticated', ana, `insert into realtime.messages values ('room:${id}', 'broadcast', '{}', 'x', true)`), /row-level security/);

  // Guessing codes has an end, also many at once.
  const guesses = await Promise.all(Array.from({ length: 30 }, () => ask(caro, 'AAAAAA', { type: 'join', name: 'Caro' })));
  assert.equal(guesses.filter((reply) => reply.why === 'noRoom').length, 20);
  assert.equal(guesses.filter((reply) => reply.why === 'tooMany').length, 10);

  // Nobody asks without end, nor a whole network with many identities; and the others go on.
  await sql('truncate rooms.pace');
  const many = (user, what, origin, times) =>
    sql(`select count(*) filter (where ok) from (select public.room_allow('${user}', '${what}', '${origin}') ok from generate_series(1, ${times})) x`).then(Number);
  const dani = crypto.randomUUID();
  assert.equal((await Promise.all([many(dani, 'often', 'net-a', 100), many(dani, 'often', 'net-b', 100)])).reduce((a, b) => a + b), 120);
  assert.equal(Number(await sql(`select hits from rooms.pace where who = 'user:${dani}'`)), 120);
  assert.equal((await ask(ana, code, { type: 'sync' })).ok, true);
  let passed = 0;
  for (let i = 0; i < 9; i++) passed += await many(crypto.randomUUID(), 'often', 'net-c', 120);
  assert.equal(passed, 900);
  passed = 0;
  for (let i = 0; i < 8; i++) passed += await many(crypto.randomUUID(), 'create', 'net-c', 10);
  assert.equal(passed, 60);
  assert.ok(!(await sql('select string_agg(who, \' \') from rooms.pace')).includes('203.0.113.7'));
  assert.equal(await storeOn(call, null).allow(crypto.randomUUID(), 'often'), true);

  // Only people without an account, and what is new starts closed.
  const nobody = crypto.randomUUID();
  await fails(sql(`insert into auth.users values ('${nobody}', false, now(), 'x@example.com')`), /Only anonymous/);
  await fails(sql(`insert into auth.users values ('${nobody}', true, now(), 'x@example.com')`), /Only anonymous/);
  await sql(`insert into auth.users values ('${nobody}', true, now())`);
  await fails(sql(`update auth.users set email_change = 'x@example.com' where id = '${nobody}'`), /Only anonymous/);
  await fails(sql(`update auth.users set raw_user_meta_data = jsonb_build_object('k', repeat('x', 1000)) where id = '${nobody}'`), /Too much data/);
  assert.equal(await sql(`select email_change_sent_at > now() + interval '10 years' from auth.users where id = '${nobody}'`), 't');
  await fails(sql(`insert into auth.mfa_factors values ('${nobody}', 'x')`), /Not used here/);
  await sql(`update auth.users set created_at = now() where id = '${nobody}'; delete from auth.users where id = '${nobody}'`);
  await sql('create table public.later (id int); create function public.later() returns int language sql as $$ select 1 $$');
  for (const role of ['anon', 'authenticated']) {
    await fails(as(role, ana, 'select * from public.later'), /permission denied/);
    await fails(as(role, ana, 'select public.later()'), /permission denied/);
  }
  await sql('drop table public.later; drop function public.later()');

  // Ten minutes later they can try again, and a repeated code takes nobody's room.
  await sql(`update rooms.tries set tried_at = now() - interval '11 minutes'`);
  assert.equal((await ask(caro, 'AAAAAA', { type: 'join', name: 'Caro' })).why, 'noRoom');
  const made10 = await Promise.all(Array.from({ length: 12 }, () => ask(caro, '', { type: 'create', name: 'Caro' })));
  assert.equal(made10.filter((reply) => reply.ok).length, 10);
  const kept = await real.load(code);
  assert.equal(await real.create({ ...kept.room, id: crypto.randomUUID() }), false);
  assert.equal((await real.load(code)).room.id, id);
  await sql(`delete from rooms.rooms where id <> '${id}'`);

  // What is old goes, and what is in use stays.
  await ask(beto, code, { type: 'leave' });
  assert.equal(await hears('authenticated', beto), 0);
  // Somebody with an account can only be from before they were forbidden.
  await sql(`set session_replication_role = replica; insert into auth.users values ('${ana}', true, now() - interval '40 days'), ('${beto}', true, now() - interval '40 days'),
    ('${caro}', true, now()), ('${crypto.randomUUID()}', false, now() - interval '40 days')`);
  const used = crypto.randomUUID();
  await sql(`insert into auth.users values ('${used}', true, now() - interval '40 days');
    insert into auth.sessions values ('${used}', now() - interval '40 days', now() at time zone 'utc'), ('${beto}', now() - interval '40 days', null)`);
  await sql(`update rooms.rooms set phase = 'playing', acted_at = now() - interval '23 hours'`);
  await sql('select rooms.sweep()');
  assert.equal(Number(await sql('select count(*) from rooms.rooms')), 1);
  assert.equal(Number(await sql('select count(*) from auth.users')), 4);
  assert.equal(Number(await sql(`select count(*) from auth.users where id = '${beto}'`)), 0);
  await sql(`update rooms.rooms set acted_at = now() - interval '59 minutes', phase = 'finished'`);
  await sql('select rooms.sweep()');
  assert.equal(Number(await sql('select count(*) from rooms.rooms')), 1);
  await sql(`update rooms.rooms set acted_at = now() - interval '61 minutes'`);
  await sql('select rooms.sweep()');
  assert.equal(Number(await sql('select count(*) from rooms.rooms')), 0);
  assert.equal(Number(await sql('select count(*) from rooms.steps')), 0);

  const day = await ask(ana, '', { type: 'create', name: 'Ana' });
  await sql(`update rooms.rooms set acted_at = now() - interval '25 hours'`);
  await sql('select rooms.sweep()');
  assert.equal((await ask(ana, day.room.code, { type: 'sync' })).why, 'noRoom');

  // The last one turns off the light.
  const other = await ask(ana, '', { type: 'create', name: 'Ana' });
  assert.deepEqual(await ask(ana, other.room.code, { type: 'leave' }), { ok: true, room: null });
  assert.equal(Number(await sql('select count(*) from rooms.rooms')), 0);
  console.log('ok');
} finally {
  server?.kill('SIGINT');
  await ended;
  rmSync(home, { recursive: true, force: true });
}
