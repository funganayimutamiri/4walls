// Seeded random numbers for the club sim. The sim must be reproducible — the
// same seed, set and inputs always give the same event log — so code under
// src/club/sim/ draws only from these generators (purity.test.ts enforces it).
//
// sfc32 (Small Fast Counting) is fast, passes PractRand, and its whole state is
// four uint32s: a plain tuple that sits inside sim state and copies or saves
// like any other data.

export type Rng = [number, number, number, number];

export function createRng(seed: number): Rng {
  // splitmix32 spreads small or patterned seeds (0, 1, 2…) over all four words.
  let s = seed >>> 0;
  const mix = (): number => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) >>> 0;
  };
  const r: Rng = [mix(), mix(), mix(), mix()];
  // Warm up so early outputs don't echo the seed.
  for (let i = 0; i < 12; i++) nextU32(r);
  return r;
}

// Advances the state in place and returns a uint32.
export function nextU32(r: Rng): number {
  const [a, b, c, d] = r;
  const t = (((a + b) >>> 0) + d) >>> 0;
  r[0] = (b ^ (b >>> 9)) >>> 0;
  r[1] = (c + (c << 3)) >>> 0;
  r[2] = ((((c << 21) | (c >>> 11)) >>> 0) + t) >>> 0;
  r[3] = (d + 1) >>> 0;
  return t;
}

// Uniform float in [0, 1).
export function next(r: Rng): number {
  return nextU32(r) / 4294967296;
}

// Uniform integer in [lo, hi], inclusive.
export function int(r: Rng, lo: number, hi: number): number {
  return lo + Math.floor(next(r) * (hi - lo + 1));
}

export function chance(r: Rng, p: number): boolean {
  return next(r) < p;
}

export function pick<T>(r: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new Error("pick() from an empty array");
  return items[int(r, 0, items.length - 1)]!;
}

// A new stream derived from the parent's current state and a label. It reads
// the parent without advancing it, so adding a forked stream for a new feature
// never shifts the numbers an existing stream produces.
export function fork(r: Rng, label: string): Rng {
  let h = 0x811c9dc5; // FNV-1a over the label
  for (let i = 0; i < label.length; i++) {
    h = Math.imul(h ^ label.charCodeAt(i), 0x01000193);
  }
  return createRng((r[0] ^ r[1] ^ r[2] ^ r[3] ^ h) >>> 0);
}
