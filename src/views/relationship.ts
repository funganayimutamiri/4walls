import { h } from "../dom";
import { addLog, addMemory, getState, update } from "../state";

export function renderRelationshipView(root: HTMLElement): void {
  const s = getState();
  const r = s.relationship;
  const next = r.stage === "dating" ? "engaged"
             : r.stage === "engaged" ? "married"
             : r.stage === "married" ? "parenting" : "—";

  root.appendChild(
    h("div", { class: "panel col" }, [
      h("h2", { class: "h1" }, ["Relationship"]),
      h("div", { class: "row" }, [
        h("div", { class: "panel grow" }, [
          h("div", { class: "h3" }, ["Status"]),
          h("p", {}, [
            h("b", {}, [r.stage]), ` · ${r.daysTogether} day${r.daysTogether === 1 ? "" : "s"} together`,
          ]),
          h("div", { class: "stat affection" }, [
            h("div", { class: "lbl" }, [
              h("span", {}, ["Affection"]),
              h("span", {}, [`${Math.round(r.affection)}/100`]),
            ]),
            h("div", { class: "bar" }, [
              h("span", { style: `width: ${r.affection}%` }, []),
            ]),
          ]),
          h("p", { class: "muted" }, [`Next milestone: ${next}.`]),
          r.stage === "married" && r.children.length === 0
            ? h("button", { class: "primary", onclick: addChild }, ["Welcome a child"])
            : "",
        ]),
        h("div", { class: "panel grow" }, [
          h("div", { class: "h3" }, ["Children"]),
          r.children.length === 0
            ? h("p", { class: "muted" }, ["No children yet."])
            : h("div", { class: "memories" },
                r.children.map((c) => h("div", { class: "mem" }, [
                  h("span", { class: "when" }, [`age ${c.age}`]),
                  h("span", {}, [c.name]),
                ])),
              ),
        ]),
      ]),
      h("div", { class: "panel" }, [
        h("div", { class: "h3" }, ["Memories"]),
        s.memories.length === 0
          ? h("p", { class: "muted" }, ["No memories yet — go make some."])
          : h("div", { class: "memories" },
              s.memories.map((m) =>
                h("div", { class: "mem" }, [
                  h("span", { class: "when" }, [`D${m.day} ${m.hour}:00`]),
                  h("span", {}, [m.title]),
                ])),
            ),
      ]),
    ]),
  );
}

function addChild(): void {
  const names = ["River", "Sage", "Fern", "Atlas", "Iris", "Wren", "Juno", "Kai"];
  const pick = names[Math.floor(Math.random() * names.length)]!;
  update((s) => {
    s.relationship.children.push({
      id: Math.random().toString(36).slice(2, 10),
      name: pick,
      age: 0,
      bornOnDay: s.time.day,
    });
    s.relationship.stage = "parenting";
    addMemory(s, `Welcomed ${pick} into the family`, "milestone");
    addLog(s, `${pick} was born.`, "heart");
  });
}
