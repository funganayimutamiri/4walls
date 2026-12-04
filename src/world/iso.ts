// Isometric tile projection. Tiles are diamond-shaped, 2:1 aspect.

export const TILE_W = 64;
export const TILE_H = 32;

export interface IsoOrigin {
  ox: number; // screen x of tile (0,0)'s top corner
  oy: number; // screen y of tile (0,0)'s top corner
}

export interface Pt { sx: number; sy: number; }

export function tileToScreen(x: number, y: number, o: IsoOrigin): Pt {
  return {
    sx: o.ox + (x - y) * (TILE_W / 2),
    sy: o.oy + (x + y) * (TILE_H / 2),
  };
}

export function screenToTile(sx: number, sy: number, o: IsoOrigin): { x: number; y: number } {
  const dx = sx - o.ox;
  const dy = sy - o.oy;
  const x = (dx / (TILE_W / 2) + dy / (TILE_H / 2)) / 2;
  const y = (dy / (TILE_H / 2) - dx / (TILE_W / 2)) / 2;
  return { x: Math.floor(x), y: Math.floor(y) };
}

// Origin that centres the home in the canvas.
export function defaultOrigin(canvasW: number, canvasH: number, gridW: number, gridH: number): IsoOrigin {
  const totalW = (gridW + gridH) * (TILE_W / 2);
  const totalH = (gridW + gridH) * (TILE_H / 2);
  return {
    ox: Math.floor((canvasW - totalW) / 2 + gridH * (TILE_W / 2)),
    oy: Math.floor((canvasH - totalH) / 2 + 12),
  };
}

export function tileDiamond(x: number, y: number, o: IsoOrigin): { x: number; y: number }[] {
  const top = tileToScreen(x, y, o);
  return [
    { x: top.sx, y: top.sy },
    { x: top.sx + TILE_W / 2, y: top.sy + TILE_H / 2 },
    { x: top.sx, y: top.sy + TILE_H },
    { x: top.sx - TILE_W / 2, y: top.sy + TILE_H / 2 },
  ];
}

// Sprites are anchored at the bottom-centre of their tile footprint.
export function spriteAnchor(x: number, y: number, o: IsoOrigin): Pt {
  const top = tileToScreen(x, y, o);
  return { sx: top.sx, sy: top.sy + TILE_H };
}
