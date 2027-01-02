import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthError, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import type { Reply } from '../room/handle.ts';
import { PROTOCOL } from '../room/request.ts';
import type { Answer, Wire } from './link.ts';

// The only file that knows which service keeps the rooms.

const PROJECT = 'https://zvzzaiczlzdwlzxxhwph.supabase.co';
/** Made to be public: on its own it opens nothing. What can be done with it is decided in the server. */
const KEY = 'sb_publishable_0YusTLtWyoxhXkPjL0MIHA_3s54pdnA';
/** Longer than the slowest answer there has been. In ms. */
const PATIENCE = 12_000;

const no = (why: Extract<Answer, { ok: false }>['why']): Answer => ({ ok: false, why, room: null });

/** The library takes any refusal to renew an identity as the end of it, and deletes it. These only mean «not now»: too many requests,
 * the quota is used up, or the project is paused. */
const patient: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  return url.includes('/auth/v1/token') && [402, 429, 540].includes(response.status) ? new Response('{}', { status: 503 }) : response;
};

/** The library is in a file of its own. If the site answers and the file is not there, this page is from before the last version. */
const isOld = async () => Platform.OS === 'web' && (await fetch('/', { method: 'HEAD', cache: 'no-store' }).then(({ ok }) => ok, () => false));

let client: Promise<SupabaseClient> | null = null;
/** Downloaded the first time somebody plays online, and not before. */
function connect(): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(PROJECT, KEY, {
      auth: { storage: AsyncStorage, storageKey: 'cyber-systems/identity', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      global: { fetch: patient },
    }),
  );
  // Without a connection it can be tried again later.
  client.catch(() => (client = null));
  return client;
}

/** Whether the service could not be asked, which says nothing about who they are. A cut has status 0 or none. */
const unreachable = (error: AuthError | null) => error !== null && (!error.status || error.status === 429 || error.status >= 500);

/** The identity of this device. Only whoever asks to come in gets a new one. */
async function tokenFor(service: SupabaseClient, create: boolean): Promise<string | Answer> {
  // Renewing an old one is retried inside for half a minute: too long to say nothing. It goes on meanwhile, and the next question joins it.
  const answer = await Promise.race([service.auth.getSession(), new Promise<null>((done) => setTimeout(done, PATIENCE, null))]);
  if (!answer) return no('offline');
  const { data, error } = answer;
  if (data.session) return data.session.access_token;
  if (unreachable(error)) {
    // The library would repeat this failure for a minute without asking: longer than a turn. There is no public way to tell it not to.
    (service.auth as unknown as { lastRefreshFailure: unknown }).lastRefreshFailure = null;
    return no('offline');
  }
  if (!create) return no('signIn');
  const made = await service.auth.signInAnonymously();
  if (made.data.session) return made.data.session.access_token;
  return no(made.error?.status === 429 ? 'tooMany' : 'offline');
}

async function post(token: string, body: string): Promise<Answer> {
  const response = await fetch(`${PROJECT}/functions/v1/room`, {
    method: 'POST',
    headers: { apikey: KEY, authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body,
    signal: AbortSignal.timeout(PATIENCE),
  });
  if (response.status === 401) return no('signIn');
  // Something on the way, and not the room, has answered.
  const reply = (await response.json().catch(() => null)) as Reply | null;
  return typeof reply?.ok === 'boolean' ? reply : no('offline');
}

export const service: Wire = {
  ask: async (command, code, from) => {
    let supabase: SupabaseClient;
    try {
      supabase = await connect();
    } catch {
      return no((await isOld()) ? 'outdated' : 'offline');
    }
    try {
      const entering = command.type === 'create' || command.type === 'join';
      const body = JSON.stringify({ protocol: PROTOCOL, from, command, ...(code && { code }) });
      const token = await tokenFor(supabase, entering);
      if (typeof token !== 'string') return token;
      const answer = await post(token, body);
      if (answer.ok || answer.why !== 'signIn') return answer;
      // It may only be old. And an identity that was deleted is of no use: whoever comes in gets another.
      const { data, error } = await supabase.auth.refreshSession();
      if (data.session) return await post(data.session.access_token, body);
      if (unreachable(error)) return no('offline');
      await supabase.auth.signOut({ scope: 'local' });
      const fresh = await tokenFor(supabase, entering);
      return typeof fresh === 'string' ? await post(fresh, body) : fresh;
    } catch {
      return no('offline');
    }
  },

  listen: (room, onNews) => {
    let stopped = false;
    let leave = () => {};
    void connect()
      .then(async (supabase) => {
        await supabase.realtime.setAuth();
        if (stopped) return;
        const channel = supabase
          .channel(`room:${room}`, { config: { private: true } })
          .on('broadcast', { event: 'changed' }, ({ payload }) => {
            const revision = (payload as { revision?: unknown } | undefined)?.revision;
            onNews(typeof revision === 'number' ? revision : null);
          })
          // Something may have happened before it could be heard, also after a cut.
          .subscribe((status) => status === 'SUBSCRIBED' && onNews(null));
        leave = () => void supabase.removeChannel(channel);
      })
      // Asking now and then is enough to play.
      .catch(() => {});
    return () => {
      stopped = true;
      leave();
    };
  },
};
