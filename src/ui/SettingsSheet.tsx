import { PAUSE } from '../game/pace.ts';
import { hasSound, setSound, useSound } from '../sound/player';
import { usePieces } from './pieces.ts';
import { setPause, usePause } from './settings.ts';
import { Sheet } from './Sheet.tsx';
import { Slider } from './Slider.tsx';
import { Switch } from './Switch.tsx';

const seconds = (value: number) => (value === 0 ? 'Sin pausa' : value === 1 ? '1 segundo' : `${value} segundos`);

/** What each person leaves to their taste. It never changes the rules. */
export function SettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const pause = usePause();
  const sound = useSound();
  const { sound: heard } = usePieces();
  return (
    <Sheet visible={visible} onClose={onClose} title="Ajustes" done="Listo">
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
      {hasSound && (
        <Switch label="Sonidos" hint="Cortos, y nunca hacen falta para jugar." on={sound} onChange={(on) => setSound(on, heard.turn)} />
      )}
    </Sheet>
  );
}
