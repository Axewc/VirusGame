import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SKINS, type SkinId } from './game/skins.ts';
import { loadSession, loadSkin, saveSkin } from './game/storage.ts';
import { dress, newSession, type Session } from './game/turn.ts';
import { GameScreen } from './ui/GameScreen.tsx';
import { HomeScreen } from './ui/HomeScreen.tsx';
import { SkinContext, useSkin } from './ui/skin.ts';
import { FontsContext, usePalette } from './ui/theme.ts';

type Screen = { name: 'home'; saved: Session | null } | { name: 'game'; id: number; session: Session };

export function App() {
  const [skin, setSkin] = useState<SkinId | null>(null);
  useEffect(() => void loadSkin().then(setSkin), []);

  const [loaded] = useFonts({
    'ArchivoSemiExpanded-ExtraBold': require('../assets/fonts/ArchivoSemiExpanded-ExtraBold.ttf'),
    'Archivo-SemiBold': require('../assets/fonts/Archivo-SemiBold.ttf'),
    'Archivo-Regular': require('../assets/fonts/Archivo-Regular.ttf'),
  });
  // Nobody waits more than a second for the letters: the game starts with the system's.
  // Organs never uses them.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  const change = (next: SkinId) => {
    setSkin(next);
    void saveSkin(next);
  };
  return (
    <SafeAreaProvider>
      {skin && (loaded || waited || skin !== 'systems') && (
        <FontsContext value={loaded}>
          <SkinContext value={SKINS[skin]}>
            <Screens onSkin={change} />
          </SkinContext>
        </FontsContext>
      )}
    </SafeAreaProvider>
  );
}

function Screens({ onSkin }: { onSkin: (skin: SkinId) => void }) {
  const palette = usePalette();
  const skin = useSkin();
  const [screen, setScreen] = useState<Screen | null>(null);

  const goHome = () => void loadSession().then((saved) => setScreen({ name: 'home', saved }));
  useEffect(goHome, []);

  // The page around the app: the tab's title, and the color behind notches and browser bars.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.title = skin.title;
    document.documentElement.style.background = document.body.style.background = palette.background;
    for (const meta of document.querySelectorAll('meta[name=theme-color]')) {
      meta.setAttribute('content', palette.background);
    }
  }, [skin, palette]);

  const start = (session: Session) => setScreen({ name: 'game', id: Date.now(), session });

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]}>
      <StatusBar style="auto" />
      {screen?.name === 'home' && (
        <HomeScreen
          canResume={screen.saved !== null}
          onResume={() => screen.saved && start(dress(screen.saved, skin))}
          onStart={(bots) => start(newSession(bots, skin))}
          onSkin={onSkin}
        />
      )}
      {screen?.name === 'game' && (
        <GameScreen
          key={screen.id}
          initial={screen.session}
          onExit={goHome}
          onRestart={(bots) => start(newSession(bots, skin))}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
