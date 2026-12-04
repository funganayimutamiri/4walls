import type {
  Avatar, FurnitureKind, GameState, MoodletTone, SkillKey, StatKey,
} from "../types";
import { addLog, adjustStats, clamp } from "../state";
import { applyMoodlet, globalHour } from "./moodlets";
import { gainXp } from "./skills";

// Suppress unused-import warnings for types re-exported via the public Verb shape.
type _MoodletToneRef = MoodletTone;
type _StatKeyRef = StatKey;

export interface Verb {
  key: string;
  label: string;
  emoji: string;
  hours: number;
  realSeconds: number;
  skillRequired?: { key: SkillKey; minLevel: number };
  apply: (s: GameState, charId: "player" | "partner") => void;
  description?: string;
}

export const VERBS: Record<FurnitureKind, Verb[]> = {
  bed: [
    {
      key: "bed.sleep",
      label: "Sleep",
      emoji: "😴",
      hours: 8,
      realSeconds: 6.0,
      description: "A full night's rest. Restores energy and grants Well Rested.",
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { energy: +60, hygiene: -10, bladder: -25, hunger: -20 });
        applyMoodlet(av, "well_rested", globalHour(s));
        addLog(s, `${av.name} slept like a log.`, "heart");
      },
    },
    {
      key: "bed.nap",
      label: "Take a nap",
      emoji: "💤",
      hours: 2,
      realSeconds: 4.0,
      description: "A short power nap to recharge.",
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { energy: +25, stress: -8 });
        applyMoodlet(av, "energised", globalHour(s));
        addLog(s, `${av.name} took a quick nap.`);
      },
    },
    {
      key: "bed.lounge",
      label: "Lounge in bed",
      emoji: "🛌",
      hours: 1,
      realSeconds: 2.5,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { energy: +10, happiness: +10, stress: -6 });
        addLog(s, `${av.name} lounged about under the duvet.`);
      },
    },
  ],

  sofa: [
    {
      key: "sofa.relax",
      label: "Relax",
      emoji: "🛋️",
      hours: 1,
      realSeconds: 2.5,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +12, stress: -10, fun: +8, energy: +4 });
        addLog(s, `${av.name} sank into the sofa.`);
      },
    },
    {
      key: "sofa.watch_sky",
      label: "Watch the sky",
      emoji: "☁️",
      hours: 2,
      realSeconds: 3.8,
      description: "Quiet contemplation. Reduces stress, sparks ideas.",
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +18, stress: -16, fun: +10 });
        applyMoodlet(av, "inspired", globalHour(s));
        addLog(s, `${av.name} watched clouds drift past the window.`);
      },
    },
    {
      key: "sofa.cuddle",
      label: "Cuddle the cushions",
      emoji: "🤗",
      hours: 1,
      realSeconds: 2.8,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +14, stress: -8, social: +6 });
        addLog(s, `${av.name} cuddled into the cushions.`);
      },
    },
  ],

  fridge: [
    {
      key: "fridge.snack",
      label: "Grab a snack",
      emoji: "🥪",
      hours: 1,
      realSeconds: 2.0,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { hunger: +20, happiness: +4 });
        addLog(s, `${av.name} grabbed a quick snack.`);
      },
    },
    {
      key: "fridge.cook_meal",
      label: "Cook a meal",
      emoji: "🍲",
      hours: 2,
      realSeconds: 4.2,
      description: "Trains cooking. Tasty result if you don't burn it.",
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "cooking", 8);
        adjustStats(av, { hunger: +35, happiness: +10, energy: -6 });
        applyMoodlet(av, "full_belly", globalHour(s));
        applyMoodlet(av, "good_meal", globalHour(s));
        addLog(s, `${av.name} cooked something delicious.`, "heart");
      },
    },
    {
      key: "fridge.dessert",
      label: "Make dessert",
      emoji: "🍰",
      hours: 2,
      realSeconds: 4.5,
      skillRequired: { key: "cooking", minLevel: 2 },
      description: "Requires Cooking 2. Sweet, indulgent, mood-lifting.",
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "cooking", 10);
        adjustStats(av, { hunger: +25, happiness: +20, fun: +10, stress: -8 });
        applyMoodlet(av, "good_meal", globalHour(s));
        applyMoodlet(av, "loved_up", globalHour(s));
        addLog(s, `${av.name} whipped up a decadent dessert.`, "heart");
      },
    },
  ],

  shower: [
    {
      key: "shower.quick",
      label: "Quick wash",
      emoji: "🚿",
      hours: 1,
      realSeconds: 2.0,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { hygiene: +25, bladder: +15, energy: +4 });
        applyMoodlet(av, "fresh_clean", globalHour(s));
        addLog(s, `${av.name} took a quick shower.`);
      },
    },
    {
      key: "shower.long",
      label: "Long shower",
      emoji: "🛁",
      hours: 2,
      realSeconds: 3.8,
      description: "Lingering and luxurious. Big stress reduction.",
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { hygiene: +40, bladder: +20, stress: -14, happiness: +8 });
        applyMoodlet(av, "fresh_clean", globalHour(s));
        addLog(s, `${av.name} luxuriated under hot water.`);
      },
    },
  ],

  desk: [
    {
      key: "desk.work",
      label: "Work from home",
      emoji: "💻",
      hours: 3,
      realSeconds: 5.5,
      description: "Earn some money. Tiring and stressful.",
      apply: (s, charId) => {
        const av = s[charId];
        if (av.stats.energy < 20) {
          addLog(s, `${av.name} is too tired to work.`, "warn");
          return;
        }
        const pay = 60 + Math.floor(Math.random() * 40);
        s.money += pay;
        adjustStats(av, { energy: -18, stress: +12, fun: -8, hunger: -10 });
        addLog(s, `${av.name} clocked off and earned $${pay}.`, "money");
      },
    },
    {
      key: "desk.write",
      label: "Write",
      emoji: "✍️",
      hours: 2,
      realSeconds: 4.0,
      description: "Trains creativity. Inspiring but draining.",
      apply: (s, charId) => {
        const av = s[charId];
        if (av.stats.energy < 15) {
          addLog(s, `${av.name} can't focus enough to write.`, "warn");
          return;
        }
        gainXp(av, "creativity", 9);
        adjustStats(av, { energy: -10, stress: -4, fun: +6, happiness: +6 });
        applyMoodlet(av, "inspired", globalHour(s));
        addLog(s, `${av.name} got lost in the writing.`);
      },
    },
    {
      key: "desk.study",
      label: "Study",
      emoji: "📖",
      hours: 2,
      realSeconds: 4.0,
      description: "Trains charisma. Polish those people skills.",
      apply: (s, charId) => {
        const av = s[charId];
        if (av.stats.energy < 15) {
          addLog(s, `${av.name} is too tired to study.`, "warn");
          return;
        }
        gainXp(av, "charisma", 7);
        adjustStats(av, { energy: -12, stress: +4, fun: -4, happiness: +4 });
        addLog(s, `${av.name} hit the books.`);
      },
    },
  ],

  tv: [
    {
      key: "tv.watch",
      label: "Watch a show",
      emoji: "📺",
      hours: 2,
      realSeconds: 3.8,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { fun: +25, happiness: +12, social: +6, energy: -4 });
        addLog(s, `${av.name} got into a great show.`);
      },
    },
    {
      key: "tv.play_games",
      label: "Play games",
      emoji: "🎮",
      hours: 2,
      realSeconds: 4.0,
      description: "Trains creativity. Genuinely fun.",
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "creativity", 6);
        adjustStats(av, { fun: +30, happiness: +14, energy: -8, hunger: -6 });
        addLog(s, `${av.name} climbed the leaderboard.`);
      },
    },
    {
      key: "tv.channel_surf",
      label: "Channel surf",
      emoji: "📡",
      hours: 1,
      realSeconds: 2.2,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { fun: +10, happiness: +4, energy: -2 });
        addLog(s, `${av.name} flicked through the channels.`);
      },
    },
  ],

  stove: [
    {
      key: "stove.breakfast",
      label: "Cook breakfast",
      emoji: "🍳",
      hours: 1,
      realSeconds: 2.5,
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "cooking", 5);
        if (av.skills.cooking.level < 3 && Math.random() < clamp((3 - av.skills.cooking.level) * 0.2, 0, 0.5)) {
          applyMoodlet(av, "burned_food", globalHour(s));
          adjustStats(av, { hunger: +12, happiness: -4 });
          addLog(s, `${av.name} burnt breakfast. Smoke alarm: 1, cook: 0.`, "warn");
          return;
        }
        adjustStats(av, { hunger: +22, happiness: +6 });
        applyMoodlet(av, "full_belly", globalHour(s));
        addLog(s, `${av.name} sizzled up a tasty breakfast.`);
      },
    },
    {
      key: "stove.lunch",
      label: "Cook lunch",
      emoji: "🥘",
      hours: 2,
      realSeconds: 4.0,
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "cooking", 7);
        if (av.skills.cooking.level < 3 && Math.random() < clamp((3 - av.skills.cooking.level) * 0.2, 0, 0.5)) {
          applyMoodlet(av, "burned_food", globalHour(s));
          adjustStats(av, { hunger: +15, happiness: -6 });
          addLog(s, `${av.name} cremated lunch. Edible-ish.`, "warn");
          return;
        }
        adjustStats(av, { hunger: +32, happiness: +10, energy: -4 });
        applyMoodlet(av, "full_belly", globalHour(s));
        applyMoodlet(av, "good_meal", globalHour(s));
        addLog(s, `${av.name} plated up a proper lunch.`);
      },
    },
    {
      key: "stove.dinner",
      label: "Cook dinner",
      emoji: "🍝",
      hours: 2,
      realSeconds: 4.4,
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "cooking", 9);
        if (av.skills.cooking.level < 3 && Math.random() < clamp((3 - av.skills.cooking.level) * 0.2, 0, 0.5)) {
          applyMoodlet(av, "burned_food", globalHour(s));
          adjustStats(av, { hunger: +18, happiness: -8, stress: +6 });
          addLog(s, `${av.name} torched dinner. The kitchen reeks.`, "warn");
          return;
        }
        adjustStats(av, { hunger: +38, happiness: +14, stress: -6, energy: -6 });
        applyMoodlet(av, "full_belly", globalHour(s));
        applyMoodlet(av, "good_meal", globalHour(s));
        addLog(s, `${av.name} served a wonderful dinner.`, "heart");
      },
    },
    {
      key: "stove.bake",
      label: "Bake",
      emoji: "🥧",
      hours: 3,
      realSeconds: 5.5,
      description: "A patient bake. Big cooking gains.",
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "cooking", 12);
        if (av.skills.cooking.level < 3 && Math.random() < clamp((3 - av.skills.cooking.level) * 0.2, 0, 0.5)) {
          applyMoodlet(av, "burned_food", globalHour(s));
          adjustStats(av, { hunger: +14, happiness: -10, stress: +8 });
          addLog(s, `${av.name} pulled out a charcoal brick. Better luck next time.`, "warn");
          return;
        }
        adjustStats(av, { hunger: +28, happiness: +20, stress: -10, fun: +8, energy: -10 });
        applyMoodlet(av, "good_meal", globalHour(s));
        applyMoodlet(av, "inspired", globalHour(s));
        addLog(s, `${av.name} baked something the whole house could smell.`, "heart");
      },
    },
  ],

  plant: [
    {
      key: "plant.water",
      label: "Water it",
      emoji: "💧",
      hours: 1,
      realSeconds: 1.8,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +6, stress: -4, fun: +4 });
        addLog(s, `${av.name} watered the plant.`);
      },
    },
    {
      key: "plant.prune",
      label: "Prune leaves",
      emoji: "🌿",
      hours: 1,
      realSeconds: 2.2,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +8, stress: -6, fun: +5 });
        addLog(s, `${av.name} tidied up the leaves.`);
      },
    },
    {
      key: "plant.talk",
      label: "Talk to plant",
      emoji: "🪴",
      hours: 1,
      realSeconds: 2.5,
      description: "It listens. Sort of. Gentle creativity boost.",
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "creativity", 4);
        adjustStats(av, { happiness: +10, stress: -8, fun: +6, social: +4 });
        applyMoodlet(av, "inspired", globalHour(s));
        addLog(s, `${av.name} had a heart-to-heart with the houseplant.`);
      },
    },
  ],

  table: [
    {
      key: "table.set",
      label: "Set the table",
      emoji: "🍽️",
      hours: 1,
      realSeconds: 2.0,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +6, social: +4, stress: -2 });
        addLog(s, `${av.name} laid out plates and cutlery.`);
      },
    },
    {
      key: "table.eat",
      label: "Eat at the table",
      emoji: "🍴",
      hours: 1,
      realSeconds: 2.5,
      description: "A proper sit-down meal.",
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { hunger: +25, happiness: +14, social: +8, stress: -6 });
        applyMoodlet(av, "full_belly", globalHour(s));
        applyMoodlet(av, "good_meal", globalHour(s));
        addLog(s, `${av.name} sat down for a proper meal.`, "heart");
      },
    },
  ],

  bookshelf: [
    {
      key: "bookshelf.novel",
      label: "Read a novel",
      emoji: "📚",
      hours: 2,
      realSeconds: 4.0,
      description: "Trains creativity. Quietly inspiring.",
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "creativity", 8);
        adjustStats(av, { happiness: +14, stress: -14, fun: +12, energy: -4 });
        applyMoodlet(av, "inspired", globalHour(s));
        addLog(s, `${av.name} curled up with a novel.`);
      },
    },
    {
      key: "bookshelf.study",
      label: "Study from a book",
      emoji: "📖",
      hours: 2,
      realSeconds: 4.2,
      description: "Trains charisma through books on people.",
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "charisma", 8);
        adjustStats(av, { happiness: +8, stress: -8, energy: -8 });
        applyMoodlet(av, "inspired", globalHour(s));
        addLog(s, `${av.name} studied a chapter on conversation.`);
      },
    },
    {
      key: "bookshelf.browse",
      label: "Browse the shelves",
      emoji: "🔖",
      hours: 1,
      realSeconds: 2.5,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +8, stress: -6, fun: +8 });
        addLog(s, `${av.name} browsed the bookshelf.`);
      },
    },
  ],

  rug: [
    {
      key: "rug.admire",
      label: "Admire the rug",
      emoji: "👀",
      hours: 1,
      realSeconds: 2.0,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +6, stress: -4, fun: +4 });
        addLog(s, `${av.name} admired the patterns underfoot.`);
      },
    },
    {
      key: "rug.vacuum",
      label: "Vacuum the rug",
      emoji: "🧹",
      hours: 1,
      realSeconds: 2.5,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +8, stress: -6, hygiene: +4, energy: -6 });
        addLog(s, `${av.name} gave the rug a thorough hoover.`);
      },
    },
    {
      key: "rug.yoga",
      label: "Do yoga",
      emoji: "🧘",
      hours: 2,
      realSeconds: 4.0,
      description: "Trains fitness and dissolves stress.",
      apply: (s, charId) => {
        const av = s[charId];
        gainXp(av, "fitness", 8);
        adjustStats(av, { happiness: +12, stress: -22, fun: +6, energy: -4 });
        addLog(s, `${av.name} flowed through a yoga sequence.`);
      },
    },
  ],

  lamp: [
    {
      key: "lamp.on",
      label: "Turn on",
      emoji: "💡",
      hours: 1,
      realSeconds: 1.5,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +4, stress: -2 });
        addLog(s, `${av.name} flicked the lamp on. Cosy.`);
      },
    },
    {
      key: "lamp.off",
      label: "Turn off",
      emoji: "🌑",
      hours: 1,
      realSeconds: 1.5,
      apply: (s, charId) => {
        const av = s[charId];
        adjustStats(av, { happiness: +2, energy: +2 });
        addLog(s, `${av.name} clicked the lamp off.`);
      },
    },
  ],
};

export function findVerb(kind: FurnitureKind, key: string): Verb | undefined {
  const list = VERBS[kind];
  if (!list) return undefined;
  for (const v of list) {
    if (v.key === key) return v;
  }
  return undefined;
}
