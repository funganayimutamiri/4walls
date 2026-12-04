import { FURNITURE } from "../catalog";
import { h } from "../dom";
import { advanceHour, setSpeed, togglePause } from "../sim";
import { spriteSvg } from "../sprites";
import {
  addLog, adjustBoth, clamp, getState, id as makeId, update,
} from "../state";
import type {
  ActiveAction, Avatar, CharacterPosition, Facing, GameState,
  Moodlet, PlacedFurniture, QueuedAction, SkillKey, SpeedMultiplier, StatKey,
} from "../types";
import { characterCacheKey, characterSprite } from "../world/character-sprite";
import {
  TILE_H, TILE_W, defaultOrigin, spriteAnchor, tileDiamond,
  type IsoOrigin,
} from "../world/iso";
import {
  MOODLET_DEFS, applyMoodlet, globalHour, moodScore, plumbobColor,
} from "../world/moodlets";
import { aStar, adjacentTileTo, buildBlocked, effSize, type Tile } from "../world/pathfind";
import { SKILL_EMOJI, SKILL_LABELS, xpToNext } from "../world/skills";
import { getSprite } from "../world/sprite-cache";
import { VERBS, findVerb, type Verb } from "../world/verbs";

// ---------- runtime state ----------

interface CharRuntime {
  tileX: number;
  tileY: number;
  renderX: number;
  renderY: number;
  facing: Facing;
  path: Tile[];
  active: ActiveAction | null; // currently executing
  emoji: string | null;
}

const MOVE_SPEED = 3.6; // tiles per second
type Controlled = "player" | "partner" | "both";

let runtime: { player: CharRuntime; partner: CharRuntime } | null = null;
let canvas: HTMLCanvasElement | null = null;
let menuEl: HTMLDivElement | null = null;
let menuOpen = false;
let rafId = 0;
let lastTs = 0;
let controlled: Controlled = "player";
let hoverTile: Tile | null = null;
let aiCooldown = 0;

// Tooltip state for hover
let hoverItem: PlacedFurniture | null = null;

// ---------- entry ----------

export function renderWorldView(root: HTMLElement): void {
  const s = getState();
  if (!runtime) initRuntime(s);

  root.appendChild(
    h("div", { class: "panel col" }, [
      worldHeader(s),
      canvasWrap(),
      hudPanel(s),
    ]),
  );

  startLoop();
  if (!menuEl) {
    menuEl = h("div", { class: "verb-menu", style: "display:none" }, []) as HTMLDivElement;
    document.body.appendChild(menuEl);
  }
  // Click anywhere outside the menu closes it.
  document.addEventListener("mousedown", onDocMouseDown);
}

function onDocMouseDown(e: MouseEvent): void {
  if (!menuOpen || !menuEl) return;
  if (menuEl.contains(e.target as Node)) return;
  closeMenu();
}

// ---------- header / chrome ----------

function worldHeader(s: GameState): HTMLElement {
  const h12 = s.time.hour % 12 === 0 ? 12 : s.time.hour % 12;
  const ampm = s.time.hour < 12 ? "AM" : "PM";
  return h("div", { class: "row" }, [
    h("h2", { class: "h1 grow" }, ["World"]),
    h("div", { class: "world-clock" }, [`Day ${s.time.day} · ${h12}:00 ${ampm}`]),
    h("div", { class: "speed-controls" }, [
      speedBtn(0, s),
      speedBtn(1, s),
      speedBtn(2, s),
      speedBtn(3, s),
    ]),
    h("div", { class: "row" }, [
      h("span", { class: "muted" }, ["Drive:"]),
      ctrlBtn("player", s.player.name),
      ctrlBtn("partner", s.partner.name),
      ctrlBtn("both", "Both"),
    ]),
  ]);
}

function speedBtn(sp: 0 | 1 | 2 | 3, s: GameState): HTMLElement {
  const isPaused = sp === 0;
  const active = isPaused ? s.time.paused : (!s.time.paused && s.time.speed === sp);
  const label = isPaused ? "⏸" : `${sp}×`;
  return h("button", {
    "aria-pressed": active,
    title: isPaused ? "Pause" : `${sp}× speed`,
    onclick: () => {
      if (isPaused) {
        togglePause();
      } else {
        if (s.time.paused) togglePause();
        setSpeed(sp);
      }
    },
  }, [label]);
}

function ctrlBtn(c: Controlled, label: string): HTMLElement {
  return h("button", {
    "aria-pressed": controlled === c,
    onclick: () => { controlled = c; update(() => {}); },
  }, [label]);
}

// ---------- canvas ----------

function canvasWrap(): HTMLElement {
  const s = getState();
  const cw = Math.min(960, (s.home.width + s.home.height) * (TILE_W / 2) + 60);
  const ch = (s.home.width + s.home.height) * (TILE_H / 2) + 220;
  const c = h("canvas", {
    width: cw,
    height: ch,
    style: `width:100%; max-width:${cw}px; height:auto; aspect-ratio:${cw}/${ch}; display:block; margin:0 auto; border-radius:12px; cursor:pointer; background: linear-gradient(180deg,#1d2233,#3a3a52);`,
    onclick: (e: Event) => onCanvasClick(e as MouseEvent),
    onmousemove: (e: Event) => onCanvasMove(e as MouseEvent),
    onmouseleave: () => { hoverTile = null; hoverItem = null; },
  }) as HTMLCanvasElement;
  canvas = c;
  return c;
}

// ---------- HUD panel under canvas ----------

function hudPanel(s: GameState): HTMLElement {
  return h("div", { class: "world-hud" }, [
    characterCard("player", s.player, s),
    characterCard("partner", s.partner, s),
  ]);
}

function characterCard(id: "player" | "partner", av: Avatar, s: GameState): HTMLElement {
  const score = moodScore(av);
  const queue = s.queues[id];
  const active = runtime?.[id].active ?? null;
  return h("div", { class: "char-card" }, [
    h("div", { class: "char-card-head" }, [
      h("div", { class: "plumbob-mini", style: `background:${plumbobColor(score)};` }, []),
      h("b", {}, [av.name]),
      h("span", { class: "muted" }, [moodLabel(score)]),
      h("button", {
        class: "ghost",
        title: "Cancel queued actions",
        disabled: queue.length === 0 && !active,
        onclick: () => clearQueue(id),
      }, [`✕ Clear (${queue.length + (active ? 1 : 0)})`]),
    ]),
    needsBars(av),
    h("div", { class: "char-card-row" }, [
      h("div", { class: "skills" }, [
        ...(Object.keys(SKILL_LABELS) as SkillKey[]).map((k) => skillRow(av, k)),
      ]),
      h("div", { class: "moodlets" }, [
        ...(av.moodlets.length === 0
          ? [h("span", { class: "muted" }, ["no moodlets"])]
          : av.moodlets.map((m) => moodletChip(m))),
      ]),
    ]),
    queueRow(id, active, queue, s),
  ]);
}

function needsBars(av: Avatar): HTMLElement {
  const needs: { k: StatKey; label: string; positive: boolean }[] = [
    { k: "energy",    label: "Energy",    positive: true },
    { k: "hunger",    label: "Hunger",    positive: true },
    { k: "bladder",   label: "Bladder",   positive: true },
    { k: "hygiene",   label: "Hygiene",   positive: true },
    { k: "fun",       label: "Fun",       positive: true },
    { k: "social",    label: "Social",    positive: true },
    { k: "happiness", label: "Mood",      positive: true },
    { k: "stress",    label: "Stress",    positive: false },
  ];
  return h("div", { class: "needs-grid" },
    needs.map(({ k, label, positive }) => {
      const v = av.stats[k];
      const critical = positive ? v < 25 : v > 75;
      const cls = `need ${critical ? "critical" : ""} ${k}`;
      return h("div", { class: cls }, [
        h("div", { class: "need-label" }, [label, h("span", {}, [String(Math.round(v))])]),
        h("div", { class: "need-bar" }, [h("span", { style: `width:${v}%` }, [])]),
      ]);
    }),
  );
}

function skillRow(av: Avatar, k: SkillKey): HTMLElement {
  const sk = av.skills[k];
  const next = xpToNext(sk.level);
  const pct = sk.level >= 10 ? 100 : Math.min(100, (sk.xp / next) * 100);
  return h("div", { class: "skill-row" }, [
    h("span", { class: "skill-emoji" }, [SKILL_EMOJI[k]]),
    h("span", { class: "skill-name" }, [SKILL_LABELS[k]]),
    h("span", { class: "skill-level" }, [`Lvl ${sk.level}`]),
    h("div", { class: "skill-bar" }, [h("span", { style: `width:${pct}%` }, [])]),
  ]);
}

function moodletChip(m: Moodlet): HTMLElement {
  const def = MOODLET_DEFS[m.defKey];
  if (!def) return h("span", {}, []);
  return h("span", { class: `moodlet ${def.tone}`, title: `${def.label} · ${def.tone}` }, [
    `${def.emoji} ${def.label}`,
  ]);
}

function queueRow(
  id: "player" | "partner", active: ActiveAction | null,
  queue: QueuedAction[], s: GameState,
): HTMLElement {
  const items: HTMLElement[] = [];
  if (active) items.push(activeChip(id, active, s));
  for (const q of queue) {
    const verb = q.verbKey ? findVerbAny(q.verbKey) : null;
    items.push(h("span", { class: "queue-chip queued" }, [
      verb ? `${verb.emoji} ${verb.label}` : "—",
    ]));
  }
  return h("div", { class: "queue-row" }, items.length === 0
    ? [h("span", { class: "muted" }, ["idle"])]
    : items);
}

function findVerbAny(key: string): Verb | undefined {
  for (const list of Object.values(VERBS)) {
    const found = list.find((v) => v.key === key);
    if (found) return found;
  }
  return undefined;
}

function activeChip(id: "player" | "partner", a: ActiveAction, _s: GameState): HTMLElement {
  const elapsed = performance.now() - a.startedAtMs;
  const pct = Math.min(100, (elapsed / a.durationMs) * 100);
  const verb = findVerbAny(a.verbKey);
  return h("span", { class: "queue-chip active" }, [
    h("span", {}, [verb ? `${verb.emoji} ${verb.label}` : "..."]),
    h("span", { class: "queue-pct" }, [`${Math.floor(pct)}%`]),
    h("button", { class: "ghost mini", onclick: () => cancelActive(id), title: "Cancel" }, ["✕"]),
  ]);
}

function moodLabel(score: number): string {
  if (score > 0.5) return "happy";
  if (score > 0.1) return "good";
  if (score > -0.1) return "okay";
  if (score > -0.5) return "low";
  return "bad";
}

// ---------- runtime / loop ----------

function initRuntime(s: GameState): void {
  runtime = {
    player: posToRuntime(s.positions.player),
    partner: posToRuntime(s.positions.partner),
  };
}

function posToRuntime(p: CharacterPosition): CharRuntime {
  return {
    tileX: p.tileX, tileY: p.tileY,
    renderX: p.tileX, renderY: p.tileY,
    facing: p.facing, path: [], active: null, emoji: null,
  };
}

function startLoop(): void {
  if (rafId) return;
  lastTs = performance.now();
  const tick = (ts: number): void => {
    if (!canvas || !canvas.isConnected) {
      rafId = 0;
      document.removeEventListener("mousedown", onDocMouseDown);
      return;
    }
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    draw();
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

function step(dt: number): void {
  if (!runtime) return;
  const s = getState();

  partnerAi(dt, s);

  for (const id of ["player", "partner"] as const) {
    const c = runtime[id];
    advanceCharacter(c, dt);
    // If walking finished and there's an active waiting to start, start it.
    if (c.path.length === 0 && c.active && c.active.startedAtMs === 0) {
      c.active.startedAtMs = performance.now();
    }
    // Tick active action.
    if (c.active && c.active.startedAtMs > 0) {
      const elapsed = performance.now() - c.active.startedAtMs;
      if (elapsed >= c.active.durationMs) {
        completeAction(id);
      }
    }
    // Pop next queued if idle.
    if (c.path.length === 0 && c.active === null) {
      tryStartNext(id);
    }
  }
}

function advanceCharacter(c: CharRuntime, dt: number): void {
  if (c.path.length === 0) {
    c.renderX = c.tileX;
    c.renderY = c.tileY;
    return;
  }
  const next = c.path[0]!;
  const dx = next.x - c.renderX;
  const dy = next.y - c.renderY;
  const dist = Math.hypot(dx, dy);
  const stepLen = MOVE_SPEED * dt;
  if (dist <= stepLen) {
    c.renderX = next.x;
    c.renderY = next.y;
    c.tileX = next.x;
    c.tileY = next.y;
    c.facing = facingFrom(dx, dy, c.facing);
    c.path.shift();
    persistPosition();
  } else {
    c.renderX += (dx / dist) * stepLen;
    c.renderY += (dy / dist) * stepLen;
    c.facing = facingFrom(dx, dy, c.facing);
  }
}

function facingFrom(dx: number, dy: number, fallback: Facing): Facing {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "e" : "w";
  return dy > 0 ? "s" : "n";
}

function persistPosition(): void {
  if (!runtime) return;
  update((s) => {
    s.positions.player = {
      tileX: runtime!.player.tileX, tileY: runtime!.player.tileY, facing: runtime!.player.facing,
    };
    s.positions.partner = {
      tileX: runtime!.partner.tileX, tileY: runtime!.partner.tileY, facing: runtime!.partner.facing,
    };
  });
}

// ---------- partner AI ----------

function partnerAi(dt: number, s: GameState): void {
  if (!runtime) return;
  if (controlled === "partner" || controlled === "both") return;
  aiCooldown -= dt;
  const partner = runtime.partner;
  if (s.queues.partner.length > 0 || partner.active || partner.path.length > 0) return;
  if (aiCooldown > 0) return;
  aiCooldown = 4 + Math.random() * 4;

  const stats = s.partner.stats;
  let want: keyof typeof FURNITURE | null = null;
  if (stats.energy < 35) want = "bed";
  else if (stats.hunger < 35) want = "fridge";
  else if (stats.hygiene < 35) want = "shower";
  else if (stats.bladder < 30) want = "shower"; // close enough
  else if (stats.fun < 35) want = Math.random() < 0.5 ? "tv" : "bookshelf";
  else if (stats.happiness < 50) want = Math.random() < 0.5 ? "sofa" : "tv";
  else if (Math.random() < 0.5) want = "plant";

  const item = want ? s.home.items.find((it) => it.kind === want) : null;
  if (item) {
    const verbs = VERBS[item.kind];
    if (verbs && verbs.length > 0) {
      const verb = verbs[Math.floor(Math.random() * verbs.length)]!;
      enqueueAction("partner", verb, item);
      return;
    }
  }

  // Wander.
  const grid = buildBlocked(s.home);
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(Math.random() * s.home.width);
    const y = Math.floor(Math.random() * s.home.height);
    if (grid[y]?.[x]) continue;
    const path = aStar(grid, { x: partner.tileX, y: partner.tileY }, { x, y });
    if (path) {
      partner.path = path.slice(1);
      return;
    }
  }
}

// ---------- input ----------

function onCanvasClick(e: MouseEvent): void {
  if (!canvas || !runtime) return;
  if (menuOpen) { closeMenu(); return; }
  const s = getState();
  const tile = pickTile(e);
  if (!tile) return;

  const item = furnitureAt(s.home.items, tile);
  const partnerHere = runtime.partner.tileX === tile.x && runtime.partner.tileY === tile.y;

  // Furniture click → open verb menu at cursor position.
  if (item) {
    openVerbMenu(item, e.clientX, e.clientY);
    return;
  }

  const targets: ("player" | "partner")[] =
    controlled === "both" ? ["player", "partner"] : [controlled];

  for (const id of targets) {
    if (partnerHere && id === "player") {
      enqueueChat();
      continue;
    }
    walkTo(id, tile);
  }
}

function onCanvasMove(e: MouseEvent): void {
  hoverTile = pickTile(e);
  hoverItem = hoverTile ? furnitureAt(getState().home.items, hoverTile) : null;
  if (canvas) canvas.style.cursor = hoverItem ? "pointer" : "default";
}

function pickTile(e: MouseEvent): Tile | null {
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
  const o = currentOrigin();
  const dx = sx - o.ox, dy = sy - o.oy;
  const xf = (dx / (TILE_W / 2) + dy / (TILE_H / 2)) / 2;
  const yf = (dy / (TILE_H / 2) - dx / (TILE_W / 2)) / 2;
  const x = Math.floor(xf), y = Math.floor(yf);
  const s = getState();
  if (x < 0 || y < 0 || x >= s.home.width || y >= s.home.height) return null;
  return { x, y };
}

function furnitureAt(items: PlacedFurniture[], tile: Tile): PlacedFurniture | null {
  for (const it of items) {
    const dims = effSize(it);
    if (tile.x >= it.x && tile.x < it.x + dims.w && tile.y >= it.y && tile.y < it.y + dims.h) {
      return it;
    }
  }
  return null;
}

// ---------- verb menu ----------

function openVerbMenu(item: PlacedFurniture, cx: number, cy: number): void {
  if (!menuEl) return;
  const verbs = VERBS[item.kind] ?? [];
  const def = FURNITURE[item.kind];
  while (menuEl.firstChild) menuEl.removeChild(menuEl.firstChild);
  menuEl.appendChild(h("div", { class: "verb-menu-title" }, [
    h("b", {}, [def.label]), h("span", { class: "muted" }, [` · ${verbs.length} interactions`]),
  ]));
  if (verbs.length === 0) {
    menuEl.appendChild(h("div", { class: "muted", style: "padding:8px;" }, ["no interactions defined"]));
  } else {
    const targets: ("player" | "partner")[] = controlled === "both" ? ["player", "partner"] : [controlled];
    for (const v of verbs) {
      menuEl.appendChild(verbMenuItem(v, item, targets));
    }
  }
  menuEl.style.left = `${cx + 8}px`;
  menuEl.style.top = `${cy + 8}px`;
  menuEl.style.display = "block";
  // Stop the mousedown from being treated as outside-click.
  setTimeout(() => { menuOpen = true; }, 0);
}

function verbMenuItem(v: Verb, item: PlacedFurniture, targets: ("player" | "partner")[]): HTMLElement {
  const s = getState();
  const blocked = targets.some((id) => {
    const av = s[id];
    if (v.skillRequired && av.skills[v.skillRequired.key].level < v.skillRequired.minLevel) return true;
    return false;
  });
  const reqLabel = v.skillRequired
    ? ` · req ${SKILL_EMOJI[v.skillRequired.key]} ${v.skillRequired.minLevel}`
    : "";
  return h("button", {
    class: "verb-item",
    disabled: blocked,
    onclick: () => {
      for (const id of targets) enqueueAction(id, v, item);
      closeMenu();
    },
  }, [
    h("span", { class: "verb-emoji" }, [v.emoji]),
    h("span", { class: "verb-meta" }, [
      h("b", {}, [v.label]),
      h("span", { class: "muted" }, [
        `${v.hours}h${reqLabel}`,
      ]),
    ]),
  ]);
}

function closeMenu(): void {
  if (!menuEl) return;
  menuEl.style.display = "none";
  menuOpen = false;
}

// ---------- enqueue / cancel ----------

function enqueueAction(id: "player" | "partner", verb: Verb, item: PlacedFurniture): void {
  update((s) => {
    s.queues[id].push({
      id: makeId(),
      verbKey: verb.key,
      itemId: item.id,
    });
  });
}

function enqueueChat(): void {
  // Player walks to partner and triggers a chat. Use a synthetic verb-like
  // queue entry without an item — handled specially in tryStartNext.
  update((s) => {
    s.queues.player.push({
      id: makeId(),
      verbKey: "__chat__",
      partnerInteract: true,
    });
  });
}

function clearQueue(id: "player" | "partner"): void {
  if (runtime) {
    runtime[id].active = null;
    runtime[id].path = [];
    runtime[id].emoji = null;
  }
  update((s) => { s.queues[id] = []; });
}

function cancelActive(id: "player" | "partner"): void {
  if (runtime) {
    runtime[id].active = null;
    runtime[id].emoji = null;
  }
  update(() => {});
}

function walkTo(id: "player" | "partner", tile: Tile): void {
  if (!runtime) return;
  const s = getState();
  const grid = buildBlocked(s.home);
  if (grid[tile.y]?.[tile.x]) return;
  const c = runtime[id];
  const path = aStar(grid, { x: c.tileX, y: c.tileY }, tile);
  if (!path) return;
  c.path = path.slice(1);
  c.active = null;
  // If a queue exists, drop it — direct walk overrides.
  update((d) => { d.queues[id] = []; });
}

// ---------- queue → action lifecycle ----------

function tryStartNext(id: "player" | "partner"): void {
  const s = getState();
  const queue = s.queues[id];
  if (queue.length === 0) return;
  const next = queue[0]!;
  const c = runtime![id];

  // Special: chat with partner.
  if (next.partnerInteract) {
    const target = runtime![id === "player" ? "partner" : "player"];
    const grid = buildBlocked(s.home);
    const tile = nearestFreeAdjacent(grid, { x: target.tileX, y: target.tileY }, { x: c.tileX, y: c.tileY });
    if (!tile) {
      update((d) => { d.queues[id].shift(); addLog(d, "Couldn't reach partner.", "warn"); });
      return;
    }
    const path = aStar(grid, { x: c.tileX, y: c.tileY }, tile);
    if (!path) {
      update((d) => { d.queues[id].shift(); });
      return;
    }
    c.path = path.slice(1);
    c.active = {
      ...next,
      startedAtMs: 0,
      durationMs: 2500,
      hours: 1,
      emoji: "💬",
    };
    return;
  }

  // Furniture verb.
  const item = next.itemId ? s.home.items.find((i) => i.id === next.itemId) : null;
  if (!item) {
    update((d) => { d.queues[id].shift(); });
    return;
  }
  const verb = findVerb(item.kind, next.verbKey);
  if (!verb) {
    update((d) => { d.queues[id].shift(); });
    return;
  }
  const grid = buildBlocked(s.home);
  const tile = adjacentTileTo(grid, item, { x: c.tileX, y: c.tileY });
  if (!tile) {
    update((d) => { d.queues[id].shift(); addLog(d, `Can't reach the ${FURNITURE[item.kind].label}.`, "warn"); });
    return;
  }
  const path = aStar(grid, { x: c.tileX, y: c.tileY }, tile);
  if (!path) {
    update((d) => { d.queues[id].shift(); });
    return;
  }
  c.path = path.slice(1);
  c.active = {
    ...next,
    startedAtMs: 0,
    durationMs: Math.max(800, verb.realSeconds * 1000),
    hours: verb.hours,
    emoji: verb.emoji,
  };
}

function completeAction(id: "player" | "partner"): void {
  const c = runtime![id];
  if (!c.active) return;
  const action = c.active;
  c.active = null;

  if (action.partnerInteract) {
    triggerChat();
    advanceMany(action.hours);
    update((d) => { d.queues[id].shift(); });
    return;
  }

  const item = action.itemId ? getState().home.items.find((i) => i.id === action.itemId) : null;
  if (!item) {
    update((d) => { d.queues[id].shift(); });
    return;
  }
  const verb = findVerb(item.kind, action.verbKey);
  if (!verb) {
    update((d) => { d.queues[id].shift(); });
    return;
  }
  update((d) => {
    verb.apply(d, id);
    d.queues[id].shift();
  });
  advanceMany(action.hours);
}

function advanceMany(hours: number): void {
  for (let i = 0; i < hours; i++) advanceHour();
}

function triggerChat(): void {
  update((s) => {
    const lift = 4 + (s.partner.traits.includes("romantic") ? 3 : 0);
    s.relationship.affection = clamp(s.relationship.affection + lift);
    adjustBoth(s, { happiness: +5, stress: -3, social: +25 });
    applyMoodlet(s.player, "socialised", globalHour(s));
    applyMoodlet(s.partner, "socialised", globalHour(s));
    if (s.player.traits.includes("romantic") || s.partner.traits.includes("romantic")) {
      applyMoodlet(s.player, "loved_up", globalHour(s));
      applyMoodlet(s.partner, "loved_up", globalHour(s));
    }
    addLog(s, `${s.player.name} and ${s.partner.name} shared a moment.`, "heart");
  });
}

function nearestFreeAdjacent(grid: boolean[][], tile: Tile, start: Tile): Tile | null {
  const cands: Tile[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      cands.push({ x: tile.x + dx, y: tile.y + dy });
    }
  }
  cands.sort((a, b) => Math.hypot(a.x - start.x, a.y - start.y) - Math.hypot(b.x - start.x, b.y - start.y));
  for (const c of cands) {
    if (c.y < 0 || c.y >= grid.length) continue;
    if (c.x < 0 || c.x >= grid[0]!.length) continue;
    if (!grid[c.y]![c.x]) return c;
  }
  return null;
}

// ---------- rendering ----------

function currentOrigin(): IsoOrigin {
  const s = getState();
  return defaultOrigin(canvas!.width, canvas!.height, s.home.width, s.home.height);
}

function draw(): void {
  if (!canvas || !runtime) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const s = getState();
  const o = currentOrigin();

  const tint = dayTint(s.time.hour);
  ctx.fillStyle = tint.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawWalls(ctx, o, s, tint);
  drawFloor(ctx, o, s, tint);
  drawHover(ctx, o);
  drawSorted(ctx, o, s, tint);
  drawHud(ctx, s, o);

  // Tooltip for hover item.
  if (hoverItem) {
    const def = FURNITURE[hoverItem.kind];
    drawTooltip(ctx, def.label, hoverItem.x, hoverItem.y, o);
  }
}

function dayTint(hour: number): { bg: string; floor: string; floorAlt: string; overlay: string; wall: string; wallShade: string } {
  if (hour >= 6 && hour < 9)
    return { bg: "#f0c8a0", floor: "#f4e4c4", floorAlt: "#e8d3a8", overlay: "rgba(255,210,150,0.18)", wall: "#e8c8a8", wallShade: "#c8a888" };
  if (hour >= 9 && hour < 17)
    return { bg: "#bfd4e8", floor: "#f4ede0", floorAlt: "#e6d8c0", overlay: "rgba(255,255,255,0.0)", wall: "#e8dcc4", wallShade: "#cabd9e" };
  if (hour >= 17 && hour < 20)
    return { bg: "#d99b6a", floor: "#e8caa0", floorAlt: "#d9b282", overlay: "rgba(255,140,90,0.18)", wall: "#d9b486", wallShade: "#a98a64" };
  return { bg: "#1f2638", floor: "#3a3a52", floorAlt: "#33334a", overlay: "rgba(20,20,80,0.32)", wall: "#3e3a52", wallShade: "#2a2840" };
}

function drawWalls(
  ctx: CanvasRenderingContext2D, o: IsoOrigin, s: GameState,
  tint: ReturnType<typeof dayTint>,
): void {
  // Two visible walls along y=-1 (north-east) and x=-1 (north-west).
  // Each tile-wide segment is drawn as a 4-point quad.
  const wallH = 50; // px tall

  // North-west wall (x = -1, runs along y axis)
  for (let y = 0; y < s.home.height; y++) {
    const top = tileToScreenLocal(0, y, o);
    const left = tileToScreenLocal(0, y + 1, o);
    drawWallQuad(ctx, [
      { x: top.sx - TILE_W / 2, y: top.sy + TILE_H / 2 - wallH },
      { x: top.sx, y: top.sy - wallH },
      { x: top.sx, y: top.sy },
      { x: top.sx - TILE_W / 2, y: top.sy + TILE_H / 2 },
    ], tint.wallShade);
  }
  // North-east wall (y = -1, runs along x axis)
  for (let x = 0; x < s.home.width; x++) {
    const top = tileToScreenLocal(x, 0, o);
    drawWallQuad(ctx, [
      { x: top.sx, y: top.sy - wallH },
      { x: top.sx + TILE_W / 2, y: top.sy + TILE_H / 2 - wallH },
      { x: top.sx + TILE_W / 2, y: top.sy + TILE_H / 2 },
      { x: top.sx, y: top.sy },
    ], tint.wall);
  }
}

function tileToScreenLocal(x: number, y: number, o: IsoOrigin): { sx: number; sy: number } {
  return {
    sx: o.ox + (x - y) * (TILE_W / 2),
    sy: o.oy + (x + y) * (TILE_H / 2),
  };
}

function drawWallQuad(
  ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[], color: string,
): void {
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawFloor(
  ctx: CanvasRenderingContext2D, o: IsoOrigin, s: GameState,
  tint: ReturnType<typeof dayTint>,
): void {
  for (let y = 0; y < s.home.height; y++) {
    for (let x = 0; x < s.home.width; x++) {
      const pts = tileDiamond(x, y, o);
      ctx.beginPath();
      ctx.moveTo(pts[0]!.x, pts[0]!.y);
      ctx.lineTo(pts[1]!.x, pts[1]!.y);
      ctx.lineTo(pts[2]!.x, pts[2]!.y);
      ctx.lineTo(pts[3]!.x, pts[3]!.y);
      ctx.closePath();
      ctx.fillStyle = (x + y) % 2 === 0 ? tint.floor : tint.floorAlt;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.08)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }
}

function drawHover(ctx: CanvasRenderingContext2D, o: IsoOrigin): void {
  if (!hoverTile) return;
  const pts = tileDiamond(hoverTile.x, hoverTile.y, o);
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  ctx.lineTo(pts[1]!.x, pts[1]!.y);
  ctx.lineTo(pts[2]!.x, pts[2]!.y);
  ctx.lineTo(pts[3]!.x, pts[3]!.y);
  ctx.closePath();
  ctx.fillStyle = hoverItem ? "rgba(214,200,120,0.45)" : "rgba(255,255,255,0.25)";
  ctx.fill();
  ctx.strokeStyle = hoverItem ? "rgba(255,220,100,0.8)" : "rgba(255,255,255,0.6)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

interface Drawable { depth: number; draw: () => void; }

function drawSorted(
  ctx: CanvasRenderingContext2D, o: IsoOrigin, s: GameState,
  tint: ReturnType<typeof dayTint>,
): void {
  const list: Drawable[] = [];

  for (const it of s.home.items) {
    list.push({
      depth: it.x + it.y + (it.kind === "rug" ? -0.5 : 0),
      draw: () => drawFurniture(ctx, o, it, s.home.theme),
    });
  }

  if (runtime) {
    list.push({
      depth: runtime.player.renderX + runtime.player.renderY + 0.6,
      draw: () => drawCharacter(ctx, o, runtime!.player, s.player),
    });
    list.push({
      depth: runtime.partner.renderX + runtime.partner.renderY + 0.6,
      draw: () => drawCharacter(ctx, o, runtime!.partner, s.partner),
    });
  }

  list.sort((a, b) => a.depth - b.depth);
  for (const d of list) d.draw();

  if (tint.overlay !== "rgba(255,255,255,0.0)") {
    ctx.fillStyle = tint.overlay;
    ctx.fillRect(0, 0, canvas!.width, canvas!.height);
  }
}

function drawFurniture(
  ctx: CanvasRenderingContext2D, o: IsoOrigin, it: PlacedFurniture,
  theme: GameState["home"]["theme"],
): void {
  const dims = effSize(it);
  const anchor = spriteAnchor(it.x + dims.w - 1, it.y + dims.h - 1, o);
  const footW = dims.w * TILE_W / 2 + dims.h * TILE_W / 2;
  const footH = dims.w * TILE_H / 2 + dims.h * TILE_H / 2;
  const drawW = footW;
  const drawH = footH + (FURNITURE[it.kind].size.h * 32);

  const key = `furn:${it.kind}:${theme}:${it.rotation}`;
  const img = getSprite(key, spriteSvg(it.kind, theme));
  if (img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.translate(anchor.sx, anchor.sy);
    if (it.rotation !== 0) ctx.rotate((it.rotation * Math.PI) / 180);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(0, -2, footW * 0.4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, -drawW / 2, -drawH * 0.95, drawW, drawH);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(anchor.sx, anchor.sy);
    ctx.fillStyle = "rgba(120,90,70,0.6)";
    ctx.fillRect(-footW / 2, -footH * 0.7, footW, footH * 0.7);
    ctx.restore();
  }
}

function drawCharacter(
  ctx: CanvasRenderingContext2D, o: IsoOrigin, c: CharRuntime, av: Avatar,
): void {
  const anchor = spriteAnchor(c.renderX, c.renderY, o);
  const walking = c.path.length > 0;
  const key = characterCacheKey(av, c.facing, walking);
  const img = getSprite(key, characterSprite(av, c.facing, walking));

  const tNow = performance.now() / 200;
  const bob = walking ? Math.sin(tNow * 4) * 1 : Math.sin(tNow) * 0.6;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.30)";
  ctx.beginPath();
  ctx.ellipse(anchor.sx, anchor.sy - 2, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, anchor.sx - 32, anchor.sy - 110 + bob, 64, 120);
  } else {
    ctx.fillStyle = av.appearance.outfitColor;
    ctx.fillRect(anchor.sx - 12, anchor.sy - 60 + bob, 24, 50);
  }

  // Plumbob — diamond above head.
  drawPlumbob(ctx, anchor.sx, anchor.sy - 130 + bob, moodScore(av));

  // Active action emoji bubble.
  if (c.active && c.active.startedAtMs > 0) {
    drawThoughtBubble(ctx, anchor.sx + 22, anchor.sy - 120 + bob, c.active.emoji);
    // Progress bar above head.
    const elapsed = performance.now() - c.active.startedAtMs;
    const pct = Math.min(1, elapsed / c.active.durationMs);
    drawProgressBar(ctx, anchor.sx, anchor.sy - 96 + bob, pct);
  } else if (c.path.length > 0 && getState().queues[av.id].some((q) => q.itemId)) {
    // walking towards a queued action — show the next queue item's emoji
    const next = getState().queues[av.id][0];
    if (next) {
      const verb = findVerbAny(next.verbKey);
      if (verb) drawThoughtBubble(ctx, anchor.sx + 22, anchor.sy - 120 + bob, verb.emoji);
    }
  }

  // Name tag
  ctx.font = "bold 11px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  const nameY = anchor.sy + 4;
  const w = ctx.measureText(av.name).width + 10;
  ctx.fillRect(anchor.sx - w / 2, nameY - 11, w, 14);
  ctx.fillStyle = "white";
  ctx.fillText(av.name, anchor.sx, nameY);

  ctx.restore();
}

function drawPlumbob(ctx: CanvasRenderingContext2D, x: number, y: number, mood: number): void {
  const color = plumbobColor(mood);
  ctx.save();
  ctx.translate(x, y);
  // Rotation animation.
  const t = performance.now() / 600;
  ctx.rotate(Math.sin(t) * 0.15);
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, 7);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = 0.7;
  ctx.stroke();
  // Highlight
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(2, -1);
  ctx.lineTo(0, 1);
  ctx.lineTo(-2, -1);
  ctx.closePath();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fill();
  ctx.restore();
}

function drawThoughtBubble(ctx: CanvasRenderingContext2D, x: number, y: number, emoji: string): void {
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

function drawProgressBar(ctx: CanvasRenderingContext2D, x: number, y: number, pct: number): void {
  const w = 36, height = 4;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(x - w / 2, y, w, height);
  ctx.fillStyle = "#7aa974";
  ctx.fillRect(x - w / 2, y, w * pct, height);
  ctx.restore();
}

function drawTooltip(
  ctx: CanvasRenderingContext2D, label: string, tx: number, ty: number, o: IsoOrigin,
): void {
  const anchor = spriteAnchor(tx, ty, o);
  ctx.save();
  ctx.font = "bold 11px ui-rounded, system-ui, sans-serif";
  const tw = ctx.measureText(label).width + 12;
  const x = anchor.sx - tw / 2;
  const y = anchor.sy - 90;
  ctx.fillStyle = "rgba(0,0,0,0.78)";
  ctx.fillRect(x, y, tw, 18);
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, anchor.sx, y + 9);
  ctx.restore();
}

function drawHud(ctx: CanvasRenderingContext2D, s: GameState, _o: IsoOrigin): void {
  ctx.font = "12px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(8, 8, 200, 26);
  ctx.fillStyle = "white";
  const h12 = s.time.hour % 12 === 0 ? 12 : s.time.hour % 12;
  const ampm = s.time.hour < 12 ? "AM" : "PM";
  const speed = s.time.paused ? "⏸" : `${s.time.speed}×`;
  ctx.fillText(`Day ${s.time.day} · ${h12}:00 ${ampm}  ·  £${s.money}  ·  ${speed}`, 16, 25);
}
