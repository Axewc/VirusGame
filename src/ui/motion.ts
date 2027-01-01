import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Vibration } from 'react-native';

export const useNativeDriver = Platform.OS !== 'web';

/** How many times faster things move right now. Each one keeps the speed it started with. */
export const Speed = createContext(1);

// The web knows at once. Elsewhere it has to be asked for.
const atFirst = Platform.OS === 'web' && typeof matchMedia === 'function' ? () => matchMedia('(prefers-reduced-motion: reduce)').matches : false;

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(atFirst);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => subscription.remove();
  }, []);
  return reduced;
}

/** Only iOS and Android can tell. */
export function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    void AccessibilityInfo.isScreenReaderEnabled().then(setOn);
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => subscription.remove();
  }, []);
  return on;
}

/** Goes from 0 to 1 once, from the moment it is first drawn. */
export function useOnce(duration: number, delay: number, easing: (value: number) => number): Animated.Value {
  const progress = useRef(new Animated.Value(0)).current;
  const speed = useContext(Speed);
  useEffect(() => {
    const animation = Animated.timing(progress, { toValue: 1, duration: duration / speed, delay: delay / speed, easing, useNativeDriver });
    animation.start();
    return () => animation.stop();
    // Only once: whoever uses it gives it a new key for each thing that happens.
  }, [progress]);
  return progress;
}

/** A scale that jumps whenever `value` changes, including the first time. */
export function usePulse(value: string, reduced: boolean): Animated.Value {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) return;
    scale.setValue(0.7);
    const animation = Animated.spring(scale, { toValue: 1, friction: 6, tension: 140, useNativeDriver });
    animation.start();
    return () => {
      animation.stop();
      scale.setValue(1);
    };
  }, [value, reduced, scale]);
  return scale;
}

/** Slides between 0 and 1 as `on` changes. */
export function useToggle(on: boolean, reduced: boolean, duration = 160): Animated.Value {
  const progress = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: on ? 1 : 0,
      duration: reduced ? 0 : duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    });
    animation.start();
    return () => animation.stop();
  }, [on, reduced, duration, progress]);
  return progress;
}

/** A shake from side to side each time `times` grows. In px. */
export function useShake(times: number, reduced: boolean): Animated.Value {
  const shift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (times === 0 || reduced) return;
    const to = (toValue: number) => Animated.timing(shift, { toValue, duration: 50, useNativeDriver });
    const animation = Animated.sequence([to(-5), to(5), to(-3), to(3), to(0)]);
    animation.start();
    return () => {
      animation.stop();
      shift.setValue(0);
    };
  }, [times, reduced, shift]);
  return shift;
}

/** iPhones have no short vibration outside native haptics, so they stay still. */
export function buzz(ms: number) {
  if (Platform.OS !== 'ios') Vibration.vibrate(ms);
}

/** A light tap. */
export const tick = () => buzz(12);
