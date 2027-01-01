import { useContext, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Animated, StyleSheet, View, type ViewInstance } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { locate } from '../../engine/rules.ts';
import type { Module, Player } from '../../engine/types.ts';
import { aimOf } from '../../game/record.ts';
import { HUMAN } from '../../game/turn.ts';
import { easeBoth, easeIn, easeOut, travel } from '../curves.ts';
import { along, turning } from '../feel.ts';
import type { Point, Rect } from '../hit.ts';
import { PlacesContext, rectOf } from '../places.ts';
import { CardSign } from './CardFace.tsx';
import { EDGE, INK, PAPER } from './colors.ts';
import { House, stoneIn } from './House.tsx';
import { Pebble, type Scene } from './MovingHouse.tsx';
import { Potted } from './Plant.tsx';
import { TALL } from './sizes.ts';
import { FLY, FROST, HOP, leadOf, STAGGER, startOf, THROW } from './timing.ts';

type Props = {
  scene: Scene;
  /** As the table is now: before the play while things leave, and after it while they arrive. */
  players: readonly Player[];
  /** How wide the houses of each player are. */
  widthOf: (player: number) => number;
  /** Where the card of the person was when they played it. */
  launch: RefObject<Point | null>;
};

type Flying = { key: string; draw: (origin: Rect) => ReactNode };

/** What goes from one place to another, above everything else. */
export function Air({ scene, players, widthOf, launch }: Props) {
  const { record, leaving, clock } = scene;
  const places = useContext(PlacesContext);
  const layer = useRef<ViewInstance>(null);
  const [flying, setFlying] = useState<readonly Flying[]>([]);
  const [origin, setOrigin] = useState<Rect | null>(null);
  /** Where each house that moves was, from the corner of its lot: the table may scroll meanwhile. */
  const left = useRef(new Map<number, { dx: number; dy: number; width: number }>());

  // Before anything is painted: a house in the air is not drawn anywhere else. The table has already scrolled.
  useLayoutEffect(() => {
    if (!layer.current) return;
    setOrigin(rectOf(layer.current));
    const rect = (place: Parameters<typeof places.get>[0]) => {
      const view = places.get(place)?.view;
      return view ? rectOf(view) : null;
    };
    const next: Flying[] = [];

    if (leaving) {
      for (const { type, module, from } of record.effects) {
        const [house, seat] = [rect(`module:${module}`), rect(`seat:${from}`)];
        if (type === 'move' && house && seat) {
          left.current.set(module, { dx: house.x + house.width / 2 - seat.x, dy: house.y + house.height - seat.y, width: widthOf(from) });
        }
      }
      const card = record.cards[0];
      const spot = aimOf(record);
      // A fifth plant has no plot waiting for it.
      const target = spot && (rect(spot) ?? rect(`seat:${record.players[0]!}`));
      const box = rectOf(layer.current);
      // Where the whole table scrolls nobody knows where the cards are: it comes from below.
      const start = launch.current ?? { x: box.x + box.width / 2, y: box.y + box.height };
      if (leadOf(record) > 0 && card && target) {
        const size = card.kind === 'operation' ? 56 : Math.max(26, widthOf(HUMAN) * 0.46);
        const end = { x: target.x + target.width / 2, y: target.y + target.height - Math.min(target.height / 2, widthOf(HUMAN) * 0.55) };
        // The closer it starts, the more it is lifted before the blow.
        const far = Math.hypot(end.x - start.x, end.y - start.y);
        next.push({
          key: 'card',
          draw: ({ x, y }) => (
            <Animated.View
              key="card"
              style={[
                styles.flying,
                { left: end.x - x - size / 2, top: end.y - y - size / 2, width: size, height: size },
                {
                  opacity: along(clock, [[0, 1], [THROW - 1, 1], [THROW, 0]]),
                  transform: [
                    { translateX: along(clock, travel(0, THROW, start.x - end.x, 0, { ease: easeIn })) },
                    { translateY: along(clock, travel(0, THROW, start.y - end.y, 0, { ease: easeIn, arc: far < 60 ? 34 : 18 })) },
                    { rotate: turning(clock, [[0, 0], [THROW, card.kind === 'malware' ? -220 : card.kind === 'operation' ? 8 : 0]]) },
                    { scale: along(clock, [[0, 1.3], [THROW * 0.45, 1.5], [THROW, 0.95]]) },
                  ],
                },
              ]}
            >
              {card.kind === 'malware' ? (
                <Pebble of={card.color} size={size} />
              ) : card.kind === 'module' ? (
                <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
                  <Potted of={card.color} x={50} y={98} size={76} />
                </Svg>
              ) : card.kind === 'defense' ? (
                <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
                  <Path d="M4 70L50 30L96 70" stroke={PAPER} strokeWidth={24} fill="none" />
                  <Path d="M7 68L50 31L93 68" stroke={EDGE} strokeWidth={12} fill="none" />
                </Svg>
              ) : (
                <CardSign card={card} height={size} />
              )}
            </Animated.View>
          ),
        });
      }
    } else {
      for (const effect of record.effects) {
        const at = startOf(record, effect);
        if (effect.type === 'move') {
          const was = left.current.get(effect.module);
          const [seat, slot] = [rect(`seat:${effect.from}`), rect(`module:${effect.module}`)];
          const module = locate({ players }, effect.module)?.module;
          if (!was || !seat || !slot || !module) continue;
          const width = widthOf(effect.to);
          const to = { x: slot.x + slot.width / 2, y: slot.y + slot.height };
          const from = { x: seat.x + was.dx, y: seat.y + was.dy };
          next.push({ key: `${effect.module}`, draw: ({ x, y, width: room }) => <Mover key={effect.module} {...{ module, width, at, scene, room }} left={to.x - x - width / 2} top={to.y - y - width * TALL} dx={from.x - to.x} dy={from.y - to.y} scale={was.width / width} /> });
        }
        if (record.action === 'contagion' && effect.type === 'infect') {
          const source = record.effects.find((e) => e.type === 'cure' && e.step === effect.step);
          const [from, to] = [source && rect(`module:${source.module}`), rect(`module:${effect.module}`)];
          const of = source?.before && stoneIn(source.before);
          if (!from || !to || !of) continue;
          const size = Math.max(22, widthOf(effect.to) * 0.4);
          const end = { x: to.x + to.width / 2, y: to.y + to.height - to.height * 0.45 };
          const starts = effect.step * STAGGER;
          next.push({
            key: `${effect.module}`,
            draw: ({ x, y }) => (
              <Animated.View
                key={effect.module}
                style={[
                  styles.flying,
                  { left: end.x - x - size / 2, top: end.y - y - size / 2 },
                  {
                    opacity: along(clock, [[0, 0], [starts, starts === 0 ? 1 : 0], [starts + 1, 1], [starts + HOP - 1, 1], [starts + HOP, 0]]),
                    transform: [
                      { translateX: along(clock, travel(starts, HOP, from.x + from.width / 2 - end.x, 0)) },
                      { translateY: along(clock, travel(starts, HOP, from.y + from.height * 0.7 - end.y, 0, { arc: 46 })) },
                      { rotate: turning(clock, [[starts, 0], [starts + HOP, 300]]) },
                    ],
                  },
                ]}
              >
                <Pebble of={of} size={size} />
              </Animated.View>
            ),
          });
        }
      }
      if (record.action === 'forceDiscard') {
        players.forEach((_, i) => {
          const seat = i === record.players[0] ? null : rect(`seat:${i}`);
          if (!seat) return;
          const size = Math.min(58, seat.height * 0.6);
          next.push({
            key: `frost ${i}`,
            draw: ({ x, y }) => (
              <Animated.View
                key={`frost ${i}`}
                style={[
                  styles.flying,
                  { left: seat.x - x + seat.width / 2 - size / 2, top: seat.y - y + seat.height / 2 - size / 2 },
                  {
                    opacity: along(clock, [[0, 0], [80, 1], [FROST - 120, 1], [FROST, 0]]),
                    transform: [
                      { translateY: along(clock, travel(0, 240, -34, 0, { ease: easeOut })) },
                      { rotate: turning(clock, [[0, -50], [FROST, 20]]) },
                      { scale: along(clock, travel(0, 200, 0.3, 1, { ease: easeOut })) },
                    ],
                  },
                ]}
              >
                <Flake size={size} />
              </Animated.View>
            ),
          });
        });
      }
    }
    setFlying(next);
  }, [record, leaving]);

  return (
    <View ref={layer} aria-hidden style={styles.air}>
      {origin && flying.map(({ draw }) => draw(origin))}
    </View>
  );
}

type MoverProps = { module: Module; width: number; at: number; scene: Scene; /** How wide the table is. */ room: number; left: number; top: number; dx: number; dy: number; scale: number };

/** A whole house on its way to another lot. Two that change places go by opposite sides. */
function Mover({ module, width, at, scene, room, left, top, dx, dy, scale }: MoverProps) {
  const { clock } = scene;
  // Without leaving the screen, where the lot touches its edge.
  const middle = left + dx / 2;
  const aside = Math.max(middle + width - room, Math.min(middle, (dy > 0 ? 1 : -1) * Math.min(60, Math.abs(dy) * 0.3)));
  return (
    <Animated.View
      style={[
        styles.flying,
        styles.ground,
        { left, top },
        {
          opacity: along(clock, [[0, 1], [at + FLY - 1, 1], [at + FLY, 0]]),
          transform: [
            { translateX: along(clock, travel(at, FLY, dx, 0, { ease: easeBoth, arc: aside })) },
            { translateY: along(clock, travel(at, FLY, dy - width * 0.16, 0, { ease: easeBoth, arc: 14 })) },
            { rotate: turning(clock, [[at, 0], [at + FLY * 0.5, dx > 0 ? -7 : 7], [at + FLY, 0]]) },
            { scale: along(clock, [[at, scale * 1.06], [at + FLY * 0.5, Math.max(scale, 1) * 1.1], [at + FLY, 1]]) },
          ],
        },
      ]}
    >
      <House color={module.color} status={module.status} malware={stoneIn(module)} width={width} />
    </Animated.View>
  );
}

/** Frost over a lot. */
function Flake({ size }: { size: number }) {
  const arms = [0, 60, 120, 180, 240, 300];
  const arm = (turn: number, color: string, width: number) => (
    <G key={`${turn} ${color}`} transform={`rotate(${turn} 50 50)`}>
      <Path d="M50 50V12M37 20L50 32L63 20" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {arms.map((turn) => arm(turn, INK, 17))}
      {arms.map((turn) => arm(turn, PAPER, 8))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  air: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 3, pointerEvents: 'none', overflow: 'hidden' },
  flying: { position: 'absolute' },
  ground: { transformOrigin: '50% 100%' },
});
