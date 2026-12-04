import { FURNITURE } from "../catalog";
import { h } from "../dom";
import { advanceHour } from "../sim";
import { spriteSvg } from "../sprites";
import {
  addLog, addMemory, adjustBoth, getState, id as newId, update,
} from "../state";
import type {
  FurnitureKind, PlacedFurniture, Rotation, RoomTheme,
} from "../types";

type Mode = "place" | "use" | "remove";

interface CarryFromPalette {
  source: "palette";
  kind: FurnitureKind;
  rotation: Rotation;
}
interface CarryExisting {
  source: "grid";
  itemId: string;
  kind: FurnitureKind;
  rotation: Rotation;
  origin: { x: number; y: number; rotation: Rotation };
}
type Carry = CarryFromPalette | CarryExisting;

let mode: Mode = "use";
let carry: Carry | null = null;
let ghost: { x: number; y: number; valid: boolean } | null = null;

const THEMES: RoomTheme[] = ["modern", "cozy", "minimalist", "luxury"];
const THEME_BG: Record<RoomTheme, string> = {
  modern:     "repeating-conic-gradient(#eef2f7 0 25%, #dbe3ee 0 50%)",
  cozy:       "repeating-conic-gradient(#f4ede0 0 25%, #ece1cf 0 50%)",
  minimalist: "repeating-conic-gradient(#fafafa 0 25%, #efefef 0 50%)",
  luxury:     "repeating-conic-gradient(#2d2535 0 25%, #38304a 0 50%)",
};

function isRotated(r: Rotation): boolean { return r === 90 || r === 270; }
function effSize(kind: FurnitureKind, r: Rotation): { w: number; h: number } {
  const def = FURNITURE[kind];
  return isRotated(r)
    ? { w: def.size.h, h: def.size.w }
    : { w: def.size.w, h: def.size.h };
}

function nextRotation(r: Rotation): Rotation {
  return ((r + 90) % 360) as Rotation;
}

// Module-level keyboard listener wired once.
let keyHandlerBound = false;
function bindKeys(): void {
  if (keyHandlerBound) return;
  keyHandlerBound = true;
  window.addEventListener("keydown", (e) => {
    if (!carry) return;
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      carry = { ...carry, rotation: nextRotation(carry.rotation) } as Carry;
      // Re-validate ghost against the new footprint.
      if (ghost) ghost = computeGhost(ghost.x, ghost.y);
      update(() => { /* trigger re-render */ });
    } else if (e.key === "Escape") {
      cancelCarry();
      update(() => { /* trigger re-render */ });
    }
  });
}

export function renderHomeView(root: HTMLElement): void {
  bindKeys();
  const s = getState();

  root.appendChild(
    h("div", { class: "panel col" }, [
      h("div", { class: "row" }, [
        h("h2", { class: "h1 grow" }, ["Home"]),
        h("div", { class: "row" }, [
          h("span", { class: "muted" }, ["Theme:"]),
          ...THEMES.map((t) =>
            h("button", {
              class: "chip",
              "aria-pressed": s.home.theme === t,
              onclick: () => update((d) => { d.home.theme = t; }),
            }, [t]),
          ),
        ]),
      ]),
      h("p", { class: "muted" }, [
        "In ", h("b", {}, ["Place"]), " mode, click a palette item or an existing piece to ",
        h("b", {}, ["pick it up"]), ", then move your cursor over the floor and click to drop. ",
        "Press ", h("b", {}, ["R"]), " to rotate while carrying, ", h("b", {}, ["Esc"]), " to cancel. ",
        "Use ", h("b", {}, ["Use"]), " to apply effects (1h), ", h("b", {}, ["Remove"]), " to sell at 50%.",
      ]),
      h("div", { class: "row" }, [
        modeButton("place", "Place / Move"),
        modeButton("use", "Use"),
        modeButton("remove", "Remove"),
        carry
          ? h("button", { class: "primary", onclick: () => { rotateCarry(); update(() => {}); } },
              [`Rotate (R) · ${carry.rotation}°`])
          : "",
        carry
          ? h("button", { class: "ghost", onclick: () => { cancelCarry(); update(() => {}); } }, ["Cancel"])
          : "",
      ]),
      h("div", { class: "home-wrap" }, [
        renderGrid(),
        renderPalette(),
      ]),
    ]),
  );
}

function modeButton(m: Mode, label: string): HTMLElement {
  return h("button", {
    "aria-pressed": mode === m,
    onclick: () => {
      mode = m;
      if (m !== "place") cancelCarry();
      update(() => { /* re-render */ });
    },
  }, [label]);
}

function renderGrid(): HTMLElement {
  const s = getState();
  const cellW = 100 / s.home.width;
  const cellH = 100 / s.home.height;

  const wrap = h("div", {
    class: `home-canvas ${carry ? "carrying" : ""}`,
    style: `background: ${THEME_BG[s.home.theme]}; background-size: ${cellW * 2}% ${cellH * 2}%;`,
    onmousemove: (e: Event) => onPointerMove(e as MouseEvent, wrap),
    onmouseleave: () => { ghost = null; refreshGhost(); },
    onclick: (e: Event) => {
      if (!carry) return;
      const rect = wrap.getBoundingClientRect();
      const me = e as MouseEvent;
      const cx = Math.floor(((me.clientX - rect.left) / rect.width) * s.home.width);
      const cy = Math.floor(((me.clientY - rect.top) / rect.height) * s.home.height);
      tryDrop(cx, cy);
    },
  }, []);

  for (const item of s.home.items) {
    wrap.appendChild(renderPlacedItem(item, cellW, cellH));
  }

  if (carry && ghost) {
    wrap.appendChild(renderGhost(carry, ghost, cellW, cellH));
  }

  if (carry) {
    wrap.appendChild(
      h("div", { class: "carry-hint" }, [
        `Carrying ${FURNITURE[carry.kind].label} · click to place · R to rotate · Esc to cancel`,
      ]),
    );
  }

  return wrap;
}

function renderPlacedItem(item: PlacedFurniture, cellW: number, cellH: number): HTMLElement {
  const s = getState();
  const def = FURNITURE[item.kind];
  const size = effSize(item.kind, item.rotation);
  const dragging = carry?.source === "grid" && carry.itemId === item.id;

  return h("div", {
    class: `home-cell ${dragging ? "dragging" : ""}`,
    title: `${def.label} (${item.rotation}°)`,
    style: [
      `left:${item.x * cellW}%`,
      `top:${item.y * cellH}%`,
      `width:${size.w * cellW}%`,
      `height:${size.h * cellH}%`,
    ].join(";"),
    onclick: (e: Event) => {
      e.stopPropagation();
      if (mode === "use") { useItem(item.id); return; }
      if (mode === "remove") { removeItem(item.id); return; }
      if (mode === "place" && !carry) { pickUpExisting(item); refreshAll(); return; }
    },
    html: rotatedSpriteHtml(item.kind, item.rotation, s.home.theme),
  }, []);
}

function renderGhost(c: Carry, g: NonNullable<typeof ghost>, cellW: number, cellH: number): HTMLElement {
  const s = getState();
  const size = effSize(c.kind, c.rotation);
  return h("div", {
    class: `home-cell ghost ${g.valid ? "" : "invalid"}`,
    style: [
      `left:${g.x * cellW}%`,
      `top:${g.y * cellH}%`,
      `width:${size.w * cellW}%`,
      `height:${size.h * cellH}%`,
    ].join(";"),
    html: rotatedSpriteHtml(c.kind, c.rotation, s.home.theme),
  }, []);
}

// Renders the sprite inside a rotation-aware wrapper. The OUTER cell is sized
// to the rotated bounding box (e.g. a 2×1 sofa rotated 90° has a 1×2 outer
// box). The INNER element is sized to the natural footprint (2×1 in sprite
// space) and rotated 90° so it visually fits the outer box.
function rotatedSpriteHtml(kind: FurnitureKind, rotation: Rotation, theme: RoomTheme): string {
  const inner = spriteSvg(kind, theme);
  const def = FURNITURE[kind];
  // Inner % dimensions relative to the outer cell.
  let innerW = 100, innerH = 100;
  if (isRotated(rotation) && def.size.w !== def.size.h) {
    innerW = (def.size.w / def.size.h) * 100;
    innerH = (def.size.h / def.size.w) * 100;
  }
  return `<div style="position:relative;width:100%;height:100%;">
    <div style="position:absolute;left:50%;top:50%;
                width:${innerW}%;height:${innerH}%;
                transform:translate(-50%,-50%) rotate(${rotation}deg);
                transform-origin:center center;">
      ${inner}
    </div>
  </div>`;
}

function renderPalette(): HTMLElement {
  const s = getState();
  const items = s.unlockedFurniture.map((kind) => FURNITURE[kind]);
  return h("div", { class: "palette" }, [
    h("div", { class: "h3" }, [`Money: £${s.money}`]),
    ...items.map((def) =>
      h("button", {
        class: "item",
        "aria-pressed": carry?.source === "palette" && carry.kind === def.kind,
        disabled: s.money < def.price,
        onclick: () => {
          pickUpFromPalette(def.kind);
          refreshAll();
        },
      }, [
        spriteThumb(def.kind, s.home.theme),
        h("span", { class: "meta" }, [
          h("b", {}, [def.label]),
          h("span", {}, [`£${def.price} · ${def.size.w}×${def.size.h}`]),
        ]),
      ]),
    ),
  ]);
}

function spriteThumb(kind: FurnitureKind, theme: RoomTheme): HTMLElement {
  const el = h("span", { class: "thumb" }, []);
  el.innerHTML = spriteSvg(kind, theme);
  return el;
}

// ---- carry mechanics ----

function pickUpFromPalette(kind: FurnitureKind): void {
  const s = getState();
  if (s.money < FURNITURE[kind].price) {
    update((d) => addLog(d, `Need £${FURNITURE[kind].price} for ${FURNITURE[kind].label}.`, "warn"));
    return;
  }
  carry = { source: "palette", kind, rotation: 0 };
  ghost = null;
  mode = "place";
}

function pickUpExisting(item: PlacedFurniture): void {
  carry = {
    source: "grid",
    itemId: item.id,
    kind: item.kind,
    rotation: item.rotation,
    origin: { x: item.x, y: item.y, rotation: item.rotation },
  };
  ghost = null;
}

function rotateCarry(): void {
  if (!carry) return;
  carry = { ...carry, rotation: nextRotation(carry.rotation) } as Carry;
  if (ghost) ghost = computeGhost(ghost.x, ghost.y);
}

function cancelCarry(): void {
  carry = null;
  ghost = null;
}

function onPointerMove(e: MouseEvent, wrap: HTMLElement): void {
  if (!carry) return;
  const s = getState();
  const r = wrap.getBoundingClientRect();
  const cx = Math.floor(((e.clientX - r.left) / r.width) * s.home.width);
  const cy = Math.floor(((e.clientY - r.top) / r.height) * s.home.height);
  const next = computeGhost(cx, cy);
  if (!ghost || ghost.x !== next.x || ghost.y !== next.y || ghost.valid !== next.valid) {
    ghost = next;
    refreshGhost();
  }
}

function computeGhost(x: number, y: number): { x: number; y: number; valid: boolean } {
  if (!carry) return { x, y, valid: false };
  const s = getState();
  const size = effSize(carry.kind, carry.rotation);
  const inBounds = x >= 0 && y >= 0 && x + size.w <= s.home.width && y + size.h <= s.home.height;
  const ignoreId = carry.source === "grid" ? carry.itemId : null;
  const collides = inBounds && hasCollision(s.home.items, size, x, y, ignoreId);
  return { x, y, valid: inBounds && !collides };
}

function hasCollision(
  items: PlacedFurniture[], size: { w: number; h: number }, x: number, y: number, ignoreId: string | null,
): boolean {
  for (const it of items) {
    if (it.id === ignoreId) continue;
    const otherSize = effSize(it.kind, it.rotation);
    const overlapX = x < it.x + otherSize.w && x + size.w > it.x;
    const overlapY = y < it.y + otherSize.h && y + size.h > it.y;
    if (overlapX && overlapY) return true;
  }
  return false;
}

function tryDrop(x: number, y: number): void {
  if (!carry) return;
  const c = carry;
  const placement = computeGhost(x, y);
  if (!placement.valid) {
    update((d) => addLog(d, "Can't place there.", "warn"));
    return;
  }

  if (c.source === "palette") {
    update((s) => {
      const def = FURNITURE[c.kind];
      if (s.money < def.price) { addLog(s, `Need £${def.price}.`, "warn"); return; }
      s.money -= def.price;
      s.home.items.push({ id: newId(), kind: c.kind, x, y, rotation: c.rotation });
      addLog(s, `Placed ${def.label} (-£${def.price}).`, "money");
      addMemory(s, `Bought a ${def.label}`, "purchase");
    });
  } else {
    update((s) => {
      const it = s.home.items.find((i) => i.id === c.itemId);
      if (!it) return;
      it.x = x; it.y = y; it.rotation = c.rotation;
      addLog(s, `Moved the ${FURNITURE[it.kind].label}.`);
    });
  }
  carry = null;
  ghost = null;
}

function useItem(itemId: string): void {
  update((s) => {
    const it = s.home.items.find((x) => x.id === itemId);
    if (!it) return;
    const def = FURNITURE[it.kind];
    if (def.effect) adjustBoth(s, def.effect);
    addLog(s, `Used the ${def.label}.`);
  });
  advanceHour();
}

function removeItem(itemId: string): void {
  update((s) => {
    const idx = s.home.items.findIndex((x) => x.id === itemId);
    if (idx < 0) return;
    const def = FURNITURE[s.home.items[idx]!.kind];
    s.money += Math.floor(def.price * 0.5);
    s.home.items.splice(idx, 1);
    addLog(s, `Sold the ${def.label} (+£${Math.floor(def.price * 0.5)}).`, "money");
  });
}

// ---- partial refreshes ----
// `update(() => {})` triggers a full state-bus re-render. For fine-grained
// changes (mouse-following ghost, mode toggle) we rebuild only the home view.

function refreshGhost(): void {
  // Cheap path: re-render just the home canvas in place.
  const view = document.getElementById("view");
  if (!view) return;
  const old = view.querySelector(".home-canvas");
  if (!old || !old.parentElement) return;
  const fresh = renderGrid();
  old.replaceWith(fresh);
}

function refreshAll(): void {
  // Force a full re-render so palette aria-pressed and mode buttons update.
  update(() => { /* no-op */ });
}
