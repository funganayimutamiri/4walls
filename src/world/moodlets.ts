// Moodlet definitions. Moodlets are temporary tags applied to a character;
// they have an emoji, a label, a tone, an hourly delta on stats, and a duration.
// They expire at a fixed in-game hour (computed from appliedAtHour + durationHours).

import type {
  Avatar, GameState, Moodlet, MoodletTone, StatKey,
} from "../types";

interface MoodletDef {
  label: string;
  emoji: string;
  tone: MoodletTone;
  durationHours: number;
  hourly?: Partial<Record<StatKey, number>>;
}

export const MOODLET_DEFS: Record<string, MoodletDef> = {
  // good
  well_rested:    { label: "Well Rested",    emoji: "🌙", tone: "good", durationHours: 6, hourly: { energy: +1, stress: -1 } },
  full_belly:     { label: "Full Belly",     emoji: "🍽️", tone: "good", durationHours: 4, hourly: { happiness: +1 } },
  fresh_clean:    { label: "Squeaky Clean",  emoji: "✨", tone: "good", durationHours: 4, hourly: { happiness: +1 } },
  good_meal:      { label: "Delicious Meal", emoji: "😋", tone: "good", durationHours: 6, hourly: { happiness: +1, stress: -1 } },
  loved_up:       { label: "Loved Up",       emoji: "💖", tone: "good", durationHours: 8, hourly: { happiness: +2, stress: -1 } },
  inspired:       { label: "Inspired",       emoji: "💡", tone: "good", durationHours: 6 },
  energised:      { label: "Energised",      emoji: "⚡", tone: "good", durationHours: 5, hourly: { energy: +1 } },
  socialised:     { label: "Sociable",       emoji: "🤝", tone: "good", durationHours: 6, hourly: { happiness: +1 } },
  // bad
  hungry:         { label: "Hungry",         emoji: "🍴", tone: "bad",  durationHours: 6, hourly: { happiness: -1 } },
  starving:       { label: "Starving",       emoji: "🥺", tone: "bad",  durationHours: 4, hourly: { happiness: -2, stress: +2 } },
  exhausted:      { label: "Exhausted",      emoji: "😴", tone: "bad",  durationHours: 5, hourly: { happiness: -1, stress: +1 } },
  smelly:         { label: "Smelly",         emoji: "🦨", tone: "bad",  durationHours: 6, hourly: { happiness: -1 } },
  full_bladder:   { label: "Bursting",       emoji: "🚽", tone: "bad",  durationHours: 4, hourly: { happiness: -2, stress: +2 } },
  bored:          { label: "Bored",          emoji: "😑", tone: "bad",  durationHours: 5, hourly: { happiness: -1 } },
  lonely:         { label: "Lonely",         emoji: "💧", tone: "bad",  durationHours: 6, hourly: { happiness: -1 } },
  embarrassed:    { label: "Embarrassed",    emoji: "😳", tone: "bad",  durationHours: 3, hourly: { stress: +2 } },
  burned_food:    { label: "Burnt Dinner",   emoji: "🔥", tone: "bad",  durationHours: 4, hourly: { happiness: -2 } },
  sore_muscles:   { label: "Sore Muscles",   emoji: "🤕", tone: "bad",  durationHours: 4, hourly: { stress: +1 } },
};

export function applyMoodlet(av: Avatar, defKey: string, gameHour: number): void {
  const def = MOODLET_DEFS[defKey];
  if (!def) return;
  // If the same moodlet is active, refresh its expiry.
  const existing = av.moodlets.find((m) => m.defKey === defKey);
  if (existing) {
    existing.expiresAtHour = gameHour + def.durationHours;
    return;
  }
  av.moodlets.push({
    id: Math.random().toString(36).slice(2, 9),
    defKey,
    appliedAtHour: gameHour,
    expiresAtHour: gameHour + def.durationHours,
  });
}

export function removeMoodlet(av: Avatar, defKey: string): void {
  av.moodlets = av.moodlets.filter((m) => m.defKey !== defKey);
}

export function tickMoodlets(s: GameState): void {
  const now = globalHour(s);
  for (const av of [s.player, s.partner]) {
    av.moodlets = av.moodlets.filter((m) => m.expiresAtHour > now);
    for (const m of av.moodlets) {
      const def = MOODLET_DEFS[m.defKey];
      if (def?.hourly) {
        for (const k of Object.keys(def.hourly) as StatKey[]) {
          av.stats[k] = clamp(av.stats[k] + (def.hourly[k] ?? 0));
        }
      }
    }
  }
}

// Stat-driven moodlets — applied automatically each hour based on current needs.
export function autoApplyStatMoodlets(s: GameState): void {
  const now = globalHour(s);
  for (const av of [s.player, s.partner]) {
    const st = av.stats;
    if (st.hunger < 25) applyMoodlet(av, "starving", now);
    else if (st.hunger < 45) applyMoodlet(av, "hungry", now);
    else removeIfFresher(av, "hungry");
    if (st.energy < 25) applyMoodlet(av, "exhausted", now);
    if (st.hygiene < 30) applyMoodlet(av, "smelly", now);
    if (st.bladder < 25) applyMoodlet(av, "full_bladder", now);
    if (st.fun < 30) applyMoodlet(av, "bored", now);
    if (st.social < 30) applyMoodlet(av, "lonely", now);
  }
}

function removeIfFresher(_av: Avatar, _key: string): void {
  // Intentionally no-op: stat moodlets expire by their own duration. This
  // hook exists for future "refresh-but-don't-pile-up" tweaks.
}

export function globalHour(s: GameState): number {
  return s.time.day * 24 + s.time.hour;
}

function clamp(v: number, lo = 0, hi = 100): number {
  return Math.max(lo, Math.min(hi, v));
}

// Returns -1..+1, where +1 = many strong good moodlets, -1 = many strong bad.
export function moodScore(av: Avatar): number {
  let score = 0;
  for (const m of av.moodlets) {
    const def = MOODLET_DEFS[m.defKey];
    if (!def) continue;
    score += def.tone === "good" ? 1 : def.tone === "bad" ? -1 : 0;
  }
  // Blend with raw happiness/stress.
  const baseline = (av.stats.happiness - 50) / 50 - (av.stats.stress - 50) / 50;
  const blended = (score * 0.4 + baseline * 0.6);
  return Math.max(-1, Math.min(1, blended));
}

// Plumbob colour from -1..1 mood score. Green good, yellow neutral, red bad.
export function plumbobColor(score: number): string {
  if (score > 0.5) return "#7aa974";   // bright green
  if (score > 0.1) return "#a3c285";   // soft green
  if (score > -0.1) return "#d4a24c";  // amber
  if (score > -0.5) return "#c97b8a";  // pinkish red
  return "#c46868";                    // angry red
}
