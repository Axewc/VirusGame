import { useEffect, useRef, type RefObject } from 'react';
import { Platform, type ViewInstance } from 'react-native';
import type { Target } from '../game/targeting.ts';
import type { Places } from './places.ts';
import { stepFrom } from './hit.ts';

type Options = {
  /** What can be chosen now with the selected card. */
  options: ReadonlySet<Target>;
  /** Changes with the card chosen and with each thing it points at. Null if no card is chosen. */
  choice: string | null;
  /** The hand, where the focus goes back to. */
  hand: RefObject<ViewInstance | null>;
  /** Puts the card back. */
  onBack: () => void;
};

/**
 * Plays with the keyboard on the web: a card chosen with it takes the focus to the first thing it can be used on, the
 * arrows go from one to the next, and Escape goes back to the card. Nothing of this happens with a finger or a mouse.
 */
export function useKeys(places: Places, { options, choice, hand, onBack }: Options): { chosen: () => void } {
  const byKey = useRef(false);
  /** A card or a target has just been chosen. Without it nothing moves: not when a turn starts with a card already chosen. */
  const follow = useRef(false);
  const now = useRef({ options, choice, onBack });
  now.current = { options, choice, onBack };

  /** In the order they are read. */
  const targets = (): HTMLElement[] =>
    [...now.current.options]
      .flatMap((target) => {
        const [kind, id] = target.split(':');
        const view = places.get(kind === 'module' ? `module:${Number(id)}` : `seat:${Number(id)}`)?.view as unknown;
        return view instanceof HTMLElement ? [view] : [];
      })
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onPointer = () => {
      byKey.current = false;
    };
    const onKey = (event: KeyboardEvent) => {
      byKey.current = true;
      if (now.current.choice === null || !(event.target instanceof Element) || event.target.closest('[role=dialog]')) return;
      // Holding the key that chose the card must not play it on the first thing the focus lands on.
      if (event.repeat && (event.key === 'Enter' || event.key === ' ')) return event.preventDefault();
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key === 'Escape') {
        const card = (hand.current as unknown as HTMLElement | null)?.querySelector<HTMLElement>('[aria-pressed=true]');
        event.preventDefault();
        now.current.onBack();
        return card?.focus();
      }
      const all = targets();
      const next = stepFrom(all.indexOf(document.activeElement as HTMLElement), all.length, event.key);
      if (next === null) return;
      event.preventDefault();
      all[next]!.focus();
    };
    addEventListener('pointerdown', onPointer, true);
    addEventListener('keydown', onKey, true);
    return () => {
      removeEventListener('pointerdown', onPointer, true);
      removeEventListener('keydown', onKey, true);
    };
  }, [places, hand]);

  useEffect(() => {
    if (follow.current && choice !== null) targets()[0]?.focus();
    follow.current = false;
  }, [choice]);

  return {
    /** Call it when the person chooses, in their turn. */
    chosen: () => {
      follow.current = Platform.OS === 'web' && byKey.current;
    },
  };
}
