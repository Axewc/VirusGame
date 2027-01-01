import { createContext, useCallback, useContext, type RefObject } from 'react';
import { Platform, type GestureResponderEvent, type ViewInstance } from 'react-native';
import type { Spot } from '../game/record.ts';
import type { Target } from '../game/targeting.ts';
import { clipped, contains, type Point, type Rect } from './hit.ts';

/** Where things are on the table, whatever the theme draws: to fly cards to them, and to drop cards on them. */
export type Place = Spot | `card:${number}`;
type Taken = {
  readonly view: ViewInstance;
  /** What it scrolls inside of, if anything: out of there it cannot be seen. */
  readonly window: RefObject<ViewInstance | null> | null;
  /** A card that leaves up and down for the page, so that it can be scrolled. */
  readonly sideways: boolean;
};
export type Places = Map<Place, Taken>;

export const PlacesContext = createContext<Places>(new Map());
/** Set by `Scroller`. */
export const WindowContext = createContext<RefObject<ViewInstance | null> | null>(null);

/** A ref for the view that takes that place. */
export function usePlace(place: Place | null, sideways = false) {
  const places = useContext(PlacesContext);
  const window = useContext(WindowContext);
  return useCallback(
    (view: ViewInstance | null) => {
      if (!place) return;
      if (view) places.set(place, { view, window, sideways });
      else places.delete(place);
    },
    [places, place, window, sideways],
  );
}

export function rectOf(view: ViewInstance): Rect {
  const { x, y, width, height } = view.getBoundingClientRect();
  return { x, y, width, height };
}

/** The part of it that can be seen. */
const visibleRect = ({ view, window }: Taken): Rect | null =>
  window?.current ? clipped(rectOf(view), rectOf(window.current)) : rectOf(view);

/** Everything a card can be dropped on, where it is now. What is scrolled out of sight is not there. */
export function targetsIn(places: Places): Map<Target, Rect> {
  const found = new Map<Target, Rect>();
  for (const [place, taken] of places) {
    const [kind, id] = place.split(':');
    const target: Target | null = kind === 'module' ? `module:${Number(id)}` : kind === 'seat' ? `player:${Number(id)}` : null;
    const rect = target && visibleRect(taken);
    if (rect) found.set(target, rect);
  }
  return found;
}

/** Where the cards of the hand are, by id. */
export function cardsIn(places: Places): Map<number, Rect> {
  const found = new Map<number, Rect>();
  for (const [place, taken] of places) {
    const rect = place.startsWith('card:') ? visibleRect(taken) : null;
    if (rect) found.set(Number(place.slice('card:'.length)), rect);
  }
  return found;
}

/** The card of the hand at that point, if any. */
export function cardAt(point: Point, places: Places): number | null {
  for (const [id, rect] of cardsIn(places)) if (contains(rect, point)) return id;
  return null;
}

/**
 * On touch browsers, what was touched keeps the gesture even after it leaves the page, and then nobody hears that it
 * ended. A window that loses the focus is what makes the responder system let go of everything.
 */
export function endWithNode({ nativeEvent }: GestureResponderEvent) {
  const node = nativeEvent.target as unknown;
  if (Platform.OS !== 'web' || !(node instanceof Element) || (nativeEvent as { type?: string }).type !== 'touchstart') return;
  const end = () => {
    node.removeEventListener('touchend', end);
    node.removeEventListener('touchcancel', end);
    if (!node.isConnected) window.dispatchEvent(new Event('blur'));
  };
  node.addEventListener('touchend', end);
  node.addEventListener('touchcancel', end);
}
