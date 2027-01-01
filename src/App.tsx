import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SKINS, type SkinId } from './game/skins.ts';
import { loadSession, loadSkin, saveSkin } from './game/storage.ts';
import { dress, newSession, type Session } from './game/turn.ts';
import { GameScreen } from './ui/GameScreen.tsx';
import { HomeScreen } from './ui/HomeScreen.tsx';
import { SkinContext, useSkin } from './ui/skin.ts';
import { ALWAYS_DARK, DOUBLE_RING, FontsContext, READY, usePalette } from './ui/theme.ts';

type Screen = { name: 'home'; saved: Session | null } | { name: 'game'; id: number; session: Session };

export function App() {
  const [skin, setSkin] = useState<SkinId | null>(null);
  useEffect(() => void loadSkin().then(setSkin), []);

  const [archivo] = useFonts({
    'ArchivoSemiExpanded-ExtraBold': require('../assets/fonts/ArchivoSemiExpanded-ExtraBold.ttf'),
    'Archivo-SemiBold': require('../assets/fonts/Archivo-SemiBold.ttf'),
    'Archivo-Regular': require('../assets/fonts/Archivo-Regular.ttf'),
  });
  // Apart, so that one that fails does not take the other away.
  const [narrow] = useFonts({ 'ArchivoNarrow-Bold': require('../assets/fonts/ArchivoNarrow-Bold.ttf') });
  const [jost] = useFonts({
    'Jost-Bold': require('../assets/fonts/Jost-Bold.ttf'),
    'Jost-Medium': require('../assets/fonts/Jost-Medium.ttf'),
  });
  const fonts = useMemo(() => ({ archivo, narrow, jost }), [archivo, narrow, jost]);
  // Nobody waits more than a second for the letters: the game starts with the system's.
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
      {skin && (waited || READY[skin](fonts)) && (
        <FontsContext value={fonts}>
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
    // See the focus rings in public/index.html.
    document.documentElement.toggleAttribute('data-double-ring', DOUBLE_RING[skin.id]);
    document.documentElement.style.background = document.body.style.background = palette.background;
    for (const meta of document.querySelectorAll('meta[name=theme-color]')) {
      meta.setAttribute('content', palette.background);
    }
  }, [skin, palette]);

  const start = (session: Session) => setScreen({ name: 'game', id: Date.now(), session });

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]}>
      <StatusBar style={ALWAYS_DARK[skin.id] ? 'light' : 'auto'} />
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
