import { STARTER_UNLOCKS } from "./catalog";
import type {
  Avatar, GameState, LogEntry, Memory, StatKey,
} from "./types";

const SAVE_KEY = "4walls:v1";
const LOG_LIMIT = 60;

type Listener = (s: GameState) => void;
const listeners = new Set<Listener>();

let state: GameState = load() ?? newGame();

export function getState(): GameState { return state; }

export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

export function update(mutator: (draft: GameState) => void): void {
  mutator(state);
  persist();
  for (const l of listeners) l(state);
}

function persist(): void {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
  catch { /* quota or private mode — skip */ }
}

function load(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed?.version !== 1) return null;
    // Backfill fields added after initial release.
    for (const it of parsed.home?.items ?? []) {
      if (typeof (it as { rotation?: number }).rotation !== "number") {
        (it as { rotation: 0 }).rotation = 0;
      }
    }
    migrateAppearance(parsed.player, true);
    migrateAppearance(parsed.partner, false);
    if (!parsed.positions) {
      parsed.positions = {
        player: { tileX: 3, tileY: 4, facing: "s" },
        partner: { tileX: 5, tileY: 4, facing: "s" },
      };
    }
    if (!parsed.queues) parsed.queues = { player: [], partner: [] };
    if (parsed.time && parsed.time.speed === undefined) parsed.time.speed = 1;
    migrateAvatar(parsed.player);
    migrateAvatar(parsed.partner);
    return parsed;
  } catch { return null; }
}

export function resetGame(): void {
  state = newGame();
  persist();
  for (const l of listeners) l(state);
}

function defaultStats(): Record<StatKey, number> {
  return {
    energy: 80, happiness: 70, hunger: 70, hygiene: 80,
    stress: 20, fun: 60, social: 60, bladder: 80, affection: 60,
  };
}

function defaultSkills(): Avatar["skills"] {
  return {
    cooking:    { level: 0, xp: 0 },
    fitness:    { level: 0, xp: 0 },
    charisma:   { level: 0, xp: 0 },
    creativity: { level: 0, xp: 0 },
  };
}

function defaultAvatar(id: "player" | "partner"): Avatar {
  const isPlayer = id === "player";
  return {
    id,
    name: isPlayer ? "Alex" : "Sam",
    pronouns: "they/them",
    appearance: defaultAppearance(isPlayer),
    traits: isPlayer ? ["playful", "creative"] : ["romantic", "ambitious"],
    hobbies: isPlayer ? ["gaming", "cooking"] : ["reading", "music"],
    stats: defaultStats(),
    skills: defaultSkills(),
    moodlets: [],
  };
}

function defaultAppearance(isPlayer: boolean): Avatar["appearance"] {
  return {
    skin: isPlayer ? "#f5d4b1" : "#e8b687",
    hairColor: isPlayer ? "#5a3a23" : "#1f1a1a",
    hair: isPlayer ? "wavy" : "long",
    eyes: isPlayer ? "hazel" : "brown",
    eyeShape: "almond",
    face: "oval",
    body: "average",
    height: "average",
    outfitColor: isPlayer ? "#c97b8a" : "#6c8ea4",
    outfit: "casual",
    facialHair: "none",
    eyewear: "none",
    headwear: "none",
    freckles: "none",
    noseShape: "medium",
    mouthShape: "auto",
    lipColor: isPlayer ? "#c97b8a" : "#a86566",
    eyeSize: 50,
    eyeSpacing: 50,
    mouthWidth: 50,
    browThickness: 50,
  };
}

function migrateAppearance(av: Avatar | undefined, isPlayer: boolean): void {
  if (!av) return;
  const a = av.appearance as Partial<Avatar["appearance"]>;
  const def = defaultAppearance(isPlayer);
  for (const key of Object.keys(def) as (keyof Avatar["appearance"])[]) {
    if (a[key] === undefined) (a as Record<string, unknown>)[key] = def[key];
  }
}

function migrateAvatar(av: Avatar | undefined): void {
  if (!av) return;
  // Backfill new stats added after release.
  const newStats: StatKey[] = ["fun", "social", "bladder"];
  for (const k of newStats) {
    if (typeof (av.stats as Record<string, unknown>)[k] !== "number") {
      (av.stats as Record<string, number>)[k] = 70;
    }
  }
  if (!av.skills) av.skills = defaultSkills();
  else {
    const def = defaultSkills();
    for (const key of Object.keys(def) as (keyof typeof def)[]) {
      if (!av.skills[key]) av.skills[key] = def[key];
    }
  }
  if (!Array.isArray(av.moodlets)) av.moodlets = [];
}

export function newGame(): GameState {
  return {
    version: 1,
    time: { day: 1, hour: 8, paused: false, speed: 1 },
    money: 250,
    player: defaultAvatar("player"),
    partner: defaultAvatar("partner"),
    relationship: { affection: 60, stage: "dating", daysTogether: 1, children: [] },
    home: {
      width: 10,
      height: 8,
      theme: "cozy",
      items: [
        { id: id(), kind: "bed",    x: 0, y: 0, rotation: 0 },
        { id: id(), kind: "sofa",   x: 4, y: 1, rotation: 0 },
        { id: id(), kind: "fridge", x: 7, y: 0, rotation: 0 },
        { id: id(), kind: "stove",  x: 8, y: 0, rotation: 0 },
        { id: id(), kind: "shower", x: 9, y: 7, rotation: 0 },
      ],
    },
    unlockedFurniture: [...STARTER_UNLOCKS],
    memories: [
      { id: id(), day: 1, hour: 8, title: "Moved in together", kind: "milestone" },
    ],
    log: [{ id: id(), day: 1, hour: 8, text: "A new life begins. Welcome home.", tone: "heart" }],
    positions: {
      player: { tileX: 3, tileY: 4, facing: "s" },
      partner: { tileX: 5, tileY: 4, facing: "s" },
    },
    queues: { player: [], partner: [] },
  };
}

// ---- helpers ----

export function id(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function clamp(v: number, lo = 0, hi = 100): number {
  return Math.max(lo, Math.min(hi, v));
}

export function adjustStats(av: Avatar, delta: Partial<Record<StatKey, number>>): void {
  for (const k of Object.keys(delta) as StatKey[]) {
    av.stats[k] = clamp(av.stats[k] + (delta[k] ?? 0));
  }
}

export function adjustBoth(s: GameState, delta: Partial<Record<StatKey, number>>): void {
  adjustStats(s.player, delta);
  adjustStats(s.partner, delta);
}

export function addLog(s: GameState, text: string, tone?: LogEntry["tone"]): void {
  s.log.unshift({ id: id(), day: s.time.day, hour: s.time.hour, text, tone });
  if (s.log.length > LOG_LIMIT) s.log.length = LOG_LIMIT;
}

export function addMemory(s: GameState, title: string, kind: Memory["kind"]): void {
  s.memories.unshift({ id: id(), day: s.time.day, hour: s.time.hour, title, kind });
  if (s.memories.length > 40) s.memories.length = 40;
}

export function formatClock(t: { day: number; hour: number }): string {
  const h = t.hour % 12 === 0 ? 12 : t.hour % 12;
  const ampm = t.hour < 12 ? "AM" : "PM";
  return `Day ${t.day} · ${h}:00 ${ampm}`;
}
