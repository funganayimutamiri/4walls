// The preset club: a 40×30 map plus a legend. Presets are data, so changing
// the layout means editing the map, not code. Rows run from y = 0 (back wall,
// DJ booth) to y = 29 (entrance); columns from x = 0 to 39. Grids use the
// same [y][x] convention as world/pathfind.ts.

import type { Tile } from "../../world/pathfind";

export type ZoneId =
  | "entrance" | "walkway" | "dancefloor" | "bar" | "toilets" | "seating" | "smoking";

// Fixtures block the crowd. The booth is a flat platform only the DJ stands on.
export type Fixture = "wall" | "booth" | "decks" | "speaker" | "counter";

export interface Zone {
  id: ZoneId;
  label: string;
  tiles: Tile[];
  capacity: number;        // people the zone holds comfortably
  servicePoints: Tile[];   // bar spots and toilet stalls; empty elsewhere
}

export interface Venue {
  width: number;
  height: number;
  blocked: boolean[][];            // [y][x]
  zoneAt: (ZoneId | null)[][];     // [y][x]; null on fixtures
  fixtureAt: (Fixture | null)[][]; // [y][x]; null on open floor
  zones: Record<ZoneId, Zone>;
  djSpot: Tile;                    // where the DJ (the player) stands
}

interface Cell {
  zone: ZoneId | null;
  fixture: Fixture | null;
  service?: boolean;
  dj?: boolean;
}

const LEGEND: Record<string, Cell> = {
  "#": { zone: null, fixture: "wall" },
  "B": { zone: null, fixture: "booth" },
  "F": { zone: null, fixture: "booth", dj: true },
  "K": { zone: null, fixture: "decks" },
  "S": { zone: null, fixture: "speaker" },
  "=": { zone: null, fixture: "counter" },
  ".": { zone: "walkway", fixture: null },
  "E": { zone: "entrance", fixture: null },
  "D": { zone: "dancefloor", fixture: null },
  "c": { zone: "bar", fixture: null, service: true },     // served here
  "b": { zone: "bar", fixture: null },                    // room to queue
  "s": { zone: "seating", fixture: null },
  "T": { zone: "toilets", fixture: null },
  "W": { zone: "toilets", fixture: null, service: true }, // a stall
  "O": { zone: "smoking", fixture: null },
};

// perTile: how many people a tile holds comfortably. A packed dancefloor
// takes more than a walkway people need to move through. Toilets are 0:
// they hold one person per stall.
const ZONE_INFO: Record<ZoneId, { label: string; perTile: number }> = {
  entrance:   { label: "Entrance",     perTile: 0.5 },
  walkway:    { label: "Walkway",      perTile: 0.5 },
  dancefloor: { label: "Dancefloor",   perTile: 1.2 },
  bar:        { label: "Bar",          perTile: 1.0 },
  toilets:    { label: "Toilets",      perTile: 0 },
  seating:    { label: "Seating",      perTile: 1.0 },
  smoking:    { label: "Smoking area", perTile: 1.0 },
};

// Legend: # wall · B booth · F DJ spot · K decks · S speaker · = bar counter
// c bar service · b bar queue · . walkway · D dancefloor · s seating
// T toilets · W toilet stall · O outdoor smoking · E entrance
export const CLUB_MAP: readonly string[] = [
  "########################################",
  "#............SS.BBBFBBBB.SS............#",
  "#............SS.KKKKKKKK.SS............#",
  "#.........DDDDDDDDDDDDDDDDDDDD.........#",
  "#.........DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD....sssss#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD.........#",
  "#==cb.....DDDDDDDDDDDDDDDDDDDD.........#",
  "#......................................#",
  "#......................................#",
  "#................................#######",
  "##########.......................#TTTTT#",
  "#OOOOOOOO#.......................#TTTTW#",
  "#OOOOOOOO#.......................#TTTTW#",
  "#OOOOOOOO#.......................#TTTTW#",
  "#OOOOOOOO.........................TTTTW#",
  "#OOOOOOOO#.......................#TTTTW#",
  "#OOOOOOOO#.......................#TTTTW#",
  "#OOOOOOOO#.......................#TTTTT#",
  "#OOOOOOOO#........EEEE...........#TTTTT#",
  "##################EEEE##################",
];

export function presetVenue(): Venue {
  return parseVenue(CLUB_MAP);
}

export function parseVenue(map: readonly string[]): Venue {
  const height = map.length;
  const width = map[0]?.length ?? 0;
  const blocked: boolean[][] = [];
  const zoneAt: (ZoneId | null)[][] = [];
  const fixtureAt: (Fixture | null)[][] = [];
  const tiles = emptyRecord<Tile[]>(() => []);
  const service = emptyRecord<Tile[]>(() => []);
  const djSpots: Tile[] = [];

  map.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Venue row ${y} is ${row.length} wide, expected ${width}`);
    blocked.push([]); zoneAt.push([]); fixtureAt.push([]);
    for (let x = 0; x < width; x++) {
      const ch = row[x]!;
      const cell = LEGEND[ch];
      if (!cell) throw new Error(`Unknown venue character "${ch}" at ${x},${y}`);
      blocked[y]!.push(cell.fixture !== null);
      zoneAt[y]!.push(cell.zone);
      fixtureAt[y]!.push(cell.fixture);
      if (cell.zone) {
        tiles[cell.zone].push({ x, y });
        if (cell.service) service[cell.zone].push({ x, y });
      }
      if (cell.dj) djSpots.push({ x, y });
    }
  });

  if (djSpots.length !== 1) throw new Error(`Venue needs exactly one DJ spot (F), found ${djSpots.length}`);

  const zones = {} as Record<ZoneId, Zone>;
  for (const id of Object.keys(ZONE_INFO) as ZoneId[]) {
    const info = ZONE_INFO[id];
    zones[id] = {
      id,
      label: info.label,
      tiles: tiles[id],
      capacity: info.perTile > 0 ? Math.floor(tiles[id].length * info.perTile) : service[id].length,
      servicePoints: service[id],
    };
  }

  return { width, height, blocked, zoneAt, fixtureAt, zones, djSpot: djSpots[0]! };
}

function emptyRecord<T>(make: () => T): Record<ZoneId, T> {
  return {
    entrance: make(), walkway: make(), dancefloor: make(), bar: make(),
    toilets: make(), seating: make(), smoking: make(),
  };
}
