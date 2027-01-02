// What stops whoever asks without end. This part lives in the memory of one copy of the server: it is approximate, and costs
// nothing, so a flood does not get to the database. The exact count is there, in `room_allow`.

/** More people than this at once and the count starts again: better than running out of memory. */
const MOST = 10_000;

/** Says whether `key` can go on: `limit` times in each window of `span` ms. */
export function pacer(limit: number, span: number): (key: string, now: number) => boolean {
  let hits = new Map<string, number>();
  let window = -1;
  return (key, now) => {
    const current = Math.floor(now / span);
    if (current !== window || hits.size >= MOST) {
      hits = new Map();
      window = current;
    }
    const count = (hits.get(key) ?? 0) + 1;
    hits.set(key, count);
    return count <= limit;
  };
}

/**
 * Where a request comes from, for counting. One connection has a whole block of IPv6 addresses, so only the block counts.
 * Null if it does not look like an address.
 */
export function originOf(address: string | null): string | null {
  const text = address?.trim().toLowerCase() ?? '';
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(text)?.[1] ?? text;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(mapped)) return mapped;
  if (!/^[0-9a-f:]{2,39}$/.test(text) || !text.includes(':')) return null;
  const [left = '', right] = text.split('::');
  const before = left ? left.split(':') : [];
  const after = right ? right.split(':') : [];
  const zeros = right === undefined ? 0 : Math.max(0, 8 - before.length - after.length);
  return [...before, ...Array<string>(zeros).fill('0'), ...after].slice(0, 4).map((part) => part.replace(/^0+(?=.)/, '')).join(':');
}

/** The same origin always gives the same mark, and without `secret` nobody can go back from it to the address. */
export async function markOf(origin: string, secret: string): Promise<string> {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', bytes.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signed = new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes.encode(`rooms:${origin}`)));
  return Array.from(signed.subarray(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
