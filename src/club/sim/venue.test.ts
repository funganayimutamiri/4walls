import { describe, expect, it } from "vitest";
import { CLUB_MAP, parseVenue, presetVenue, type ZoneId } from "./venue";

const ZONES: ZoneId[] = ["entrance", "walkway", "dancefloor", "bar", "toilets", "seating", "smoking"];

describe("preset venue", () => {
  const v = presetVenue();

  it("is 40×30 with [y][x] grids", () => {
    expect(v.width).toBe(40);
    expect(v.height).toBe(30);
    expect(v.blocked.length).toBe(30);
    expect(v.blocked.every((row) => row.length === 40)).toBe(true);
  });

  it("has every zone, each with tiles and room for people", () => {
    for (const id of ZONES) {
      expect(v.zones[id].tiles.length, id).toBeGreaterThan(0);
      expect(v.zones[id].capacity, id).toBeGreaterThan(0);
    }
  });

  it("is sized for a crowd of about 300", () => {
    expect(v.zones.dancefloor.capacity).toBeGreaterThanOrEqual(250);
    expect(v.zones.dancefloor.capacity).toBeLessThanOrEqual(400);
    const total = ZONES.reduce((n, id) => n + v.zones[id].capacity, 0);
    expect(total).toBeGreaterThanOrEqual(300);
  });

  it("has limited service points at the bar and toilets", () => {
    expect(v.zones.bar.servicePoints.length).toBeGreaterThanOrEqual(8);
    expect(v.zones.toilets.servicePoints.length).toBeGreaterThanOrEqual(4);
    expect(v.zones.toilets.servicePoints.length).toBeLessThanOrEqual(12);
    // Toilets hold one person per stall.
    expect(v.zones.toilets.capacity).toBe(v.zones.toilets.servicePoints.length);
    expect(v.zones.dancefloor.servicePoints).toEqual([]);
  });

  it("blocks exactly the fixture tiles", () => {
    for (let y = 0; y < v.height; y++) {
      for (let x = 0; x < v.width; x++) {
        expect(v.blocked[y]![x], `${x},${y}`).toBe(v.fixtureAt[y]![x] !== null);
        expect(v.zoneAt[y]![x] === null, `${x},${y}`).toBe(v.fixtureAt[y]![x] !== null);
      }
    }
  });

  it("can reach every walkable tile from the entrance", () => {
    const start = v.zones.entrance.tiles[0]!;
    const seen = new Set<string>([`${start.x},${start.y}`]);
    const queue = [start];
    while (queue.length > 0) {
      const t = queue.shift()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const x = t.x + dx, y = t.y + dy;
        if (x < 0 || y < 0 || x >= v.width || y >= v.height) continue;
        if (v.blocked[y]![x] || seen.has(`${x},${y}`)) continue;
        seen.add(`${x},${y}`);
        queue.push({ x, y });
      }
    }
    const walkable = v.blocked.flat().filter((b) => !b).length;
    expect(seen.size).toBe(walkable);
  });

  it("puts the DJ spot inside the booth", () => {
    expect(v.fixtureAt[v.djSpot.y]![v.djSpot.x]).toBe("booth");
    expect(v.blocked[v.djSpot.y]![v.djSpot.x]).toBe(true);
  });
});

describe("parseVenue", () => {
  it("rejects ragged rows", () => {
    expect(() => parseVenue(["#F#", "##"])).toThrow(/row 1/);
  });

  it("rejects unknown characters", () => {
    expect(() => parseVenue(["#F?"])).toThrow(/"\?"/);
  });

  it("needs exactly one DJ spot", () => {
    expect(() => parseVenue(["#..", "..."])).toThrow(/DJ spot/);
    expect(() => parseVenue(["#FF"])).toThrow(/DJ spot/);
  });

  it("parses the preset map", () => {
    expect(() => parseVenue(CLUB_MAP)).not.toThrow();
  });
});
