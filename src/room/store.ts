import type { Step } from '../game/view.ts';
import type { Store } from './handle.ts';
import type { Room } from './room.ts';

/** Calls one of the functions of supabase/migrations. Throws if it fails. */
export type Call = (name: string, args: Record<string, unknown>) => Promise<unknown>;

/** `origin` is the mark of the network they ask from, or null if it is not known. */
export const storeOn = (call: Call, origin: string | null): Store => ({
  load: async (code) => (await call('room_load', { p_code: code })) as { room: Room; stamp: number } | null,
  create: async (room) => (await call('room_create', { p_room: room })) === true,
  save: async (room, stamp, seen, tell) =>
    (await call('room_save', { p_room: room, p_stamp: stamp, p_seen: seen, p_tell: tell })) === true,
  steps: async (room, seat, from, to) =>
    (await call('room_steps', { p_id: room, p_seat: seat, p_from: from, p_to: to })) as Step[],
  allow: async (user, what) => (await call('room_allow', { p_user: user, p_what: what, p_origin: origin })) === true,
});
