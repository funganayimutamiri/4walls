// Camera for the club view. Pure maths with no DOM, so it's unit tested.
// World coordinates are iso pixels at zoom 1 with tile (0,0)'s top corner at
// the origin. The camera holds the world point shown at the centre of the
// view; views are measured in CSS pixels.

export interface Camera { x: number; y: number; zoom: number; }
export interface Bounds { minX: number; minY: number; maxX: number; maxY: number; }
export interface View { w: number; h: number; }

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2;

export function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

export function fitCamera(b: Bounds, v: View): Camera {
  const zoom = clampZoom(0.95 * Math.min(v.w / (b.maxX - b.minX), v.h / (b.maxY - b.minY)));
  return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2, zoom };
}

export function worldToScreen(c: Camera, v: View, wx: number, wy: number): { x: number; y: number } {
  return { x: (wx - c.x) * c.zoom + v.w / 2, y: (wy - c.y) * c.zoom + v.h / 2 };
}

export function screenToWorld(c: Camera, v: View, sx: number, sy: number): { x: number; y: number } {
  return { x: (sx - v.w / 2) / c.zoom + c.x, y: (sy - v.h / 2) / c.zoom + c.y };
}

// Zoom by `factor`, keeping the world point under screen point (sx, sy) still.
export function zoomAt(c: Camera, v: View, factor: number, sx: number, sy: number, b: Bounds): Camera {
  const zoom = clampZoom(c.zoom * factor);
  const p = screenToWorld(c, v, sx, sy);
  return clampToBounds({ x: p.x - (sx - v.w / 2) / zoom, y: p.y - (sy - v.h / 2) / zoom, zoom }, b);
}

// Drag by a screen-space delta: the world moves with the pointer.
export function panBy(c: Camera, dx: number, dy: number, b: Bounds): Camera {
  return clampToBounds({ x: c.x - dx / c.zoom, y: c.y - dy / c.zoom, zoom: c.zoom }, b);
}

// Keeps the view centre over the venue so it can't be dragged off-screen.
export function clampToBounds(c: Camera, b: Bounds): Camera {
  return {
    x: Math.max(b.minX, Math.min(b.maxX, c.x)),
    y: Math.max(b.minY, Math.min(b.maxY, c.y)),
    zoom: c.zoom,
  };
}
