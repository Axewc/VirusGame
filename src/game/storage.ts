import AsyncStorage from '@react-native-async-storage/async-storage';
import { pauseFrom } from './pace.ts';
import { SKINS, type SkinId } from './skins.ts';
import type { Session } from './turn.ts';

// Change the number when `Session` changes in a way old saves cannot follow: they are ignored then.
const KEY = 'cyber-systems/session/1';
const SKIN_KEY = 'cyber-systems/skin';
const SOUND_KEY = 'cyber-systems/sound';
const PAUSE_KEY = 'cyber-systems/pause';

export async function loadSession(): Promise<Session | null> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as Session) : null;
  } catch {
    // Private browsing can block storage: the game works the same, without saving.
    return null;
  }
}

export async function saveSession(session: Session | null): Promise<void> {
  try {
    if (session) await AsyncStorage.setItem(KEY, JSON.stringify(session));
    else await AsyncStorage.removeItem(KEY);
  } catch {
    // See loadSession.
  }
}

export async function loadSkin(): Promise<SkinId> {
  try {
    const saved = await AsyncStorage.getItem(SKIN_KEY);
    return saved && saved in SKINS ? (saved as SkinId) : 'systems';
  } catch {
    return 'systems';
  }
}

export async function saveSkin(skin: SkinId): Promise<void> {
  try {
    await AsyncStorage.setItem(SKIN_KEY, skin);
  } catch {
    // See loadSession.
  }
}

/** Off until somebody asks for it. */
export async function loadSound(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(SOUND_KEY)) === 'on';
  } catch {
    return false;
  }
}

export async function saveSound(on: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  } catch {
    // See loadSession.
  }
}

/** In seconds. */
export async function loadPause(): Promise<number> {
  try {
    return pauseFrom(await AsyncStorage.getItem(PAUSE_KEY));
  } catch {
    return pauseFrom(null);
  }
}

export async function savePause(seconds: number): Promise<void> {
  try {
    await AsyncStorage.setItem(PAUSE_KEY, String(seconds));
  } catch {
    // See loadSession.
  }
}

// Playing online. Each one empty until there is something to remember.
const NAME_KEY = 'cyber-systems/name';
const ROOM_KEY = 'cyber-systems/room';
const SLOW_KEY = 'cyber-systems/slow';
const LEAVING_KEY = 'cyber-systems/leaving';

async function load(key: string): Promise<string> {
  try {
    return (await AsyncStorage.getItem(key)) ?? '';
  } catch {
    return '';
  }
}

async function save(key: string, value: string): Promise<void> {
  try {
    if (value) await AsyncStorage.setItem(key, value);
    else await AsyncStorage.removeItem(key);
  } catch {
    // See loadSession.
  }
}

/** What the others call the person. */
export const loadName = () => load(NAME_KEY);
export const saveName = (name: string) => save(NAME_KEY, name);
/** The code of the room they are in, to go back to it. */
export const loadRoom = () => load(ROOM_KEY);
export const saveRoom = (code: string) => save(ROOM_KEY, code);
/** The codes of the rooms that do not know yet that the person has left. */
export const loadLeaving = async () => (await load(LEAVING_KEY)).split(' ').filter(Boolean);
export const saveLeaving = (codes: readonly string[]) => save(LEAVING_KEY, codes.join(' '));
/** Twice the time in each turn, in every room. */
export const loadSlow = async () => (await load(SLOW_KEY)) === 'on';
export const saveSlow = (slow: boolean) => save(SLOW_KEY, slow ? 'on' : '');

/** Whether they have already closed the tutorial. Without storage it comes back with each visit. */
const TOUR_KEY = 'cyber-systems/tour';
export const loadToured = async () => (await load(TOUR_KEY)) === 'seen';
export const saveToured = () => save(TOUR_KEY, 'seen');
