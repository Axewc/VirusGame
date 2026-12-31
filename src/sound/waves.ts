/** Short, dry sounds, made here: nothing to download, and nobody else's. The last five are the workshop's. */
export const SOUNDS = ['shutter', 'bar', 'drop', 'turn', 'train', 'legs', 'stamp', 'rip', 'bell', 'thud'] as const;
export type Sound = (typeof SOUNDS)[number];

/** Adds to the wave, from second `at`, what `voice` gives for each second since then. */
type Mix = (at: number, length: number, voice: (t: number) => number) => void;

// Phones cannot play much below 300 Hz: every knock has something above it.
const ring = (hz: number, decay: number) => (t: number) => Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / decay);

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
