import { useContext, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { curve, type Frames } from './curves.ts';
import { Speed, useNativeDriver } from './motion.ts';

/** The ms since something began. Everything that moves because of it hangs from this one, so that it can all stop at once. */
export type Clock = Animated.Value;

/** A clock that starts again, from zero, each time one of `keys` changes. Without `rate`, it goes as fast as the table. */
export function useClock(keys: readonly unknown[], duration: number, rate?: number): Clock {
  const hurry = useContext(Speed);
  const speed = rate ?? hurry;
  // A new one each time: the first frame is already drawn at zero.
  const clock = useMemo(() => new Animated.Value(0), [...keys]);
  useEffect(() => {
    if (duration <= 0) return;
    const run = Animated.timing(clock, { toValue: duration, duration: duration / speed, easing: Easing.linear, useNativeDriver });
    run.start();
    return () => run.stop();
    // What is already moving ends at the speed it started. Motion may be allowed again meanwhile.
  }, [clock, duration > 0]);
  return clock;
}

/** A value that goes through `frames` as the clock runs. */
export const along = (clock: Clock, frames: Frames) => clock.interpolate({ ...curve(frames), extrapolate: 'clamp' });

/** The same, in degrees. */
export const turning = (clock: Clock, frames: Frames) => {
  const { inputRange, outputRange } = curve(frames);
  return clock.interpolate({ inputRange, outputRange: outputRange.map((value) => `${value}deg`), extrapolate: 'clamp' });
};

/** Rocks between -1 and 1 while `on`, and comes back to rest. `times` is how many, or -1 for as long as it lasts. */
export function useSway(on: boolean, period: number, times = -1): Animated.Value {
  const sway = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return;
    const to = (toValue: number, part: number) =>
      Animated.timing(sway, { toValue, duration: period * part, easing: Easing.inOut(Easing.sin), useNativeDriver });
    const rocking = Animated.loop(Animated.sequence([to(1, 0.25), to(-1, 0.5), to(0, 0.25)]), { iterations: times });
    rocking.start();
    return () => {
      rocking.stop();
      Animated.timing(sway, { toValue: 0, duration: 90, useNativeDriver }).start();
    };
  }, [on, period, times, sway]);
  return sway;
}

/** A sway, in degrees around `rest`. */
export const rocking = (sway: Animated.Value, degrees: number, rest = 0) =>
  sway.interpolate({ inputRange: [-1, 1], outputRange: [`${rest - degrees}deg`, `${rest + degrees}deg`] });
