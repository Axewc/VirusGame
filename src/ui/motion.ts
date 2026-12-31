import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Vibration } from 'react-native';

const useNativeDriver = Platform.OS !== 'web';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => subscription.remove();
  }, []);
  return reduced;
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
export function useToggle(on: boolean, reduced: boolean): Animated.Value {
  const progress = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: on ? 1 : 0,
      duration: reduced ? 0 : 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    });
    animation.start();
    return () => animation.stop();
  }, [on, reduced, progress]);
  return progress;
}

/** A light tap. iPhones have no short vibration outside native haptics, so they stay still. */
export function tick() {
  if (Platform.OS !== 'ios') Vibration.vibrate(12);
}
