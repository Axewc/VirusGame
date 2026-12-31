import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon } from 'react-native-svg';
import type { Color, Module, ModuleStatus } from '../../engine/types.ts';
import { keepColors, usePalette } from '../theme.ts';
import { FAINT, INK, PINK, TORN_SEAL, usePaper } from './colors.ts';
import { Bug, Part } from './Part.tsx';

/** The color of the malware on a module: it decides where a contagion can go. */
export function malwareColor(module: Module): Color {
  const card = module.attached.find((c) => c.kind === 'malware');
  return card && card.kind === 'malware' ? card.color : module.color;
}

type CellProps = {
  color: Color;
  status: ModuleStatus;
  malware?: Color;
  /** The shorter side of the cell, in px. The cell itself fills the space it is given. */
  size: number;
  dimmed?: boolean;
  /** A rival changed it since you last played. */
  changed?: boolean;
  /** A rival broke its seal: the ends are still there. */
  broken?: boolean;
  /** One of its seals is drawn apart, because it moves. */
  without?: Corner;
};

type Corner = 'start' | 'end';

/** One part in its place on the order. */
export function Cell({ color, status, malware = color, size, dimmed = false, changed = false, broken = false, without }: CellProps) {
  const paper = usePaper();
  const back = dimmed ? paper.off : paper.on;
  // Seals must still be readable: only the drawings fade.
  const faded = dimmed && styles.faded;
  return (
    <View {...keepColors} style={[styles.cell, { backgroundColor: status === 'infected' ? INK : back }]}>
      {status === 'infected' ? (
        <>
          <View style={[styles.cover, styles.edge, { borderColor: back }]} />
          <View style={[{ width: size, height: size }, faded]}>
            <View style={{ position: 'absolute', left: size * 0.07, top: size * 0.07 }}>
              <Part of={color} size={Math.round(size * 0.64)} line={paper.on} hollow={INK} />
            </View>
            <View style={[styles.bug, { right: size * 0.03, bottom: size * 0.03, borderRadius: size }]}>
              <Bug color={malware} size={Math.round(size * 0.58)} line={paper.on} />
            </View>
            {malware !== color && (
              <View style={[styles.origin, { backgroundColor: paper.on }]}>
                <Part of={malware} size={Math.round(size * 0.4) - 4} line={INK} hollow={paper.on} />
              </View>
            )}
          </View>
        </>
      ) : (
        <View style={faded}>
          <Part of={color} size={Math.round(size * (status === 'healthy' ? 0.76 : 0.66))} line={INK} hollow={back} />
        </View>
      )}
      {broken && <Remains size={size} />}
      {(status === 'protected' || status === 'immunized') && without !== 'start' && <Seal size={size} corner="start" />}
      {status === 'immunized' && without !== 'end' && <Seal size={size} corner="end" />}
      {changed && <Fold size={Math.max(12, size * 0.2)} />}
    </View>
  );
}

const TEETH = 4;

/** A warranty: a strip across a corner, with a saw edge at both ends. Or half of it, from where it breaks. */
export function Seal({ size, corner, half }: { size: number; corner: Corner; half?: 'upper' | 'lower' }) {
  const thick = Math.max(8, size * 0.2);
  const long = size * 0.92;
  const tooth = thick * 0.22;
  const at = (i: number) => (thick * i) / TEETH;
  const from = half === 'lower' ? long / 2 : 0;
  const to = half === 'upper' ? long / 2 : long;
  const points: string[] = [`${from},0`];
  for (let i = 0; i < TEETH; i++) points.push(`${from - tooth},${at(i + 0.5)}`, `${from},${at(i + 1)}`);
  for (let i = TEETH; i > 0; i--) points.push(`${to},${at(i)}`, `${to + tooth},${at(i - 0.5)}`);
  points.push(`${to},0`);
  const inset = size * 0.17;
  const [x, y] = corner === 'start' ? [inset, size - inset] : [size - inset, inset];
  return (
    <View style={corner === 'start' ? styles.start : styles.end}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <G transform={`translate(${x} ${y}) rotate(45) translate(${-long / 2} ${-thick / 2})`}>
          <Polygon points={points.join(' ')} fill={PINK} stroke={INK} strokeWidth={Math.max(1.5, thick * 0.14)} />
        </G>
      </Svg>
    </View>
  );
}

/** Both ends of a broken seal. Never pink: it is no warranty any more. */
function Remains({ size }: { size: number }) {
  const side = Math.round(size * 0.56);
  return (
    <View style={styles.start}>
      <Svg width={side} height={side} viewBox="0 0 26 26" aria-hidden>
        <Path
          d="M0 1v11l4 4 1-4 4 1 0-3zM26 26H15l-5-5 4-1-1-4 3 0z"
          fill={TORN_SEAL}
          stroke={INK}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

/** Paper with nothing on it, while something falls into place. */
export const Blank = () => <View {...keepColors} style={[styles.cell, { backgroundColor: usePaper().on }]} />;

/** The top corner folded over: there are no seals or bugs there. */
function Fold({ size }: { size: number }) {
  return (
    <View style={styles.fold}>
      <Svg width={size} height={size} viewBox="0 0 10 10" aria-hidden>
        <Path d="M0 0h10L0 10z" fill={usePalette().background} />
        <Path d="M10 0 0 10l8-2z" fill={usePaper().on} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

/** On the corner of what is already chosen. */
export function Tick() {
  const { on } = usePaper();
  return (
    <View {...keepColors} style={styles.tick}>
      <Svg width={24} height={24} viewBox="0 0 24 24" aria-hidden>
        <Circle cx={12} cy={12} r={10.5} fill={INK} stroke={on} strokeWidth={2.5} />
        <Path d="M6.500 12.500l4 4 7-8" fill="none" stroke={on} strokeWidth={3} />
      </Svg>
    </View>
  );
}

export function EmptyCell({ size, dimmed = false }: { size: number; dimmed?: boolean }) {
  const paper = usePaper();
  const side = Math.round(size * 0.42);
  return (
    <View {...keepColors} style={[styles.cell, { backgroundColor: dimmed ? paper.off : paper.on }]}>
      <View style={[styles.box, { width: side, height: side }, dimmed && styles.faded]} />
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cover: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  edge: { borderWidth: 2 },
  faded: { opacity: 0.5 },
  bug: { position: 'absolute', backgroundColor: INK },
  origin: { position: 'absolute', left: 3, bottom: 3, padding: 1, borderWidth: 1.5, borderColor: INK },
  start: { position: 'absolute', left: 0, bottom: 0 },
  end: { position: 'absolute', right: 0, top: 0 },
  fold: { position: 'absolute', left: 0, top: 0 },
  tick: { position: 'absolute', right: -7, top: -9, pointerEvents: 'none' },
  box: { borderWidth: 2, borderStyle: 'dashed', borderColor: FAINT },
});
