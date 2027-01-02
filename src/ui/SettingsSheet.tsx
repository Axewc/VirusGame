import { PAUSE } from '../game/pace.ts';
import { hasSound, setSound, useSound } from '../sound/player';
import { usePieces } from './pieces.ts';
import { setPause, usePause } from './settings.ts';
import { Sheet } from './Sheet.tsx';
import { Slider } from './Slider.tsx';
import { Switch } from './Switch.tsx';

const seconds = (value: number) => (value === 0 ? 'Sin pausa' : value === 1 ? '1 segundo' : `${value} segundos`);

type Props = {
  visible: boolean;
  onClose: () => void;
  /** With other people there is no pause to choose, but there may be a limit to double. */
  online?: { slow: { on: boolean; onChange: (on: boolean) => void } | null } | undefined;
};

/** What each person leaves to their taste. It never changes the rules. */
export function SettingsSheet({ visible, onClose, online }: Props) {
  const pause = usePause();
  const sound = useSound();
  const { sound: heard } = usePieces();
  return (
    <Sheet visible={visible} onClose={onClose} title="Ajustes" done="Listo">
      {!online && (
        <Slider
          label="Pausa entre turnos"
          hint="Lo que espera cada rival antes de jugar."
          value={pause}
          min={PAUSE.min}
          max={PAUSE.max}
          step={PAUSE.step}
          words={seconds}
          onChange={setPause}
        />
      )}
      {online?.slow && <Switch label="Más tiempo" hint="El doble en cada uno de tus turnos." {...online.slow} />}
      {hasSound && (
        <Switch label="Sonidos" hint="Cortos, y nunca hacen falta para jugar." on={sound} onChange={(on) => setSound(on, heard.turn)} />
      )}
    </Sheet>
  );
}
