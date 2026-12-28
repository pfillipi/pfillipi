export const strings = [
  { name: "G", hz: 196.0 },
  { name: "D", hz: 293.66 },
  { name: "A", hz: 440.0 },
  { name: "E", hz: 659.25 },
];

/**
 * Finds the pitch by comparing the signal with a delayed copy of itself. The first delay where
 * the two line up well is one full vibration of the string.
 */
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  const window = Math.floor(samples.length / 2);
  let energy = 0;
  for (let i = 0; i < window; i++) energy += samples[i] ** 2;
  if (Math.sqrt(energy / window) < 0.008) return null;

  const minLag = Math.floor(sampleRate / 1000);
  const maxLag = Math.min(window, Math.ceil(sampleRate / 150));
  const score = new Float32Array(maxLag + 2);
  let best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let product = 0;
    let power = 0;
    for (let i = 0; i < window; i++) {
      product += samples[i] * samples[i + lag];
      power += samples[i] ** 2 + samples[i + lag] ** 2;
    }
    score[lag] = power ? (2 * product) / power : 0;
    best = Math.max(best, score[lag]);
  }
  if (best < 0.8) return null;

  for (let lag = minLag + 1; lag < maxLag; lag++) {
    const [a, b, c] = [score[lag - 1], score[lag], score[lag + 1]];
    if (b >= best * 0.93 && b >= a && b >= c) {
      const curve = a - 2 * b + c;
      return sampleRate / (lag + (curve ? (a - c) / (2 * curve) : 0));
    }
  }
  return null;
}

/** The closest violin string, and how far off it is in cents (hundredths of a semitone). */
export function nearestString(hz: number) {
  return strings
    .map((s, index) => ({ index, cents: 1200 * Math.log2(hz / s.hz) }))
    .reduce((a, b) => (Math.abs(b.cents) < Math.abs(a.cents) ? b : a));
}
