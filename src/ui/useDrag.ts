import { useMemo, useRef, useState } from 'react';
import { Animated, Platform, type GestureResponderEvent } from 'react-native';
import type { Target } from '../game/targeting.ts';
import { dropAt, type Point, type Rect } from './hit.ts';
import { useNativeDriver } from './motion.ts';
import { cardAt, cardsIn, rectOf, targetsIn, type Places } from './places.ts';

/** What a finger moves before it is a drag and not a tap, in px. */
const SLOP = 8;

export type Hit = { readonly target: Target; readonly allowed: boolean } | null;

type Options = {
  /** What the card being dragged can be dropped on right now. */
  options: () => ReadonlySet<Target>;
  onLift: (card: number) => void;
  /** Each time what is under the card changes. */
  onAim: (hit: Hit) => void;
  /** Whether that played it. Otherwise it goes back to the hand. `at` is where the card was. */
  onDrop: (hit: Hit, at: Point) => boolean;
  /** The gesture was taken away: everything goes back to how it was before. */
  onCancel: () => void;
  reducedMotion: boolean;
};

/** Where the card in the air is. */
export type Ghost = { readonly card: number; readonly at: Animated.ValueXY; readonly tilt: Animated.Value };

const pointOf = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent): Point => ({ x: pageX, y: pageY });
// A mouse does not scroll by dragging.
const byMouse = ({ nativeEvent }: GestureResponderEvent) =>
  Platform.OS === 'web' && String((nativeEvent as { type?: string }).type).startsWith('mouse');

/** Dragging a card of the hand. Tapping does the same: nothing needs it. */
export function useDrag(places: Places, callbacks: Options) {
  const latest = useRef(callbacks);
  latest.current = callbacks;
  const [ghost, setGhost] = useState<Ghost | null>(null);

  const drag = useMemo(() => {
    const at = new Animated.ValueXY();
    const tilt = new Animated.Value(0);
    let pressed: { card: number; point: Point; finger: unknown } | null = null;
    let held: { card: number; from: Point; finger: unknown; home: Point; grip: Point; hit: Hit; last: number } | null = null;
    let endedAt = 0;

    const aim = (point: Point) => {
      const hit = dropAt(point, held!.from, cardsIn(places).values(), targetsIn(places), latest.current.options());
      if (hit?.target !== held!.hit?.target || hit?.allowed !== held!.hit?.allowed) latest.current.onAim(hit);
      held!.hit = hit;
    };
    const finish = () => {
      held = null;
      pressed = null;
      endedAt = Date.now();
    };
    const goHome = (home: Point) => {
      if (latest.current.reducedMotion) return setGhost(null);
      Animated.parallel([
        Animated.spring(at, { toValue: home, friction: 9, tension: 120, useNativeDriver }),
        Animated.timing(tilt, { toValue: 0, duration: 120, useNativeDriver }),
      ]).start(({ finished }) => finished && setGhost(null));
    };

    return {
      /** Notes which card was touched, if it was one. */
      press(event: GestureResponderEvent) {
        const point = pointOf(event);
        const card = cardAt(point, places);
        // A second finger does not take the place of the first.
        if (event.nativeEvent.touches.length > 1) return;
        pressed = card === null ? null : { card, point, finger: event.nativeEvent.identifier };
      },
      /** The finger has gone far enough with a card. */
      wants(event: GestureResponderEvent) {
        if (!pressed || event.nativeEvent.touches.length > 1) return false;
        const { x, y } = pointOf(event);
        const [across, along] = [Math.abs(x - pressed.point.x), Math.abs(y - pressed.point.y)];
        if (Math.hypot(across, along) <= SLOP) return false;
        // Up and down it is the page that moves, and it stays so until the finger lifts.
        if (places.get(`card:${pressed.card}`)?.sideways && along > across && !byMouse(event)) pressed = null;
        return pressed !== null;
      },
      active: () => held !== null,
      /** A mouse clicks where it lets go, even after a drag. */
      justEnded: () => Date.now() - endedAt < 80,
      start(event: GestureResponderEvent) {
        if (!pressed) return;
        const { card, point, finger } = pressed;
        const view = places.get(`card:${card}`)?.view;
        const rect: Rect = view ? rectOf(view) : { ...point, width: 0, height: 0 };
        const home = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        // The finger would cover the card: it goes a little above.
        const now = pointOf(event);
        held = { card, from: point, finger, home, grip: { x: 0, y: -34 }, hit: null, last: now.x };
        at.stopAnimation();
        at.setValue({ x: now.x, y: now.y - 34 });
        tilt.setValue(0);
        setGhost({ card, at, tilt });
        latest.current.onLift(card);
      },
      move(event: GestureResponderEvent) {
        if (!held) return;
        const { finger } = held;
        const touch = event.nativeEvent.touches.find(({ identifier }) => identifier === finger);
        if (!touch) return;
        const point = { x: touch.pageX, y: touch.pageY };
        at.setValue({ x: point.x + held.grip.x, y: point.y + held.grip.y });
        if (!latest.current.reducedMotion) {
          const lean = Math.max(-14, Math.min(14, (point.x - held.last) * 1.4));
          Animated.spring(tilt, { toValue: lean, friction: 7, tension: 90, useNativeDriver }).start();
        }
        held.last = point.x;
        aim(point);
      },
      /** A finger has lifted. Only the one with the card counts. */
      drop(event: GestureResponderEvent) {
        if (!held) return;
        const { finger, home } = held;
        const touch = event.nativeEvent.changedTouches.find(({ identifier }) => identifier === finger);
        if (!touch) return;
        aim({ x: touch.pageX, y: touch.pageY });
        const { hit, grip } = held;
        finish();
        latest.current.onAim(null);
        if (latest.current.onDrop(hit, { x: touch.pageX + grip.x, y: touch.pageY + grip.y })) setGhost(null);
        else goHome(home);
      },
      cancel() {
        if (!held) return;
        const { home } = held;
        finish();
        latest.current.onAim(null);
        latest.current.onCancel();
        goHome(home);
      },
    };
  }, [places]);
  return { drag, ghost };
}
