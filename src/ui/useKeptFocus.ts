import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/** A button that goes away would take the focus with it, and leave the keyboard at the top of the page: it goes to `rest` instead. */
export function useKeptFocus(rest: () => void, on = true) {
  const active = on && Platform.OS === 'web';
  const last = useRef<Element | null>(null);
  useEffect(() => {
    if (!active) return;
    const remember = (event: FocusEvent) => void (last.current = event.target as Element);
    document.addEventListener('focusin', remember);
    return () => document.removeEventListener('focusin', remember);
  }, [active]);
  useEffect(() => {
    if (!active) return;
    // After whatever else gives the focus back, like a sheet that closes.
    const frame = requestAnimationFrame(() => {
      const was = last.current;
      if (document.activeElement === document.body && was && (!was.isConnected || was.matches(':disabled'))) rest();
    });
    return () => cancelAnimationFrame(frame);
  });
}
