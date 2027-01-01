import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Color, Module } from '../../engine/types.ts';
import type { Effect, PlayRecord } from '../../game/record.ts';
import { easeIn, easeOut, settle, shake, thrown, travel, type Frames } from '../curves.ts';
import { along, turning, type Clock } from '../feel.ts';
import { EDGE, INK } from './colors.ts';
import { useGround } from './ground.ts';
import { House, stoneIn } from './House.tsx';
import { Rock } from './Plant.tsx';
import { TALL } from './sizes.ts';
import { CLANG, FLY, LIFT, leadOf, startOf, stopOf } from './timing.ts';

/** A play being shown, and its clock. */
export type Scene = { readonly record: PlayRecord; readonly leaving: boolean; readonly clock: Clock };

type Props = { module: Module; effect: Effect; scene: Scene; chipped: boolean; width: number };

const STILL: Frames = [[0, 1]];
/** Gone at a given moment. */
const until = (at: number): Frames => [[0, 1], [Math.max(0, at - 1), 1], [at, 0]];
const since = (at: number): Frames => (at <= 0 ? STILL : [[0, 0], [at - 1, 0], [at, 1]]);

/** Flattened by a blow, held there while the table stops, and back in shape. */
const squash = (at: number, stop: number, from: number): Frames => [[0, 1], [Math.max(0, at - 1), 1], [at, from], ...settle(at + stop + 1, 260, from, 1)];

/** A house while something happens to it. Only position, rotation, scale and opacity change. */
export function MovingHouse({ module, effect, scene, chipped, width }: Props) {
  const { record, leaving, clock } = scene;
  const { type, before } = effect;
  const at = startOf(record, effect);
  const stop = stopOf(record);
  const old = before ?? module;
  const house = (of: Module, marks = false) => (
    <House color={of.color} status={of.status} malware={stoneIn(of)} chipped={marks} width={width} />
  );
  const layer = (style: object, child: ReactNode, key?: string) => (
    <Animated.View key={key} style={[styles.layer, styles.ground, style]}>
      {child}
    </Animated.View>
  );
  const pressed = (when: number, held: number, tall: number) => ({
    transform: [{ scaleX: along(clock, squash(when, held, 2 - tall)) }, { scaleY: along(clock, squash(when, held, tall)) }],
  });

  const draw = () => {
    switch (type) {
      case 'install':
        return layer({ transform: [{ scaleX: along(clock, settle(0, 300, 0.7, 1)) }, { scaleY: along(clock, settle(0, 300, 0.15, 1)) }] }, house(module));
      case 'infect':
        return (
          <>
            {layer({ opacity: along(clock, until(at)) }, house(old))}
            {layer({ opacity: along(clock, since(at)), ...pressed(at, stop, 0.82) }, house(module))}
            <Shards clock={clock} at={at} stop={stop} width={width} count={6} />
          </>
        );
      case 'unprotect':
        return (
          <>
            {layer(pressed(at, stop, 0.88), house(module, chipped))}
            {([-1, 1] as const).map((side) =>
              layer(
                {
                  opacity: along(clock, [[0, 1], [at + stop + 120, 1], [at + stop + 300, 0]]),
                  transform: [
                    { translateX: along(clock, [[at + stop, 0], [at + stop + 300, side * width * 0.42]]) },
                    { translateY: along(clock, [...thrown(at + stop, 300, -width * 1.1, width * 14)]) },
                    { rotate: turning(clock, [[at + stop, 0], [at + stop + 300, side * 70]]) },
                  ],
                },
                <HalfRoof side={side} width={width} />,
                `${side}`,
              ),
            )}
          </>
        );
      case 'protect':
        // The second roof comes down, and the house feels it.
        return (
          <>
            {layer({ opacity: along(clock, until(130)) }, house(old))}
            {layer({ opacity: along(clock, since(130)), ...pressed(130, 0, 0.9) }, house(module))}
            {([-1, 1] as const).map((side) =>
              layer(
                { opacity: along(clock, until(130)), transform: [{ translateY: along(clock, travel(0, 130, -width * 0.7, 0, { ease: easeIn })) }] },
                <HalfRoof side={side} width={width} />,
                `${side}`,
              ),
            )}
          </>
        );
      case 'immunize':
        return (
          <>
            {layer({ opacity: along(clock, until(CLANG)) }, house(old))}
            {layer(
              {
                opacity: along(clock, [[0, 0], [90, 1]]),
                transform: [{ scale: along(clock, [...travel(0, CLANG, 1.5, 1, { ease: easeIn }), ...squash(CLANG, 0, 0.92).slice(2)]) }],
              },
              house(module),
            )}
          </>
        );
      case 'cure': {
        const stone = stoneIn(old);
        return (
          <>
            {layer({ opacity: along(clock, until(at + 40)) }, house(old))}
            {layer({ opacity: along(clock, since(at + 40)), ...pressed(at + 40, 0, 1.14) }, house(module))}
            {stone && record.action !== 'contagion' &&
              layer(
                {
                  opacity: along(clock, [[0, 1], [200, 1], [300, 0]]),
                  transform: [
                    { translateX: along(clock, [[0, width * 0.2], [300, width * 0.75]]) },
                    { translateY: along(clock, thrown(0, 300, -width * 5, width * 26)) },
                    { rotate: turning(clock, [[0, 0], [300, 200]]) },
                  ],
                },
                <Pebble of={stone} size={width * 0.4} />,
              )}
          </>
        );
      }
      case 'destroy': {
        const falls = at + stop;
        return (
          <>
            {layer(
              {
                opacity: along(clock, [[0, 1], [falls + 120, 1], [falls + 260, 0]]),
                transform: [
                  { translateX: along(clock, shake(at, stop, 4)) },
                  { rotate: turning(clock, [[falls, 0], [falls + 260, 32]]) },
                  { scaleX: along(clock, [[0, 1], [Math.max(0, at - 1), 1], [at, 1.16], [falls, 1.16], [falls + 260, 0.5]]) },
                  { scaleY: along(clock, [[0, 1], [Math.max(0, at - 1), 1], [at, 0.72], [falls, 0.72], [falls + 260, 0.12]]) },
                ],
              },
              house(module),
            )}
            <Shards clock={clock} at={at} stop={stop} width={width} count={9} />
          </>
        );
      }
      case 'move': {
        if (leaving) {
          const lead = leadOf(record);
          return layer(
            { transform: [{ translateY: along(clock, travel(lead, LIFT, 0, -width * 0.16, { ease: easeOut })) }, { scale: along(clock, [[lead, 1], [lead + LIFT, 1.06]]) }] },
            house(module),
          );
        }
        // It is in the air: see Air.tsx. Then it lands here.
        const lands = at + FLY;
        return layer({ opacity: along(clock, since(lands)), ...pressed(lands, 0, 0.84) }, house(module));
      }
    }
  };
  return <View style={{ width, height: width * TALL }}>{draw()}</View>;
}

/** Half of the second roof, on the same box as a house. */
function HalfRoof({ side, width }: { side: -1 | 1; width: number }) {
  const { outline } = useGround();
  const [out, inner] = side < 0 ? ['M1 53.5L50 15', 'M3.4 51.6L49 16'] : ['M50 15L99 53.5', 'M51 16L96.6 51.6'];
  return (
    <Svg width={width} height={width * TALL} viewBox="0 0 100 130" aria-hidden>
      <Path d={out} stroke={outline} strokeWidth={12.5} fill="none" />
      <Path d={inner} stroke={EDGE} strokeWidth={6.5} fill="none" />
    </Svg>
  );
}

/** A stone on its own, with its plant on it. */
export function Pebble({ of, size }: { of: Color; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <Rock of={of} x={50} y={50} r={42} sign />
    </Svg>
  );
}

const PIECES = ['M2 18L9 1L18 14Z', 'M1 4L19 9L7 19Z', 'M3 2L17 6L12 18Z'];

/** Pieces of glass that jump out of a broken roof. Where each one goes depends only on its order. */
function Shards({ clock, at, stop, width, count }: { clock: Clock; at: number; stop: number; width: number; count: number }) {
  const { glass } = useGround();
  const size = Math.max(7, width * 0.2);
  const goes = at + stop;
  return Array.from({ length: count }, (_, i) => {
    const angle = Math.PI * (0.14 + (0.72 * (i + 0.5)) / count);
    const speed = width * (4.4 + ((i * 5) % 3) * 0.9);
    return (
      <Animated.View
        key={i}
        style={[
          styles.layer,
          { left: (width - size) / 2, top: width * 0.5 },
          {
            opacity: along(clock, [[0, 0], [Math.max(1, at), 0], [Math.max(1, at) + 1, 1], [goes + 190, 1], [goes + 270, 0]]),
            transform: [
              { translateX: along(clock, [[goes, 0], [goes + 270, (Math.cos(angle) * speed * 270) / 1000]]) },
              { translateY: along(clock, thrown(goes, 270, -Math.sin(angle) * speed, width * 30)) },
              { rotate: turning(clock, [[goes, i * 40], [goes + 270, i * 40 + (i % 2 ? 260 : -260)]]) },
            ],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 20 20" aria-hidden>
          <Path d={PIECES[i % PIECES.length]} fill={glass} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    );
  });
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0 },
  // Houses grow and shrink from the soil.
  ground: { transformOrigin: '50% 100%' },
});
