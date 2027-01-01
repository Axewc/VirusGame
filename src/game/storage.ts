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
