import { createClient } from '@supabase/supabase-js';
import { corsHeaders } from '@supabase/supabase-js/cors';
import { SECURE } from '../../../src/room/dice.ts';
import { handle } from '../../../src/room/handle.ts';
import { storeOn } from '../../../src/room/store.ts';

// The only door to the rooms. What it does is in src/room, which can be tested without it.

declare const Deno: {
  readonly env: { readonly get: (name: string) => string | undefined };
  readonly serve: (handler: (request: Request) => Promise<Response>) => void;
};

/** More than any play needs. */
const MAX_BODY = 4096;

const secret = (JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>).default;
const admin = createClient(Deno.env.get('SUPABASE_URL')!, secret ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const store = storeOn(async (name, args) => {
  const { data, error } = await admin.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.code}`);
  return data;
});

/**
 * Null if it is too long: the header that says the length can be missing, or lie. What is too much is not kept, but it is
 * read to the end: with half a body left unread the answer never goes out, and the request hangs until the server gives up.
 */
async function textOf(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size <= MAX_BODY) text += decoder.decode(value, { stream: true });
  }
  return size > MAX_BODY ? null : text;
}

const answer = (status: number, body: unknown) => Response.json(body, { status, headers: corsHeaders });

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
  if (request.method !== 'POST') return answer(405, { ok: false, why: 'badRequest', room: null });
  try {
    const token = request.headers.get('authorization')?.replace(/^Bearer /i, '');
    const { data, error } = token ? await admin.auth.getClaims(token) : { data: null, error: null };
    // Not being able to check is not the same as being nobody: whoever is told so would give up their place.
    const isTheirs = error?.name === 'AuthInvalidJwtError' || error?.status === 401 || error?.status === 403;
    if (error && !isTheirs) throw error;
    const claims = data?.claims;
    if (!claims?.sub || claims.role !== 'authenticated') return answer(401, { ok: false, why: 'signIn', room: null });

    const text = await textOf(request);
    if (text === null) return answer(413, { ok: false, why: 'badRequest', room: null });
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
    return answer(200, await handle(store, claims.sub, body, Date.now, SECURE));
  } catch (error) {
    // Never the room, or who asked: only what failed.
    console.error(error instanceof Error ? error.message : 'unknown');
    return answer(500, { ok: false, why: 'busy', room: null });
  }
});
