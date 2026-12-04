// The Club tab: the venue on the iso engine with camera pan and zoom, and
// the player's avatar in the DJ booth. The crowd sim plugs in here next.
//
// main.ts rebuilds the whole app on every GameState update, so everything that
// must survive a rebuild (camera, static layer, the rAF loop) lives at module
// scope, the way views/world.ts does it. The home clock is suspended while
// this tab is open (see sim.ts), so rebuilds here are rare anyway.

import { h } from "../dom";
import { getState } from "../state";
import { characterCacheKey, characterSprite } from "../world/character-sprite";
import { drawDepthSorted, type Drawable } from "../world/draw";
import { getSprite } from "../world/sprite-cache";
import { fitCamera, panBy, zoomAt, type Camera, type View } from "./camera";
import {
  ZONE_COLORS, buildStaticLayer, drawPerson, fixtureDrawables, venueBounds,
} from "./render";
import { presetVenue, type ZoneId } from "./sim/venue";

const venue = presetVenue();
const bounds = venueBounds(venue);

// The DJ nods along at a typical amapiano tempo until real sets arrive.
const IDLE_BPM = 112;
// Cap the static layer's resolution: at zoom 2 on a retina screen it would
// otherwise be ~175 MB. Zoomed right in, the flat floor just softens slightly.
const MAX_LAYER_SCALE = 1.5;
const BG = "#15121c";

let canvas: HTMLCanvasElement | null = null;
let rafId = 0;
let camera: Camera | null = null;            // null until a frame knows the view size
let layer: HTMLCanvasElement | null = null;  // static floor + walls
let layerTimer = 0;
let drag: { x: number; y: number } | null = null;
let djImg: HTMLImageElement | null = null;
let djKey = "";
let ready = false;                           // DJ sprite decoded

// ---------- entry ----------

export function renderClubView(root: HTMLElement): void {
  root.appendChild(
    h("div", { class: "panel col" }, [
      header(),
      clubCanvas(),
      legend(),
    ]),
  );
  prewarm();
  startLoop();
}

function header(): HTMLElement {
  return h("div", { class: "row" }, [
    h("h2", { class: "h1 grow" }, ["Club"]),
    h("span", { class: "muted" }, ["Home clock paused while you're at the club"]),
    h("div", { class: "row" }, [
      h("button", { title: "Zoom out", onclick: () => zoomCentre(1 / 1.25) }, ["−"]),
      h("button", { title: "Zoom in", onclick: () => zoomCentre(1.25) }, ["+"]),
      h("button", { title: "Show the whole venue", onclick: fit }, ["Fit"]),
    ]),
  ]);
}

function clubCanvas(): HTMLCanvasElement {
  const c = h("canvas", { class: "club-canvas" });
  c.addEventListener("pointerdown", onPointerDown);
  c.addEventListener("pointermove", onPointerMove);
  c.addEventListener("pointerup", onPointerUp);
  c.addEventListener("pointercancel", onPointerUp);
  c.addEventListener("wheel", onWheel, { passive: false });
  if (ready) c.dataset.ready = "1";
  canvas = c;
  publishCamera();
  return c;
}

function legend(): HTMLElement {
  const shown = (Object.keys(venue.zones) as ZoneId[]).filter((id) => id !== "walkway");
  return h("div", { class: "club-legend" },
    shown.map((id) => {
      const z = venue.zones[id];
      return h("span", { class: "club-legend-item" }, [
        h("i", { style: `background:${ZONE_COLORS[id]}` }, []),
        `${z.label} · holds ${z.capacity}`,
      ]);
    }),
  );
}

// ---------- sprites ----------

// Decode the DJ's sprite before drawing it so it never flashes blank. Re-runs
// when the player's look changes in the Avatars tab.
function prewarm(): void {
  const a = getState().player.appearance;
  const key = characterCacheKey(a, "s", false);
  if (key === djKey) return;
  djKey = key;
  ready = false;
  canvas?.removeAttribute("data-ready");
  const img = getSprite(key, characterSprite(a, "s", false));
  img.decode()
    .catch((err: unknown) => console.error("Club: DJ sprite failed to decode", err))
    .finally(() => {
      if (djKey !== key) return;
      djImg = img;
      ready = true;
      if (canvas) canvas.dataset.ready = "1";
    });
}

// ---------- loop ----------

function startLoop(): void {
  if (rafId) return;
  rafId = requestAnimationFrame(frame);
}

function frame(ts: number): void {
  if (!canvas || !canvas.isConnected) { rafId = 0; return; }
  draw(canvas, ts);
  rafId = requestAnimationFrame(frame);
}

function draw(c: HTMLCanvasElement, ts: number): void {
  const ctx = c.getContext("2d");
  const v = view(c);
  if (!ctx || v.w === 0 || v.h === 0) return;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(v.w * dpr), hh = Math.round(v.h * dpr);
  if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
  if (!camera) { camera = fitCamera(bounds, v); publishCamera(); }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, c.width, c.height);

  const z = camera.zoom * dpr;
  ctx.setTransform(z, 0, 0, z, dpr * v.w / 2 - camera.x * z, dpr * v.h / 2 - camera.y * z);

  if (!layer) layer = buildStaticLayer(venue, Math.min(MAX_LAYER_SCALE, z));
  ctx.drawImage(layer, bounds.minX, bounds.minY, bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);

  const list: Drawable[] = fixtureDrawables(ctx, venue);
  if (ready && djImg) {
    const img = djImg;
    const { x, y } = venue.djSpot;
    const nod = Math.sin((ts / 1000) * (IDLE_BPM / 60) * Math.PI * 2) * 1.5;
    list.push({
      depth: x + y + 0.6,
      draw: () => drawPerson(ctx, img, x, y, nod, getState().player.name),
    });
  }
  drawDepthSorted(list);
}

function view(c: HTMLCanvasElement): View {
  return { w: c.clientWidth, h: c.clientHeight };
}

// ---------- camera input ----------

function onPointerDown(e: PointerEvent): void {
  if (!canvas) return;
  drag = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add("dragging");
}

function onPointerMove(e: PointerEvent): void {
  if (!drag || !camera) return;
  camera = panBy(camera, e.clientX - drag.x, e.clientY - drag.y, bounds);
  drag = { x: e.clientX, y: e.clientY };
  publishCamera();
}

function onPointerUp(): void {
  drag = null;
  canvas?.classList.remove("dragging");
}

function onWheel(e: WheelEvent): void {
  if (!canvas || !camera) return;
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  const factor = Math.exp(-e.deltaY * 0.0015);
  camera = zoomAt(camera, view(canvas), factor, e.clientX - r.left, e.clientY - r.top, bounds);
  afterZoom();
}

function zoomCentre(factor: number): void {
  if (!canvas || !camera) return;
  const v = view(canvas);
  camera = zoomAt(camera, v, factor, v.w / 2, v.h / 2, bounds);
  afterZoom();
}

function fit(): void {
  if (!canvas) return;
  camera = fitCamera(bounds, view(canvas));
  afterZoom();
}

// Rebuild the static layer at the new resolution once zooming stops, not on
// every wheel tick.
function afterZoom(): void {
  publishCamera();
  window.clearTimeout(layerTimer);
  layerTimer = window.setTimeout(() => { layer = null; }, 150);
}

// Mirrors the camera onto the canvas so e2e tests can see pans and zooms.
function publishCamera(): void {
  if (!canvas || !camera) return;
  canvas.dataset.camera = `${camera.x.toFixed(1)},${camera.y.toFixed(1)},${camera.zoom.toFixed(3)}`;
}
