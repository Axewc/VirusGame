type Point = readonly [x: number, y: number];

const round = (value: number) => +value.toFixed(2);

export const line = (points: readonly Point[]) => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}`;
export const shape = (points: readonly Point[]) => `${line(points)}Z`;

/** A leaf from a point to another, `wide` for its length. */
export function leaf(x: number, y: number, dx: number, dy: number, wide: number): string {
  const [mx, my, nx, ny] = [x + dx / 2, y + dy / 2, -dy * wide, dx * wide];
  return `M${x} ${y}Q${round(mx + nx)} ${round(my + ny)} ${x + dx} ${y + dy}Q${round(mx - nx)} ${round(my - ny)} ${x} ${y}Z`;
}

/** A flower with `count` round petals, between two radii. */
export function petals(cx: number, cy: number, inner: number, outer: number, count: number): string {
  const at = (radius: number, angle: number) => `${round(cx + radius * Math.cos(angle))} ${round(cy + radius * Math.sin(angle))}`;
  const half = Math.PI / count;
  const parts = Array.from({ length: count }, (_, i) => {
    const middle = 2 * half * i - Math.PI / 2;
    const side = (way: 1 | -1) => at(outer * 0.96, middle + way * half * 0.75);
    return `${i ? 'L' : 'M'}${at(inner, middle - half)}Q${side(-1)} ${at(outer, middle)}Q${side(1)} ${at(inner, middle + half)}`;
  });
  return `${parts.join('')}Z`;
}

/** An arrow along some points: its shaft, and its head. */
export function arrow(points: readonly Point[], head: number): { shaft: string; head: string } {
  const [x1, y1] = points.at(-2)!;
  const [x2, y2] = points.at(-1)!;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const tip = (turn: number, far: number): Point => [x2 + head * far * Math.cos(angle + turn), y2 + head * far * Math.sin(angle + turn)];
  return { shaft: line(points), head: shape([tip(0, 1.25), tip(1.75, 1), tip(-1.75, 1)]) };
}
