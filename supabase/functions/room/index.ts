import { createClient } from '@supabase/supabase-js';
import { corsHeaders } from '@supabase/supabase-js/cors';
import { SECURE } from '../../../src/room/dice.ts';
import { handle } from '../../../src/room/handle.ts';
import { markOf, originOf, pacer } from '../../../src/room/pace.ts';
import { storeOn } from '../../../src/room/store.ts';

// The only door to the rooms. What it does is in src/room, which can be tested without it.

declare const Deno: {
  readonly env: { readonly get: (name: string) => string | undefined };
  readonly serve: (handler: (request: Request) => Promise<Response>) => void;
};

/** More than any play needs. */
const MAX_BODY = 4096;
/** Up to here it is read and thrown away, to be able to answer. From here on, not even that. */
const MAX_READ = 65_536;
/** Whoever sends slower than this is not playing. In ms. */
const PATIENCE = 8_000;
/** For each copy of the server, in a minute. A little more than what the database allows, which is who really counts. */
const byOrigin = pacer(1_000, 60_000);
const byPerson = pacer(150, 60_000);

const secret = (JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>).default;
const key = secret ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin = createClient(Deno.env.get('SUPABASE_URL')!, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const call = async (name: string, args: Record<string, unknown>) => {
  const { data, error } = await admin.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.code}`);
  return data;
};

/**
 * Null if it is too long, and undefined if it is too slow: the header that says the length can be missing, or lie. What is a little too much is
 * read to the end, because with half a body left unread the answer may not go out. What is far too much is cut.
 */
async function textOf(request: Request): Promise<string | null | undefined> {
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => (timer = setTimeout(done, PATIENCE, null)));
  try {
    while (reader) {
      const read = await Promise.race([reader.read(), late]);
      if (read?.done) break;
      size += read?.value.byteLength ?? 0;
      if (!read || size > MAX_READ) {
        void reader.cancel().catch(() => {});
        return read ? null : undefined;
      }
      if (size <= MAX_BODY) text += decoder.decode(read.value, { stream: true });
    }
  } finally {
    clearTimeout(timer);
  }
  return size > MAX_BODY ? null : text;
}

const headers = { ...corsHeaders, 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const answer = (status: number, body: unknown) => Response.json(body, { status, headers });
const tooMany = () => answer(200, { ok: false, why: 'tooMany', room: null });

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return answer(405, { ok: false, why: 'badRequest', room: null });
  try {
    const token = request.headers.get('authorization')?.replace(/^Bearer /i, '');
    const { data, error } = token ? await admin.auth.getClaims(token) : { data: null, error: null };
    // Not being able to check is not the same as being nobody: whoever is told so would give up their place.
    const isTheirs = error?.name === 'AuthInvalidJwtError' || error?.status === 401 || error?.status === 403;
    if (error && !isTheirs) throw error;
    const claims = data?.claims;
    if (!claims?.sub || claims.role !== 'authenticated') return answer(401, { ok: false, why: 'signIn', room: null });
    // Cloudflare writes it over whatever comes from outside. The usual header can be made up.
    const origin = originOf(request.headers.get('cf-connecting-ip'));
    // The person first: what is refused to one does not use up what the rest of their network has.
    if (!byPerson(claims.sub, Date.now()) || (origin && !byOrigin(origin, Date.now()))) return tooMany();

    const text = await textOf(request);
    // A bad connection: whoever asks tries again.
    if (text === undefined) return answer(503, { ok: false, why: 'busy', room: null });
    if (text === null) return answer(413, { ok: false, why: 'badRequest', room: null });
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
    const store = storeOn(call, origin && (await markOf(origin, key)));
    return answer(200, await handle(store, claims.sub, body, Date.now, SECURE));
  } catch (error) {
    // Never the room, or who asked: only what failed.
    console.error(error instanceof Error ? error.message : 'unknown');
    return answer(500, { ok: false, why: 'busy', room: null });
  }
});
