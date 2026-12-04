import { describe, expect, it } from "vitest";
import {
  MAX_ZOOM, MIN_ZOOM, clampToBounds, fitCamera, panBy, screenToWorld, worldToScreen, zoomAt,
  type Bounds, type View,
} from "./camera";

const B: Bounds = { minX: -960, minY: -56, maxX: 1280, maxY: 1120 };
const V: View = { w: 1000, h: 600 };

describe("camera", () => {
  it("fit centres the bounds and shows all of them", () => {
    const c = fitCamera(B, V);
    expect(c.x).toBeCloseTo((B.minX + B.maxX) / 2);
    expect(c.y).toBeCloseTo((B.minY + B.maxY) / 2);
    for (const [wx, wy] of [[B.minX, B.minY], [B.maxX, B.maxY]] as const) {
      const p = worldToScreen(c, V, wx, wy);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(V.w);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(V.h);
    }
  });

  it("fit never zooms out past the minimum", () => {
    expect(fitCamera(B, { w: 50, h: 50 }).zoom).toBe(MIN_ZOOM);
  });

  it("screenToWorld undoes worldToScreen", () => {
    const c = { x: 120, y: 340, zoom: 0.8 };
    const p = worldToScreen(c, V, 55, -20);
    const w = screenToWorld(c, V, p.x, p.y);
    expect(w.x).toBeCloseTo(55);
    expect(w.y).toBeCloseTo(-20);
  });

  it("zoomAt keeps the point under the cursor still", () => {
    const c = { x: 160, y: 532, zoom: 0.5 };
    const before = screenToWorld(c, V, 700, 200);
    const z = zoomAt(c, V, 1.5, 700, 200, B);
    expect(z.zoom).toBeCloseTo(0.75);
    const after = screenToWorld(z, V, 700, 200);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it("zoomAt clamps the zoom", () => {
    const c = { x: 160, y: 532, zoom: 1 };
    expect(zoomAt(c, V, 100, 500, 300, B).zoom).toBe(MAX_ZOOM);
    expect(zoomAt(c, V, 0.001, 500, 300, B).zoom).toBe(MIN_ZOOM);
  });

  it("panBy moves the world with the pointer", () => {
    const c = { x: 160, y: 532, zoom: 0.5 };
    const grabbed = screenToWorld(c, V, 100, 100);
    const p = panBy(c, 30, 10, B);
    const now = worldToScreen(p, V, grabbed.x, grabbed.y);
    expect(now.x).toBeCloseTo(130);
    expect(now.y).toBeCloseTo(110);
  });

  it("keeps the view centre over the venue", () => {
    const c = clampToBounds({ x: 99_999, y: -99_999, zoom: 1 }, B);
    expect(c.x).toBe(B.maxX);
    expect(c.y).toBe(B.minY);
  });
});
