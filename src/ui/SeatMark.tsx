import { StyleSheet, Text } from 'react-native';
import { useRole } from './cast.ts';
import { rem, useType } from './theme.ts';

/** Next to a name: a bot, or somebody who is not there. Nothing otherwise. */
export function SeatMark({ seat, color }: { seat: number; color: string }) {
  const { mark } = useRole(seat);
  const type = useType();
  if (!mark) return null;
  return (
    <Text numberOfLines={1} style={[styles.mark, type.medium, { color }]}>
      {mark}
    </Text>
  );
}

const styles = StyleSheet.create({ mark: { flexShrink: 0, fontSize: rem(12), lineHeight: rem(16) } });

/** People choose longer names than rivals have. The size at which the longest word fits in `room`, up to `usual`. All in px. */
export function nameSize(name: string, room: number, usual: number, letter = 0.6): number {
  const longest = Math.max(...name.split(' ').map((word) => [...word].length));
  return Math.max(11, Math.min(usual, Math.floor((room / (longest * letter)) * 2) / 2));
}
