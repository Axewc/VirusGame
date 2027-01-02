-- Online rooms. Nobody reads these tables from outside: everything goes through the `room` function, which is the only one
-- that sees a game whole. The Data API does not expose this schema, and no client role has rights over its tables.

create schema rooms;
revoke all on schema rooms from public;

create table rooms.rooms (
  id uuid primary key,
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  -- Changes with each save: whoever read an older one has to read again.
  stamp bigint not null default 1,
  phase text not null,
  acted_at timestamptz not null,
  -- The whole room, as in src/room/room.ts: deck and hands included.
  room jsonb not null
);
create index on rooms.rooms (acted_at);

-- The last plays, as each seat sees them.
create table rooms.steps (
  room_id uuid not null references rooms.rooms (id) on delete cascade,
  turn bigint not null,
  seen jsonb not null,
  primary key (room_id, turn)
);

-- To stop whoever creates rooms without end, or guesses codes.
create table rooms.tries (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  what text not null check (what in ('create', 'join', 'other')),
  tried_at timestamptz not null default now()
);
create index on rooms.tries (user_id, what, tried_at);
create index on rooms.tries (tried_at);

-- Without policies: if somebody got rights by mistake, they would still see nothing.
alter table rooms.rooms enable row level security;
alter table rooms.steps enable row level security;
alter table rooms.tries enable row level security;

grant usage on schema rooms to service_role;
grant select, insert, update, delete on all tables in schema rooms to service_role;
grant usage on all sequences in schema rooms to service_role;

-- What the server calls. They run with the rights of whoever calls them, and only the server can.

create function public.room_load(p_code text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('room', r.room, 'stamp', r.stamp) from rooms.rooms r where r.code = p_code;
$$;

create function public.room_create(p_room jsonb) returns boolean
language plpgsql set search_path = '' as $$
begin
  insert into rooms.rooms (id, code, phase, acted_at, room)
  values ((p_room ->> 'id')::uuid, p_room ->> 'code', p_room ->> 'phase', to_timestamp((p_room ->> 'acted')::bigint / 1000.0), p_room)
  on conflict (code) do nothing;
  return found;
end;
$$;

-- A play is saved whole or not at all, and only over the room it was made on.
create function public.room_save(p_room jsonb, p_stamp bigint, p_seen jsonb, p_tell boolean) returns boolean
language plpgsql set search_path = '' as $$
declare
  v_id uuid := (p_room ->> 'id')::uuid;
begin
  update rooms.rooms
  set stamp = stamp + 1, phase = p_room ->> 'phase', acted_at = to_timestamp((p_room ->> 'acted')::bigint / 1000.0), room = p_room
  where id = v_id and stamp = p_stamp;
  if not found then
    return false;
  end if;

  insert into rooms.steps (room_id, turn, seen)
  select v_id, (one ->> 'turn')::bigint, one -> 'steps' from jsonb_array_elements(p_seen) one;
  -- Those from before this game, and those nobody can ask for.
  delete from rooms.steps
  where room_id = v_id and (turn <= (p_room ->> 'start')::bigint or turn <= (p_room ->> 'turn')::bigint - 20);

  -- Only that there is something new. Cards never go this way: Realtime keeps its messages for days.
  if p_tell then
    perform realtime.send(jsonb_build_object('revision', p_room -> 'revision'), 'changed', 'room:' || v_id::text, true);
  end if;

  if p_room ->> 'phase' = 'closed' then
    delete from rooms.rooms where id = v_id;
  end if;
  return true;
end;
$$;

create function public.room_steps(p_id uuid, p_seat int, p_from bigint, p_to bigint) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(s.seen -> p_seat order by s.turn), '[]'::jsonb) from rooms.steps s 
  where s.room_id = p_id and s.turn > p_from and s.turn <= p_to;
$$;

create function public.room_allow(p_user uuid, p_what text) returns boolean
language plpgsql set search_path = '' as $$
declare
  v_tries int;
begin
  -- One at a time for each person, or many at once would all count the same.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  select count(*) into v_tries from rooms.tries
  where user_id = p_user and what = p_what and tried_at > now() - interval '10 minutes';
  if v_tries >= (case p_what when 'create' then 10 when 'join' then 20 else 120 end) then
    return false;
  end if;
  insert into rooms.tries (user_id, what) values (p_user, p_what);
  return true;
end;
$$;

revoke execute on function public.room_load(text) from public, anon, authenticated;
revoke execute on function public.room_create(jsonb) from public, anon, authenticated;
revoke execute on function public.room_save(jsonb, bigint, jsonb, boolean) from public, anon, authenticated;
revoke execute on function public.room_steps(uuid, int, bigint, bigint) from public, anon, authenticated;
revoke execute on function public.room_allow(uuid, text) from public, anon, authenticated;
grant execute on function public.room_load(text) to service_role;
grant execute on function public.room_create(jsonb) to service_role;
grant execute on function public.room_save(jsonb, bigint, jsonb, boolean) to service_role;
grant execute on function public.room_steps(uuid, int, bigint, bigint) to service_role;
grant execute on function public.room_allow(uuid, text) to service_role;

-- Who can listen: the people in the room, to know there is something new. There is no policy to send, so only the server does.
-- It needs the rights of its owner to look at the table, and only answers whether whoever asks is in.
create function rooms.sits(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from rooms.rooms r
    where 'room:' || r.id::text = p_topic
      and r.room -> 'seats' @> jsonb_build_array(jsonb_build_object('user', (select auth.uid())::text))
  );
$$;
revoke execute on function rooms.sits(text) from public;
grant usage on schema rooms to authenticated;
grant execute on function rooms.sits(text) to authenticated;

create policy "People hear about their room" on realtime.messages for select to authenticated
using (realtime.messages.extension = 'broadcast' and (select rooms.sits((select realtime.topic()))));

-- What is deleted, and when: see the privacy part of the design.
create function rooms.sweep() returns void
language plpgsql set search_path = '' as $$
begin
  delete from rooms.rooms
  where acted_at < now() - interval '24 hours' or (phase = 'finished' and acted_at < now() - interval '1 hour');
  delete from rooms.tries where tried_at < now() - interval '1 hour';
  delete from auth.users u
  where u.is_anonymous and u.created_at < now() - interval '30 days'
    and not exists (
      select 1 from rooms.rooms r
      where r.room -> 'seats' @> jsonb_build_array(jsonb_build_object('user', u.id::text))
    )
    -- Somebody using it now would lose the next place they took.
    and not exists (
      select 1 from auth.sessions s
      where s.user_id = u.id and greatest(s.created_at, s.refreshed_at at time zone 'utc') > now() - interval '1 day'
    );
end;
$$;
revoke execute on function rooms.sweep() from public;

create extension if not exists pg_cron;
select cron.schedule('sweep-rooms', '*/15 * * * *', 'select rooms.sweep()');
-- Its own log grows without end.
select cron.schedule('sweep-cron-log', '30 4 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
