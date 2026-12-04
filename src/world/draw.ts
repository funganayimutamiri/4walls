// Canvas drawing helpers shared by the home World view and the Club view.

import type { Facing } from "../types";

export interface Point { x: number; y: number; }

// Anything drawn in iso order. depth = x + y of its tile (plus a nudge);
// things further back (smaller depth) draw first.
export interface Drawable { depth: number; draw: () => void; }

export function drawDepthSorted(list: Drawable[]): void {
  list.sort((a, b) => a.depth - b.depth);
  for (const d of list) d.draw();
}

// Fills and outlines a closed polygon: tile diamonds, wall quads, block faces.
export function fillPolygon(
  ctx: CanvasRenderingContext2D, pts: Point[],
  fill: string, stroke: string, lineWidth: number,
): void {
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function drawWallQuad(ctx: CanvasRenderingContext2D, pts: Point[], color: string): void {
  fillPolygon(ctx, pts, color, "rgba(0,0,0,0.15)", 1);
}

export function drawThoughtBubble(ctx: CanvasRenderingContext2D, x: number, y: number, emoji: string): void {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - 12, y + 8, 3, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = "16px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";
  ctx.fillText(emoji, x, y + 1);
  ctx.restore();
}

// Dark pill with a white name, centred on x with its baseline at y.
export function drawNameTag(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): void {
  ctx.save();
  ctx.font = "bold 11px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  const w = ctx.measureText(text).width + 10;
  ctx.fillRect(x - w / 2, y - 11, w, 14);
  ctx.fillStyle = "white";
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function facingFrom(dx: number, dy: number, fallback: Facing): Facing {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "e" : "w";
  return dy > 0 ? "s" : "n";
}
