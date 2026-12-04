import { h } from "../dom";
import { ACTIONS, performAction } from "../sim";
import { getState } from "../state";

export function renderActivitiesView(root: HTMLElement): void {
  const s = getState();
  root.appendChild(
    h("div", { class: "panel col" }, [
      h("h2", { class: "h1" }, ["Daily Activities"]),
      h("p", { class: "muted" }, [
        "Pick what you'd like to do. Each action costs in-game time and shifts your stats. Money comes from work and freelancing; affection grows from spending time together.",
      ]),
      h("div", { class: "row", style: "flex-direction: column; align-items: stretch;" },
        ACTIONS.map((a) => {
          const blocked = a.requires?.(s) ?? null;
          const note = blocked ? ` — ${blocked}` : "";
          return h("button", {
            disabled: !!blocked,
            onclick: () => performAction(a.id),
          }, [a.label, note ? h("span", { class: "muted" }, [note]) : ""]);
        }),
      ),
    ]),
  );
}
