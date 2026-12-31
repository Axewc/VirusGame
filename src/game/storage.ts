import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from './useGame.ts';

// Change the number when `Session` changes, so that old saves are ignored.
const KEY = 'cyber-systems/session/1';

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
