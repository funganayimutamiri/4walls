import { FURNITURE, PROGRESSION_UNLOCKS } from "./catalog";
import {
  addLog, addMemory, adjustBoth, adjustStats, clamp, getState, update,
} from "./state";
import type { GameState, Memory, SpeedMultiplier, StatKey } from "./types";
import { autoApplyStatMoodlets, tickMoodlets } from "./world/moodlets";

// One simulated hour passes per tick. Default cadence at 1× speed: 1500ms.
// Speed 2× = 750ms, 3× = 500ms.
let timer: number | null = null;
const BASE_TICK_MS = 1500;
let currentSpeed: SpeedMultiplier = 1;

// Set while a view that runs its own time is open (the Club). Not saved: it only
// stops home hours ticking, so GameState, the save and the Pause button are
// untouched, and the app isn't rebuilt every 1.5 s underneath the club.
let suspended = false;

export function setClockSuspended(flag: boolean): void {
  suspended = flag;
}

function scheduleTick(): void {
  if (timer !== null) clearInterval(timer);
  const interval = BASE_TICK_MS / currentSpeed;
  timer = window.setInterval(() => {
    if (suspended || getState().time.paused) return;
    advanceHour();
  }, interval);
}

export function startClock(): void {
  if (timer !== null) return;
  currentSpeed = getState().time.speed;
  scheduleTick();
}

export function stopClock(): void {
  if (timer !== null) { clearInterval(timer); timer = null; }
}

export function togglePause(): void {
  update((s) => { s.time.paused = !s.time.paused; });
}

export function setSpeed(s: SpeedMultiplier): void {
  update((d) => { d.time.speed = s; });
  currentSpeed = s;
  scheduleTick();
}

export function advanceHour(): void {
  update((s) => {
    s.time.hour += 1;
    if (s.time.hour >= 24) {
      s.time.hour = 0;
      s.time.day += 1;
      s.relationship.daysTogether += 1;
      // Aging children
      for (const c of s.relationship.children) {
        if (s.time.day % 30 === 0) c.age = clamp(c.age + 1, 0, 18);
      }
      addLog(s, `A new day begins (Day ${s.time.day}).`);
    }

    decay(s);
    ambient(s);
    autoApplyStatMoodlets(s);
    tickMoodlets(s);
    checkUnlocks(s);
    checkMilestones(s);
  });
}

function decay(s: GameState): void {
  // Per-hour passive drift for both avatars.
  const hourly: Partial<Record<StatKey, number>> = {
    energy: -2, hunger: -3, hygiene: -1, happiness: -1, stress: +1,
    fun: -2, social: -2, bladder: -3,
  };
  // Sleeping hours regenerate energy faster.
  const sleeping = s.time.hour >= 0 && s.time.hour < 7;
  if (sleeping) { hourly.energy = +6; hourly.stress = -2; hourly.bladder = -1; }

  adjustBoth(s, hourly);
}

function ambient(s: GameState): void {
  // Furniture in the home gives small ambient bonuses.
  let calm = 0;
  for (const it of s.home.items) {
    const def = FURNITURE[it.kind];
    if (def.kind === "plant" || def.kind === "lamp" || def.kind === "rug") calm += 1;
  }
  if (calm > 0) {
    adjustStats(s.player,  { stress: -Math.min(2, calm * 0.2) });
    adjustStats(s.partner, { stress: -Math.min(2, calm * 0.2) });
  }
}

function checkUnlocks(s: GameState): void {
  for (const u of PROGRESSION_UNLOCKS) {
    if (s.money >= u.threshold && !s.unlockedFurniture.includes(u.kind)) {
      s.unlockedFurniture.push(u.kind);
      addLog(s, `New item unlocked: ${FURNITURE[u.kind].label}.`, "money");
    }
  }
}

function checkMilestones(s: GameState): void {
  const r = s.relationship;
  if (r.stage === "dating" && r.affection >= 80 && r.daysTogether >= 7) {
    r.stage = "engaged";
    addMemory(s, "Got engaged 💍", "milestone");
    addLog(s, "You got engaged!", "heart");
  } else if (r.stage === "engaged" && r.affection >= 90 && r.daysTogether >= 14) {
    r.stage = "married";
    addMemory(s, "Got married 💒", "milestone");
    addLog(s, "You tied the knot.", "heart");
  }
}

// ---- player-driven actions ----

export interface ActionDef {
  id: string;
  label: string;
  cost?: number;             // money cost
  hours?: number;            // ticks consumed (default 1)
  requires?: (s: GameState) => string | null; // returns reason if blocked
  apply: (s: GameState) => void;
}

export const ACTIONS: ActionDef[] = [
  {
    id: "work",
    label: "Go to work (8h)",
    hours: 8,
    requires: (s) => (s.player.stats.energy < 20 ? "Too tired to work." : null),
    apply: (s) => {
      const pay = 120;
      s.money += pay;
      adjustStats(s.player, { energy: -25, stress: +15, hunger: -15, hygiene: -10 });
      addLog(s, `Earned £${pay} from work.`, "money");
    },
  },
  {
    id: "freelance",
    label: "Freelance gig (3h)",
    hours: 3,
    requires: (s) => (s.player.stats.energy < 10 ? "Too tired." : null),
    apply: (s) => {
      const pay = 45;
      s.money += pay;
      adjustStats(s.player, { energy: -10, stress: +6 });
      addLog(s, `Made £${pay} freelancing.`, "money");
    },
  },
  {
    id: "cook",
    label: "Cook a meal (1h)",
    apply: (s) => {
      adjustBoth(s, { hunger: +30, happiness: +6 });
      adjustStats(s.player, { stress: -3 });
      addLog(s, "Cooked dinner together. Smells great.");
    },
  },
  {
    id: "sleep",
    label: "Sleep (8h)",
    hours: 8,
    apply: (s) => {
      adjustBoth(s, { energy: +60, stress: -20 });
      addLog(s, "Slept soundly.");
    },
  },
  {
    id: "shower",
    label: "Shower (1h)",
    apply: (s) => {
      adjustStats(s.player, { hygiene: +40, stress: -5 });
      addLog(s, "Felt refreshed.");
    },
  },
  {
    id: "chat",
    label: "Have a chat (1h)",
    apply: (s) => {
      const lift = traitBoost(s, "extrovert", 2) + traitBoost(s, "romantic", 3);
      s.relationship.affection = clamp(s.relationship.affection + 4 + lift);
      adjustBoth(s, { happiness: +6, stress: -3 });
      addLog(s, "Shared a quiet conversation.", "heart");
    },
  },
  {
    id: "date",
    label: "Date night (3h, £40)",
    hours: 3,
    cost: 40,
    requires: (s) => (s.money < 40 ? "Need £40." : null),
    apply: (s) => {
      s.money -= 40;
      const lift = 8 + traitBoost(s, "romantic", 4);
      s.relationship.affection = clamp(s.relationship.affection + lift);
      adjustBoth(s, { happiness: +12, stress: -8, hunger: +20 });
      addLog(s, `Date night. Affection +${lift}.`, "heart");
      if (s.relationship.affection >= 75) addMemory(s, "An especially good date", "activity");
    },
  },
  {
    id: "exercise",
    label: "Workout (1h)",
    apply: (s) => {
      adjustStats(s.player, { energy: -10, hygiene: -10, stress: -8, happiness: +6 });
      addLog(s, "Got a workout in.");
    },
  },
  {
    id: "rest",
    label: "Relax on sofa (1h)",
    apply: (s) => {
      adjustBoth(s, { stress: -6, happiness: +4, energy: +5 });
      addLog(s, "Curled up on the sofa.");
    },
  },
];

function traitBoost(s: GameState, trait: string, amount: number): number {
  let n = 0;
  if (s.player.traits.includes(trait as never)) n += amount;
  if (s.partner.traits.includes(trait as never)) n += amount;
  return n;
}

export function performAction(actionId: string): void {
  const a = ACTIONS.find((x) => x.id === actionId);
  if (!a) return;
  const s = getState();
  const blocked = a.requires?.(s);
  if (blocked) { update((d) => addLog(d, blocked, "warn")); return; }
  update((d) => a.apply(d));
  const hours = a.hours ?? 1;
  for (let i = 0; i < hours; i++) advanceHour();
}

export function recordWin(amountMoney: number, affectionGain: number, summary: string): void {
  update((s) => {
    s.money += amountMoney;
    s.relationship.affection = clamp(s.relationship.affection + affectionGain);
    adjustBoth(s, { happiness: +8, stress: -4 });
    addLog(s, summary, "heart");
    addMemory(s, summary, "win" as Memory["kind"]);
  });
}
