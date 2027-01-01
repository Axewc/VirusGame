/** Where something is at each moment, in ms. In between, in a straight line. */
export type Frames = readonly (readonly [at: number, value: number])[];

const STEPS = 10;
const parts = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);

/** From a value to another, bouncing past it less and less. */
export const settle = (at: number, length: number, from: number, to: number): Frames =>
  parts.map((p) => [at + p * length, p === 1 ? to : to + (from - to) * Math.exp(-4 * p) * Math.cos(3 * Math.PI * p)]);

/** From a value to another along `ease`, and over it by `arc` at the middle. */
export const travel = (at: number, length: number, from: number, to: number, { arc = 0, ease = (p: number) => p } = {}): Frames =>
  parts.map((p) => [at + p * length, from + (to - from) * ease(p) - arc * 4 * p * (1 - p)]);

/** A shake that fades out, and ends where it began. */
export const shake = (at: number, length: number, size: number): Frames =>
  parts.map((p, i) => [at + p * length, i % STEPS === 0 ? 0 : (i % 2 ? size : -size) * (1 - p)]);

/** Thrown up at `speed`, in px per second, and brought down by its weight. */
export const thrown = (at: number, length: number, speed: number, weight: number): Frames =>
  parts.map((p) => {
    const seconds = (p * length) / 1000;
    return [at + p * length, speed * seconds + (weight * seconds * seconds) / 2];
  });

/** As an animation takes it: moments in order, and at least two. */
export function curve(frames: Frames): { inputRange: number[]; outputRange: number[] } {
  const sorted = frames.filter(([at], i) => i === 0 || at >= frames[i - 1]![0]);
  const all = sorted.length > 1 ? sorted : [...sorted, [sorted[0]![0] + 1, sorted[0]![1]] as const];
  return { inputRange: all.map(([at]) => at), outputRange: all.map(([, value]) => value) };
}

export const easeIn = (p: number) => p * p;
export const easeOut = (p: number) => 1 - (1 - p) ** 3;
export const easeBoth = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);
