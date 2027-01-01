/** Short, dry sounds, made here: nothing to download, and nobody else's. From `legs` to `thud` they are the workshop's, and then the greenhouses'. */
export const SOUNDS = ['shutter', 'bar', 'drop', 'turn', 'train', 'legs', 'stamp', 'rip', 'bell', 'thud', 'lift', 'toss', 'crack', 'pane', 'iron', 'sprout', 'crush', 'frost', 'chime', 'full', 'gravel'] as const;
export type Sound = (typeof SOUNDS)[number];

/** Adds to the wave, from second `at`, what `voice` gives for each second since then. */
type Mix = (at: number, length: number, voice: (t: number) => number) => void;

// Phones cannot play much below 300 Hz: every knock has something above it.
const ring = (hz: number, decay: number) => (t: number) => Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / decay);

/** Struck glass: its partials are not in tune with each other. */
const glass = (hz: number, decay = 0.12) => (t: number) =>
  Math.min(1, t / 0.002) * (ring(hz, decay)(t) + 0.45 * ring(hz * 2.76, decay * 0.5)(t) + 0.2 * ring(hz * 5.4, decay * 0.25)(t));

/** A tone that slides from one pitch to another. */
const slide = (from: number, to: number, length: number, decay: number) => (t: number) => {
  const turns = from * t + ((to - from) * t * t) / (2 * length);
  return Math.min(1, t / 0.004) * Math.sin(2 * Math.PI * turns) * Math.exp(-t / decay);
};

const RECIPES: Record<Sound, { seconds: number; peak: number; make: (mix: Mix, noise: () => number) => void }> = {
  // Slats going by, and a dead stop.
  shutter: {
    seconds: 0.4,
    peak: 0.5,
    make(mix, noise) {
      for (let i = 0; i < 7; i++) mix(0.01 + i * 0.036, 0.03, (t) => 0.3 * (noise() * Math.exp(-t / 0.004) + ring(1900, 0.006)(t)));
      mix(0.27, 0.13, (t) => 0.7 * noise() * Math.exp(-t / 0.01) + ring(410, 0.025)(t) + 0.5 * ring(930, 0.015)(t));
    },
  },
  // Something slides in, and clicks into place.
  bar: {
    seconds: 0.26,
    peak: 0.45,
    make(mix, noise) {
      mix(0, 0.14, (t) => 0.12 * noise() * Math.sin((Math.PI * t) / 0.14));
      mix(0.14, 0.12, (t) => ring(620, 0.022)(t) + 0.5 * ring(1480, 0.012)(t));
    },
  },
  // It comes loose, and hits the ground.
  drop: {
    seconds: 0.56,
    peak: 0.7,
    make(mix, noise) {
      mix(0, 0.05, (t) => 0.4 * ring(1100, 0.008)(t));
      mix(0.3, 0.26, (t) => ring(95, 0.07)(t) + 0.7 * ring(330, 0.035)(t) + 0.6 * noise() * Math.exp(-t / 0.014));
    },
  },
  // One wooden note.
  turn: {
    seconds: 0.4,
    peak: 0.4,
    make(mix) {
      mix(0, 0.4, (t) => Math.min(1, t / 0.003) * (ring(560, 0.075)(t) + 0.35 * ring(1540, 0.03)(t)));
    },
  },
  // Many small legs on paper, in a hurry.
  legs: {
    seconds: 0.32,
    peak: 0.4,
    make(mix, noise) {
      for (let i = 0; i < 9; i++) {
        const at = 0.01 + i * 0.03 + (i % 3) * 0.006;
        mix(at, 0.025, (t) => (0.5 + 0.06 * i) * (0.6 * noise() * Math.exp(-t / 0.002) + ring(i % 2 ? 2300 : 2900, 0.004)(t)));
      }
    },
  },
  // A rubber stamp on a counter.
  stamp: {
    seconds: 0.22,
    peak: 0.5,
    make(mix, noise) {
      mix(0, 0.2, (t) => Math.min(1, t / 0.002) * (ring(210, 0.03)(t) + 0.7 * ring(480, 0.018)(t) + 0.4 * noise() * Math.exp(-t / 0.006)));
    },
  },
  // Paper giving way, faster and faster.
  rip: {
    seconds: 0.34,
    peak: 0.45,
    make(mix, noise) {
      let last = 0;
      mix(0, 0.32, (t) => {
        const now = noise();
        const bright = now - last;
        last = now;
        const teeth = 0.45 + 0.55 * Math.abs(Math.sin(2 * Math.PI * (38 * t + 70 * t * t)));
        return bright * teeth * Math.min(1, t / 0.02) * Math.max(0, 1 - t / 0.32) ** 0.6;
      });
    },
  },
  // The bell on the counter.
  bell: {
    seconds: 0.9,
    peak: 0.35,
    make(mix) {
      mix(0, 0.9, (t) => Math.min(1, t / 0.002) * (ring(1568, 0.22)(t) + 0.5 * ring(3140, 0.1)(t) + 0.25 * ring(4290, 0.05)(t)));
    },
  },
  // The last stamp, with all the weight of the arm, and the counter answering.
  thud: {
    seconds: 0.6,
    peak: 0.7,
    make(mix, noise) {
      mix(0, 0.5, (t) => Math.min(1, t / 0.002) * (ring(120, 0.08)(t) + 0.8 * ring(340, 0.04)(t) + 0.5 * noise() * Math.exp(-t / 0.012)));
      mix(0.09, 0.4, (t) => 0.25 * ring(260, 0.06)(t));
    },
  },
  // A card comes off the hand.
  lift: {
    seconds: 0.09,
    peak: 0.32,
    make(mix, noise) {
      mix(0, 0.07, (t) => Math.min(1, t / 0.004) * (0.35 * noise() * Math.exp(-t / 0.012) + ring(640, 0.014)(t)));
    },
  },
  // Something heavy goes through the air.
  toss: {
    seconds: 0.24,
    peak: 0.32,
    make(mix, noise) {
      let soft = 0;
      mix(0, 0.23, (t) => {
        soft += (0.12 + 0.9 * t) * (noise() - soft);
        return soft * Math.sin((Math.PI * t) / 0.23) ** 2;
      });
    },
  },
  // A stone goes through a roof, and the pieces ring as they land.
  crack: {
    seconds: 0.62,
    peak: 0.72,
    make(mix, noise) {
      mix(0, 0.18, (t) => Math.min(1, t / 0.001) * (0.9 * noise() * Math.exp(-t / 0.022) + 0.9 * slide(420, 160, 0.16, 0.05)(t)));
      [2100, 2650, 1700, 3150, 2380].forEach((hz, i) => mix(0.045 + i * 0.05 + (i % 2) * 0.014, 0.3, (t) => 0.24 * glass(hz, 0.05)(t)));
    },
  },
  // A pane slides into its frame.
  pane: {
    seconds: 0.44,
    peak: 0.42,
    make(mix, noise) {
      mix(0, 0.1, (t) => 0.14 * noise() * Math.sin((Math.PI * t) / 0.1));
      mix(0.1, 0.32, (t) => glass(1240, 0.08)(t) + 0.4 * ring(480, 0.02)(t));
    },
  },
  // Iron on iron, and two rivets.
  iron: {
    seconds: 0.56,
    peak: 0.5,
    make(mix, noise) {
      mix(0, 0.4, (t) => Math.min(1, t / 0.002) * (ring(392, 0.09)(t) + 0.7 * ring(1037, 0.06)(t) + 0.5 * ring(1710, 0.035)(t) + 0.3 * noise() * Math.exp(-t / 0.004)));
      for (const at of [0.17, 0.27]) mix(at, 0.2, (t) => 0.5 * Math.min(1, t / 0.002) * (ring(1460, 0.03)(t) + 0.5 * ring(2310, 0.02)(t)));
    },
  },
  // A plant comes up.
  sprout: {
    seconds: 0.24,
    peak: 0.42,
    make(mix, noise) {
      mix(0, 0.2, (t) => slide(330, 760, 0.18, 0.09)(t));
      mix(0, 0.05, (t) => 0.3 * Math.min(1, t / 0.003) * noise() * Math.exp(-t / 0.01));
    },
  },
  // A whole house comes down.
  crush: {
    seconds: 0.74,
    peak: 0.78,
    make(mix, noise) {
      mix(0, 0.34, (t) => Math.min(1, t / 0.001) * (noise() * Math.exp(-t / 0.05) + slide(360, 110, 0.3, 0.1)(t)));
      [1500, 2250, 1880, 2900, 1320, 2050].forEach((hz, i) => mix(0.06 + i * 0.045, 0.3, (t) => 0.2 * glass(hz, 0.045)(t)));
    },
  },
  // Frost that runs down the panes.
  frost: {
    seconds: 0.9,
    peak: 0.36,
    make(mix) {
      for (let i = 0; i < 9; i++) mix(0.01 + i * 0.04, 0.34, (t) => (1 - i * 0.06) * glass(2700 - i * 185, 0.07)(t));
    },
  },
  // Two panes, touched one after another.
  chime: {
    seconds: 0.62,
    peak: 0.34,
    make(mix) {
      mix(0, 0.5, glass(740, 0.13));
      mix(0.09, 0.5, (t) => 0.8 * glass(988, 0.13)(t));
    },
  },
  // Four houses, higher and higher, and one roof over all of them. The times of FINALE, in src/ui/glass/timing.ts.
  full: {
    seconds: 1.6,
    peak: 0.6,
    make(mix, noise) {
      [587, 698, 880, 1047].forEach((hz, i) => mix(i * 0.17, 0.5, (t) => 0.55 * glass(hz, 0.13)(t)));
      mix(1, 0.3, (t) => Math.min(1, t / 0.002) * (0.8 * ring(196, 0.07)(t) + 0.6 * noise() * Math.exp(-t / 0.014)));
      for (const hz of [587, 880, 1175]) mix(1, 0.58, (t) => 0.5 * glass(hz, 0.16)(t));
    },
  },
  // Somebody else's: a handful of stones rolls to a stop.
  gravel: {
    seconds: 0.9,
    peak: 0.45,
    make(mix, noise) {
      for (let i = 0; i < 8; i++) {
        mix(0.01 + 0.8 * (i / 8) ** 1.5, 0.1, (t) => (1 - i * 0.09) * Math.min(1, t / 0.002) * (ring(520 - i * 28, 0.02)(t) + 0.5 * noise() * Math.exp(-t / 0.006)));
      }
    },
  },
  // Wheels over the joints of the track, slower and slower.
  train: {
    seconds: 1.6,
    peak: 0.6,
    make(mix, noise) {
      let low = 0;
      mix(0, 1.6, (t) => {
        low += 0.07 * (noise() - low);
        return 0.9 * low * Math.min(1, t / 0.25) * Math.max(0, 1 - t / 1.5) ** 1.3;
      });
      for (let i = 1; i <= 5; i++) {
        const at = 1.5 * (1 - Math.sqrt(1 - i / 6));
        for (const [late, loud] of [[0, 0.8], [0.075, 0.55]] as const) {
          mix(at + late, 0.12, (t) => loud * (ring(170, 0.03)(t) + 0.8 * ring(420, 0.02)(t) + 0.35 * noise() * Math.exp(-t / 0.008)));
        }
      }
    },
  },
};

/** The wave of a sound, between -1 and 1. The same one every time. */
export function waveOf(sound: Sound, rate: number): Float32Array<ArrayBuffer> {
  const { seconds, peak, make } = RECIPES[sound];
  const wave = new Float32Array(Math.round(seconds * rate));
  let seed = 7;
  const noise = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  make((at, length, voice) => {
    const start = Math.round(at * rate);
    const end = Math.min(wave.length, start + Math.round(length * rate));
    for (let i = start; i < end; i++) wave[i]! += voice((i - start) / rate);
  }, noise);

  // Same loudness whatever the recipe, and no click at the end.
  const loudest = wave.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  const tail = Math.round(0.02 * rate);
  return wave.map((value, i) => (value / loudest) * peak * Math.min(1, (wave.length - 1 - i) / tail));
}
