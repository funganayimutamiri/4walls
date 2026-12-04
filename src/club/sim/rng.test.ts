import { describe, expect, it } from "vitest";
import { chance, createRng, fork, int, next, pick, type Rng } from "./rng";

function take(r: Rng, n: number): number[] {
  return Array.from({ length: n }, () => next(r));
}

describe("rng", () => {
  it("gives the same sequence for the same seed", () => {
    expect(take(createRng(42), 200)).toEqual(take(createRng(42), 200));
  });

  it("gives different sequences for different seeds", () => {
    expect(take(createRng(1), 20)).not.toEqual(take(createRng(2), 20));
  });

  it("spreads adjacent seeds so their first draws differ", () => {
    const firsts = new Set([0, 1, 2, 3, 4, 5, 6, 7].map((s) => next(createRng(s))));
    expect(firsts.size).toBe(8);
  });

  it("stays in [0, 1) and is roughly uniform", () => {
    const r = createRng(7);
    const n = 100_000;
    const buckets = new Array<number>(10).fill(0);
    let min = 1, max = 0;
    for (let i = 0; i < n; i++) {
      const v = next(r);
      if (v < min) min = v;
      if (v > max) max = v;
      buckets[Math.floor(v * 10)]! += 1;
    }
    expect(min).toBeGreaterThanOrEqual(0);
    expect(max).toBeLessThan(1);
    // Each bucket expects 10,000 ± ~95 (1 sd); ±500 is > 5 sd, so this never flakes.
    for (const b of buckets) expect(Math.abs(b - n / 10)).toBeLessThan(500);
  });

  it("int stays in its inclusive range and hits every value", () => {
    const r = createRng(3);
    const seen = new Set<number>();
    for (let i = 0; i < 10_000; i++) {
      const v = int(r, -3, 3);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(-3);
      expect(v).toBeLessThanOrEqual(3);
      seen.add(v);
    }
    expect(seen.size).toBe(7);
  });

  it("chance respects 0, 1 and a middle probability", () => {
    const r = createRng(11);
    let hits = 0;
    for (let i = 0; i < 10_000; i++) {
      expect(chance(r, 0)).toBe(false);
      expect(chance(r, 1)).toBe(true);
      if (chance(r, 0.25)) hits++;
    }
    // 2,500 ± ~43 (1 sd); ±200 is > 4.5 sd.
    expect(Math.abs(hits - 2500)).toBeLessThan(200);
  });

  it("pick returns members and throws on an empty array", () => {
    const r = createRng(5);
    const items = ["a", "b", "c"] as const;
    for (let i = 0; i < 100; i++) expect(items).toContain(pick(r, items));
    expect(() => pick(r, [])).toThrow();
  });
});

describe("fork", () => {
  it("does not advance the parent", () => {
    const a = createRng(9);
    const b = createRng(9);
    fork(a, "crowd");
    expect(take(a, 10)).toEqual(take(b, 10));
  });

  it("gives different streams for different labels", () => {
    const r = createRng(9);
    expect(take(fork(r, "crowd"), 10)).not.toEqual(take(fork(r, "music"), 10));
  });

  it("gives the same stream for the same label and parent state", () => {
    expect(take(fork(createRng(9), "crowd"), 10)).toEqual(take(fork(createRng(9), "crowd"), 10));
  });

  it("is unaffected by what the parent draws afterwards", () => {
    const untouched = fork(createRng(5), "x");
    const parent = createRng(5);
    const forked = fork(parent, "x");
    take(parent, 100);
    expect(take(forked, 10)).toEqual(take(untouched, 10));
  });
});
