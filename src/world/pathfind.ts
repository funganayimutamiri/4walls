// A* on the home grid with diagonal movement allowed.

import { FURNITURE } from "../catalog";
import type { Home, PlacedFurniture } from "../types";

export type BlockedMap = boolean[][]; // [y][x]
export interface Tile { x: number; y: number; }

const NEIGHBORS: [number, number][] = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
];

export function buildBlocked(home: Home, ignoreId: string | null = null): BlockedMap {
  const grid: BlockedMap = Array.from({ length: home.height }, () =>
    Array.from({ length: home.width }, () => false));

  for (const it of home.items) {
    if (ignoreId && it.id === ignoreId) continue;
    if (it.kind === "rug") continue; // rugs are walkable
    const dims = effSize(it);
    for (let dy = 0; dy < dims.h; dy++) {
      for (let dx = 0; dx < dims.w; dx++) {
        const x = it.x + dx, y = it.y + dy;
        if (x >= 0 && y >= 0 && x < home.width && y < home.height) {
          grid[y]![x] = true;
        }
      }
    }
  }
  return grid;
}

export function effSize(it: PlacedFurniture): { w: number; h: number } {
  const def = FURNITURE[it.kind];
  return it.rotation === 90 || it.rotation === 270
    ? { w: def.size.h, h: def.size.w }
    : { w: def.size.w, h: def.size.h };
}

export function isBlocked(grid: BlockedMap, x: number, y: number): boolean {
  if (y < 0 || y >= grid.length) return true;
  const row = grid[y]!;
  if (x < 0 || x >= row.length) return true;
  return row[x] === true;
}

function heuristic(a: Tile, b: Tile): number {
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
  return Math.max(dx, dy) + 0.4 * Math.min(dx, dy); // octile
}

interface AStarNode { t: Tile; g: number; f: number; parent: string | null; }

export function aStar(grid: BlockedMap, start: Tile, goal: Tile): Tile[] | null {
  if (start.x === goal.x && start.y === goal.y) return [start];
  if (isBlocked(grid, goal.x, goal.y)) return null;

  const key = (t: Tile): string => `${t.x},${t.y}`;
  const all = new Map<string, AStarNode>();
  const open = new Map<string, AStarNode>();
  const closed = new Set<string>();

  const startNode: AStarNode = { t: start, g: 0, f: heuristic(start, goal), parent: null };
  all.set(key(start), startNode);
  open.set(key(start), startNode);

  while (open.size > 0) {
    // Pick lowest f-score.
    let bestKey = "", bestF = Infinity;
    for (const [k, node] of open) if (node.f < bestF) { bestF = node.f; bestKey = k; }
    const cur = open.get(bestKey)!;
    open.delete(bestKey);
    closed.add(bestKey);

    if (cur.t.x === goal.x && cur.t.y === goal.y) {
      const path: Tile[] = [];
      let k: string | null = bestKey;
      while (k !== null) {
        const node: AStarNode = all.get(k)!;
        path.push(node.t);
        k = node.parent;
      }
      return path.reverse();
    }

    for (const [dx, dy] of NEIGHBORS) {
      const nx = cur.t.x + dx, ny = cur.t.y + dy;
      if (isBlocked(grid, nx, ny)) continue;
      // Block diagonal corner-cutting through walls.
      if (dx !== 0 && dy !== 0) {
        if (isBlocked(grid, cur.t.x + dx, cur.t.y) || isBlocked(grid, cur.t.x, cur.t.y + dy)) continue;
      }
      const nk = `${nx},${ny}`;
      if (closed.has(nk)) continue;
      const stepCost = (dx !== 0 && dy !== 0) ? 1.4 : 1;
      const g = cur.g + stepCost;
      const existing = open.get(nk);
      if (!existing || g < existing.g) {
        const node: AStarNode = {
          t: { x: nx, y: ny }, g,
          f: g + heuristic({ x: nx, y: ny }, goal),
          parent: bestKey,
        };
        all.set(nk, node);
        open.set(nk, node);
      }
    }
  }
  return null;
}

// Find a walkable tile next to a furniture item, reachable from start.
export function adjacentTileTo(grid: BlockedMap, item: PlacedFurniture, start: Tile): Tile | null {
  const dims = effSize(item);
  const candidates: Tile[] = [];
  for (let dx = -1; dx <= dims.w; dx++) {
    candidates.push({ x: item.x + dx, y: item.y - 1 });
    candidates.push({ x: item.x + dx, y: item.y + dims.h });
  }
  for (let dy = 0; dy < dims.h; dy++) {
    candidates.push({ x: item.x - 1, y: item.y + dy });
    candidates.push({ x: item.x + dims.w, y: item.y + dy });
  }
  candidates.sort((a, b) => heuristic(a, start) - heuristic(b, start));
  for (const c of candidates) {
    if (isBlocked(grid, c.x, c.y)) continue;
    if (aStar(grid, start, c)) return c;
  }
  return null;
}
