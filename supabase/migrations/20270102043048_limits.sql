-- Limits for everything that is asked, also by network, and doors nobody uses closed.

-- How many times somebody, or a network, has asked in each stretch of time. Losing it in a crash costs nothing.
create unlogged table rooms.pace (
  who text not null,
  since timestamptz not null,
  hits int not null,
  primary key (who, since)
);
create index on rooms.pace (since);
alter table rooms.pace enable row level security;
revoke all on rooms.pace from public, anon, authenticated;
grant select, insert, update, delete on rooms.pace to service_role;

-- One more for `p_who`. False when there are too many. It stops counting there, so a flood does not write for ever.
create function rooms.hit(p_who text, p_span interval, p_limit int) returns boolean
language plpgsql set search_path = '' as $$
declare
  v_since timestamptz := date_bin(p_span, now(), timestamptz '2027-01-01');
begin
  insert into rooms.pace as p (who, since, hits) values (p_who, v_since, 1)
  on conflict (who, since) do update set hits = p.hits + 1 where p.hits < p_limit;
  return found;
end;
$$;
revoke execute on function rooms.hit(text, interval, int) from public, anon, authenticated;
grant execute on function rooms.hit(text, interval, int) to service_role;

-- `p_origin` is the mark of a network, never its address. Many people can share one: a school, or a phone company.
create function public.room_allow(p_user uuid, p_what text, p_origin text) returns boolean
language plpgsql set search_path = '' as $$
begin
  if p_what = 'often' then
    return rooms.hit('user:' || p_user::text, interval '1 minute', 120)
      and (p_origin is null or rooms.hit('often:' || p_origin, interval '1 minute', 900));
  end if;
  return public.room_allow(p_user, p_what)
    and (p_origin is null
      or rooms.hit(p_what || ':' || p_origin, interval '10 minutes', case p_what when 'create' then 60 when 'join' then 200 else 1200 end));
end;
$$;
revoke execute on function public.room_allow(uuid, text, text) from public, anon, authenticated;
grant execute on function public.room_allow(uuid, text, text) to service_role;

select cron.schedule('sweep-pace', '*/15 * * * *', $$delete from rooms.pace where since < now() - interval '30 minutes'$$);

-- The game only has people without an account, and everybody can talk to Auth directly. Nobody can make an account with an
-- e-mail or a phone, have messages sent to others, or keep things of their own here until the database is full.
create function rooms.only_anonymous() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_anonymous is not true or coalesce(new.email, '') <> '' or coalesce(new.phone, '') <> ''
    or coalesce(new.email_change, '') <> '' or coalesce(new.phone_change, '') <> '' then
    raise exception 'Only anonymous users' using errcode = 'insufficient_privilege';
  end if;
  if octet_length(coalesce(new.raw_user_meta_data, '{}')::text) > 1000 then
    raise exception 'Too much data' using errcode = 'insufficient_privilege';
  end if;
  -- Auth sends the message of a new address before it saves the row, but first looks at when it sent the last one.
  new.email_change_sent_at := timestamptz '2100-01-01';
  return new;
end;
$$;
revoke execute on function rooms.only_anonymous() from public, anon, authenticated;
create trigger only_anonymous before insert or update on auth.users for each row execute function rooms.only_anonymous();
-- Those from before.
update auth.users set email_change_sent_at = null where is_anonymous;

create function rooms.refuse() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Not used here' using errcode = 'insufficient_privilege';
end;
$$;
revoke execute on function rooms.refuse() from public, anon, authenticated;
-- A second factor has a name as long as one likes, and nobody here has a first one.
create trigger refuse before insert on auth.mfa_factors for each row execute function rooms.refuse();

-- What is created from now on is closed until somebody opens it.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
