import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { usePalette } from './theme.ts';

const TEETH = 8;

/** Around a circle, eight teeth that narrow towards the tip, and a hole in the middle. */
const OUTLINE = (() => {
  const at = (radius: number, turn: number) => {
    const angle = turn * 2 * Math.PI;
    return `${(12 + radius * Math.sin(angle)).toFixed(2)} ${(12 - radius * Math.cos(angle)).toFixed(2)}`;
  };
  const points = Array.from({ length: TEETH }, (_, i) => {
    const middle = i / TEETH;
    return [at(7.4, middle - 0.036), at(10.6, middle - 0.024), at(10.6, middle + 0.024), at(7.4, middle + 0.036)];
  }).flat();
  return `M${points.join('L')}ZM12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8Z`;
})();

/** Opens the settings. */
export function Gear({ onPress }: { onPress: () => void }) {
  const { text } = usePalette();
  return (
    <Pressable role="button" aria-label="Ajustes" onPress={onPress} style={styles.button}>
      <Svg width={26} height={26} viewBox="0 0 24 24" aria-hidden>
        <Path d={OUTLINE} fill={text} stroke={text} strokeWidth={1} strokeLinejoin="round" fillRule="evenodd" />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({ button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' } });
