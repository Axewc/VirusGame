import type { Session } from '../game/turn.ts';
import { useGame } from '../game/useGame.ts';
import { GameScreen } from './GameScreen.tsx';
import { useSkin } from './skin.ts';

type Props = { initial: Session; onExit: () => void; onRestart: (bots: number) => void };

/** Against the machine, in this device. */
export function LocalGame({ initial, onExit, onRestart }: Props) {
  const skin = useSkin();
  return (
    <GameScreen
      useTurns={(options) => useGame(initial, skin, options)}
      onExit={onExit}
      onAgain={() => onRestart(initial.game.players.length - 1)}
    />
  );
}
