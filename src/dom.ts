// Tiny DOM helper to keep view code declarative without pulling in a framework.

type Attrs = Record<string, string | number | boolean | EventListener | null | undefined>;
type Child = Node | string | number | false | null | undefined;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  children: Child[] = [],
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  apply(el, attrs);
  for (const c of children) append(el, c);
  return el;
}

export function svg(tag: string, attrs: Attrs = {}, children: Child[] = []): SVGElement {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    el.setAttribute(k, String(v));
  }
  for (const c of children) append(el, c);
  return el;
}

function apply(el: HTMLElement, attrs: Attrs): void {
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") {
      el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    } else if (k === "class") {
      el.className = String(v);
    } else if (k === "style" && typeof v === "string") {
      el.setAttribute("style", v);
    } else if (k === "html") {
      el.innerHTML = String(v);
    } else if (typeof v === "boolean") {
      if (v) el.setAttribute(k, "");
    } else {
      el.setAttribute(k, String(v));
    }
  }
}

function append(parent: Node, c: Child): void {
  if (c === false || c === null || c === undefined) return;
  parent.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
}

export function clear(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}
