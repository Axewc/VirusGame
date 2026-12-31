import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { loadSession } from './game/storage.ts';
import { newSession, type Session } from './game/useGame.ts';
import { GameScreen } from './ui/GameScreen.tsx';
import { HomeScreen } from './ui/HomeScreen.tsx';
import { usePalette } from './ui/theme.ts';

type Screen = { name: 'loading' } | { name: 'home'; saved: Session | null } | { name: 'game'; id: number; session: Session };

export function App() {
  const palette = usePalette();
  const [screen, setScreen] = useState<Screen>({ name: 'loading' });

  const goHome = () => void loadSession().then((saved) => setScreen({ name: 'home', saved }));
  useEffect(goHome, []);

  const start = (session: Session) => setScreen({ name: 'game', id: Date.now(), session });

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]}>
        {screen.name === 'home' && (
          <HomeScreen
            canResume={screen.saved !== null}
            onResume={() => screen.saved && start(screen.saved)}
            onStart={(bots) => start(newSession(bots))}
          />
        )}
        {screen.name === 'game' && (
          <GameScreen key={screen.id} initial={screen.session} onExit={goHome} onRestart={(bots) => start(newSession(bots))} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
