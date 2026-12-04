// Skill progression. Each level requires more XP than the last (linear curve).

import type { Avatar, SkillKey } from "../types";

export const SKILL_LABELS: Record<SkillKey, string> = {
  cooking: "Cooking",
  fitness: "Fitness",
  charisma: "Charisma",
  creativity: "Creativity",
};

export const SKILL_EMOJI: Record<SkillKey, string> = {
  cooking: "🍳",
  fitness: "💪",
  charisma: "🗣️",
  creativity: "🎨",
};

export const MAX_LEVEL = 10;

export function xpToNext(level: number): number {
  return 30 + level * 25; // L0→30, L1→55, L2→80, ... L9→255
}

// Adds XP to a skill, levelling up as appropriate. Returns true if it levelled.
export function gainXp(av: Avatar, key: SkillKey, amount: number): boolean {
  const sk = av.skills[key];
  if (sk.level >= MAX_LEVEL) return false;
  sk.xp += amount;
  let leveled = false;
  while (sk.level < MAX_LEVEL && sk.xp >= xpToNext(sk.level)) {
    sk.xp -= xpToNext(sk.level);
    sk.level += 1;
    leveled = true;
  }
  return leveled;
}

export function skillBonus(av: Avatar, key: SkillKey): number {
  // 0..1 multiplier used to scale verb effect strength.
  return 1 + av.skills[key].level * 0.08;
}
