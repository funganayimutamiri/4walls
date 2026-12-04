import { clear, h } from "./dom";
import { renderTicTacToe } from "./games/tictactoe";
import { renderClubView } from "./club/view";
import { setClockSuspended, startClock, togglePause } from "./sim";
import { formatClock, getState, resetGame, subscribe } from "./state";
import type { GameState, StatKey } from "./types";
import { renderActivitiesView } from "./views/activities";
import { renderAvatarView } from "./views/avatar";
import { renderHomeView } from "./views/home";
import { renderRelationshipView } from "./views/relationship";
import { renderWorldView } from "./views/world";

type Tab = "world" | "home" | "avatar" | "activities" | "relationship" | "play" | "club";

let activeTab: Tab = "world";
let lastSavedAt = Date.now();

const root = document.getElementById("app")!;

function render(state: GameState): void {
  setClockSuspended(activeTab === "club");
  clear(root);
  root.appendChild(renderHud(state));
  root.appendChild(renderStatsPanel(state));

  const view = h("div", { id: "view" }, []);
  root.appendChild(view);

  switch (activeTab) {
    case "world":        renderWorldView(view); break;
    case "home":         renderHomeView(view); break;
    case "avatar":       renderAvatarView(view); break;
    case "activities":   renderActivitiesView(view); break;
    case "relationship": renderRelationshipView(view); break;
    case "play":         renderTicTacToe(view); break;
    case "club":         renderClubView(view); break;
  }

  root.appendChild(renderLogPanel(state));
}

function renderHud(s: GameState): HTMLElement {
  const tabs: { id: Tab; label: string }[] = [
    { id: "world", label: "World" },
    { id: "activities", label: "Activities" },
    { id: "home", label: "Build" },
    { id: "avatar", label: "Avatars" },
    { id: "play", label: "Play" },
    { id: "relationship", label: "Relationship" },
    { id: "club", label: "Club" },
  ];

  return h("div", { class: "panel hud" }, [
    h("div", { class: "row" }, [
      h("span", { class: "clock" }, [formatClock(s.time)]),
      h("button", {
        class: "ghost",
        onclick: () => togglePause(),
        title: s.time.paused ? "Resume" : "Pause",
      }, [s.time.paused ? "▶ Resume" : "⏸ Pause"]),
      h("span", { class: "money" }, [`£${s.money}`]),
    ]),
    h("div", { class: "tabs" },
      tabs.map((t) =>
        h("button", {
          "aria-pressed": activeTab === t.id,
          onclick: () => { activeTab = t.id; render(getState()); },
        }, [t.label]),
      ),
    ),
    h("div", { class: "row" }, [
      h("span", { class: "save-pill" }, [`saved ${secondsAgo(lastSavedAt)}s ago`]),
      h("button", {
        class: "ghost",
        title: "Wipe save and start over",
        onclick: () => { if (confirm("Reset save?")) resetGame(); },
      }, ["Reset"]),
    ]),
  ]);
}

function renderStatsPanel(s: GameState): HTMLElement {
  const block = (label: string, key: StatKey, value: number): HTMLElement =>
    h("div", { class: `stat ${key}` }, [
      h("div", { class: "lbl" }, [
        h("span", {}, [label]),
        h("span", {}, [`${Math.round(value)}`]),
      ]),
      h("div", { class: "bar" }, [
        h("span", { style: `width: ${Math.max(0, Math.min(100, value))}%` }, []),
      ]),
    ]);

  return h("div", { class: "panel col" }, [
    h("div", { class: "row" }, [
      h("h2", { class: "h2 grow" }, [`${s.player.name} & ${s.partner.name}`]),
      h("span", { class: "muted" }, [
        `${s.relationship.stage} · day ${s.relationship.daysTogether} together`,
      ]),
    ]),
    h("div", { class: "row" }, [
      h("div", { class: "col grow" }, [
        h("div", { class: "h3" }, [s.player.name]),
        h("div", { class: "stats" }, [
          block("Energy", "energy", s.player.stats.energy),
          block("Hunger", "hunger", s.player.stats.hunger),
          block("Hygiene", "hygiene", s.player.stats.hygiene),
          block("Happy", "happiness", s.player.stats.happiness),
          block("Stress", "stress", s.player.stats.stress),
        ]),
      ]),
      h("div", { class: "col grow" }, [
        h("div", { class: "h3" }, [s.partner.name]),
        h("div", { class: "stats" }, [
          block("Energy", "energy", s.partner.stats.energy),
          block("Hunger", "hunger", s.partner.stats.hunger),
          block("Hygiene", "hygiene", s.partner.stats.hygiene),
          block("Happy", "happiness", s.partner.stats.happiness),
          block("Stress", "stress", s.partner.stats.stress),
        ]),
      ]),
    ]),
    h("div", { class: "stat affection" }, [
      h("div", { class: "lbl" }, [
        h("span", {}, ["Shared affection"]),
        h("span", {}, [`${Math.round(s.relationship.affection)} / 100`]),
      ]),
      h("div", { class: "bar" }, [
        h("span", { style: `width: ${s.relationship.affection}%` }, []),
      ]),
    ]),
  ]);
}

function renderLogPanel(s: GameState): HTMLElement {
  return h("div", { class: "panel col" }, [
    h("div", { class: "h3" }, ["Activity log"]),
    h("div", { class: "log" },
      s.log.map((entry) =>
        h("div", { class: `entry ${entry.tone ?? ""}` }, [
          h("span", { class: "when muted" }, [`D${entry.day} ${entry.hour}:00 — `]),
          entry.text,
        ]),
      ),
    ),
  ]);
}

function secondsAgo(t: number): number {
  return Math.max(0, Math.floor((Date.now() - t) / 1000));
}

subscribe((s) => {
  lastSavedAt = Date.now();
  render(s);
});
startClock();
