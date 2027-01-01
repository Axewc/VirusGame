import type { Timing } from '../../game/useGame.ts';

/** How long an icon takes to settle after it jumps, in ms. */
const JUMP = 260;

/** Nothing travels here: icons jump as they change. */
export const timingOf: Timing = ({ effects }) => ({ leave: 0, arrive: effects.length > 0 ? JUMP : 0 });
