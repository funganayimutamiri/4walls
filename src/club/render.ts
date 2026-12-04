// Drawing for the club view. Everything here works in world pixels (see
// camera.ts): iso coordinates at zoom 1 with tile (0,0)'s top corner at 0,0.

import { drawNameTag, fillPolygon, type Drawable, type Point } from "../world/draw";
import { TILE_H, TILE_W, spriteAnchor, tileDiamond, type IsoOrigin } from "../world/iso";
import type { Bounds } from "./camera";
import type { Fixture, Venue, ZoneId } from "./sim/venue";

export const ORIGIN: IsoOrigin = { ox: 0, oy: 0 };

// The back walls (x = 0 and y = 0) stand tall like the home view's. Walls
// nearer the camera stay low so they never hide the room.
const BACK_WALL_H = 56;
const LOW_WALL_H = 12;

export const ZONE_COLORS: Record<ZoneId, string> = {
  dancefloor: "#3b2c58",
  walkway:    "#25222e",
  bar:        "#4a3426",
  toilets:    "#2b3b45",
  seating:    "#3d2f3c",
  smoking:    "#2a3a29",
  entrance:   "#454229",
};
const BOOTH_COLOR = "#5a2f4c";

interface BlockStyle { top: string; left: string; right: string; height: number; }

const BLOCKS: Record<Exclude<Fixture, "wall" | "booth">, BlockStyle> = {
  decks:   { top: "#2c2c36", left: "#1b1b22", right: "#24242c", height: 16 },
  speaker: { top: "#24242a", left: "#111115", right: "#18181d", height: 46 },
  counter: { top: "#7a5638", left: "#4a3220", right: "#5a3e28", height: 18 },
};
const WALL: Omit<BlockStyle, "height"> = { top: "#4b4660", left: "#2c2940", right: "#37334d" };

export function venueBounds(v: Venue): Bounds {
  return {
    minX: -v.height * (TILE_W / 2),
    maxX: v.width * (TILE_W / 2),
    minY: -BACK_WALL_H,
    maxY: (v.width + v.height) * (TILE_H / 2),
  };
}

// The floor and walls never move, so they're drawn once into an offscreen
// canvas and copied each frame. The program desktop has no GPU; a software
// canvas can't afford ~1,200 tile paths every frame.
export function buildStaticLayer(v: Venue, scale: number): HTMLCanvasElement {
  const b = venueBounds(v);
  const layer = document.createElement("canvas");
  layer.width = Math.ceil((b.maxX - b.minX) * scale);
  layer.height = Math.ceil((b.maxY - b.minY) * scale);
  const ctx = layer.getContext("2d")!;
  ctx.setTransform(scale, 0, 0, scale, -b.minX * scale, -b.minY * scale);

  for (let y = 0; y < v.height; y++) {
    for (let x = 0; x < v.width; x++) {
      const zone = v.zoneAt[y]![x];
      const fixture = v.fixtureAt[y]![x];
      const base = zone ? ZONE_COLORS[zone] : fixture === "booth" ? BOOTH_COLOR : null;
      if (!base) continue;
      const pts = tileDiamond(x, y, ORIGIN);
      fillPolygon(ctx, pts, base, "rgba(0,0,0,0.25)", 0.5);
      // A faint checker, like the home floor, so distances read at a glance.
      if ((x + y) % 2 === 0) fillPolygon(ctx, pts, "rgba(255,255,255,0.035)", "rgba(0,0,0,0)", 0);
    }
  }

  // Walls back to front so nearer blocks overlap farther ones.
  const walls: Point[] = [];
  for (let y = 0; y < v.height; y++) {
    for (let x = 0; x < v.width; x++) if (v.fixtureAt[y]![x] === "wall") walls.push({ x, y });
  }
  walls.sort((p, q) => p.x + p.y - (q.x + q.y));
  for (const w of walls) {
    const height = w.x === 0 || w.y === 0 ? BACK_WALL_H : LOW_WALL_H;
    drawBlock(ctx, w.x, w.y, { ...WALL, height });
  }
  return layer;
}

// Decks, speakers and the bar counter can stand in front of people, so they
// join the per-frame depth sort instead of the static layer.
export function fixtureDrawables(ctx: CanvasRenderingContext2D, v: Venue): Drawable[] {
  const list: Drawable[] = [];
  for (let y = 0; y < v.height; y++) {
    for (let x = 0; x < v.width; x++) {
      const f = v.fixtureAt[y]![x];
      if (f === "decks" || f === "speaker" || f === "counter") {
        const style = BLOCKS[f];
        list.push({ depth: x + y, draw: () => drawBlock(ctx, x, y, style) });
      }
    }
  }
  return list;
}

// A person standing on tile (x, y): shadow, sprite and a name tag above the
// head (below the feet would hide behind the decks). Same proportions as the
// World view.
export function drawPerson(
  ctx: CanvasRenderingContext2D, img: HTMLImageElement,
  x: number, y: number, bob: number, name: string,
): void {
  const at = spriteAnchor(x, y, ORIGIN);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(at.sx, at.sy - 2, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(img, at.sx - 32, at.sy - 110 + bob, 64, 120);
  ctx.restore();
  drawNameTag(ctx, at.sx, at.sy - 116 + bob, name);
}

// An iso box on one tile: left face, right face, then the lid.
function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, s: BlockStyle): void {
  const [top, right, bottom, left] = tileDiamond(x, y, ORIGIN) as [Point, Point, Point, Point];
  const up = (p: Point): Point => ({ x: p.x, y: p.y - s.height });
  const edge = "rgba(0,0,0,0.3)";
  fillPolygon(ctx, [left, bottom, up(bottom), up(left)], s.left, edge, 0.5);
  fillPolygon(ctx, [bottom, right, up(right), up(bottom)], s.right, edge, 0.5);
  fillPolygon(ctx, [up(top), up(right), up(bottom), up(left)], s.top, edge, 0.5);
}
