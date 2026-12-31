import AsyncStorage from '@react-native-async-storage/async-storage';
import { SKINS, type SkinId } from './skins.ts';
import type { Session } from './useGame.ts';

// Change the number when `Session` changes, so that old saves are ignored.
const KEY = 'cyber-systems/session/1';
const SKIN_KEY = 'cyber-systems/skin';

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
