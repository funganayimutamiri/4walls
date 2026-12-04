import { SWATCHES } from "../catalog";
import { h, svg } from "../dom";
import { getState, update } from "../state";
import type {
  Appearance, Avatar, BodyType, EyeColor, EyeShape, Eyewear, FaceShape,
  FacialHair, Freckles, HairStyle, Headwear, Height, Hobby, MouthShape,
  NoseShape, OutfitStyle, PersonalityTrait,
} from "../types";

// ---------- option lists ----------

const HAIRS: HairStyle[] = ["short","long","curly","buzz","bun","wavy","pixie","ponytail","mohawk","afro","sidepart","updo"];
const EYES: EyeColor[] = ["brown","blue","green","hazel","violet","amber","gray"];
const EYE_SHAPES: EyeShape[] = ["almond","round","narrow","upturned","downturned"];
const FACES: FaceShape[] = ["round","oval","angular","heart","square"];
const BODIES: BodyType[] = ["slim","average","stocky"];
const HEIGHTS: Height[] = ["short","average","tall"];
const OUTFITS: OutfitStyle[] = ["casual","formal","cozy","sporty","fancy"];
const FACIAL_HAIRS: FacialHair[] = ["none","stubble","mustache","goatee","beard","fullbeard"];
const EYEWEARS: Eyewear[] = ["none","round","square","sunglasses","monocle","cateye"];
const HEADWEARS: Headwear[] = ["none","beanie","cap","beret","flower","headband","sunhat"];
const FRECKLES: Freckles[] = ["none","light","heavy"];
const NOSE_SHAPES: NoseShape[] = ["small","medium","wide","pointed","button"];
const MOUTH_SHAPES: MouthShape[] = ["auto","smile","open","flat","pout","smirk"];
const TRAITS: PersonalityTrait[] = ["playful","ambitious","lazy","romantic","creative","introvert","extrovert"];
const HOBBIES: Hobby[] = ["gaming","cooking","sports","reading","gardening","music","art"];

const EYE_HEX: Record<EyeColor, string> = {
  brown: "#5b3a26", blue: "#5b8cc7", green: "#6ba36b",
  hazel: "#a07a3c", violet: "#8b6fa6", amber: "#c9881d", gray: "#8b8b95",
};

type Tab = "face" | "hair" | "eyes" | "extras" | "style" | "personality";
const TABS: { id: Tab; label: string }[] = [
  { id: "face", label: "Face" },
  { id: "hair", label: "Hair" },
  { id: "eyes", label: "Eyes" },
  { id: "extras", label: "Extras" },
  { id: "style", label: "Style" },
  { id: "personality", label: "Vibes" },
];

const activeTab: Record<"player" | "partner", Tab> = { player: "face", partner: "face" };

// ---------- entry ----------

export function renderAvatarView(root: HTMLElement): void {
  root.appendChild(
    h("div", { class: "panel col" }, [
      h("h2", { class: "h1" }, ["Avatar Studio"]),
      h("p", { class: "muted" }, [
        "Sculpt every detail. Live preview updates instantly. Click ",
        h("b", {}, ["🎲 Randomise"]),
        " to surprise yourself, or ",
        h("b", {}, ["⇄ Match partner"]),
        " to copy the other side's look as a starting point.",
      ]),
      h("div", { class: "avatar-grid" }, [
        renderAvatarCard("player"),
        renderAvatarCard("partner"),
      ]),
    ]),
  );
}

function renderAvatarCard(id: "player" | "partner"): HTMLElement {
  const av = getState()[id];
  const tab = activeTab[id];

  return h("div", { class: "panel avatar-card" }, [
    h("div", { class: "avatar-stage" }, [renderAvatarSvg(av, id)]),
    h("div", { class: "avatar-name-row" }, [
      h("input", {
        type: "text",
        value: av.name,
        oninput: (e: Event) => {
          const v = (e.target as HTMLInputElement).value;
          update((s) => { s[id].name = v; });
        },
      }),
      h("input", {
        type: "text",
        value: av.pronouns,
        placeholder: "pronouns",
        oninput: (e: Event) => {
          const v = (e.target as HTMLInputElement).value;
          update((s) => { s[id].pronouns = v; });
        },
      }),
    ]),
    h("div", { class: "avatar-actions" }, [
      h("button", { class: "ghost", onclick: () => randomise(id) }, ["🎲 Randomise"]),
      h("button", { class: "ghost", onclick: () => copyFromOther(id) }, ["⇄ Match partner"]),
    ]),
    h("div", { class: "tabs-mini" },
      TABS.map((t) =>
        h("button", {
          "aria-pressed": tab === t.id,
          onclick: () => { activeTab[id] = t.id; update(() => {}); },
        }, [t.label]),
      ),
    ),
    renderTab(id, tab),
  ]);
}

// ---------- tabs ----------

function renderTab(id: "player" | "partner", tab: Tab): HTMLElement {
  const av = getState()[id];
  const set = (mut: (a: Appearance) => void) =>
    update((s) => { mut(s[id].appearance); });

  switch (tab) {
    case "face": return renderFaceTab(av, set);
    case "hair": return renderHairTab(av, set);
    case "eyes": return renderEyesTab(av, set);
    case "extras": return renderExtrasTab(av, set);
    case "style": return renderStyleTab(av, set);
    case "personality": return renderPersonalityTab(id, av);
  }
}

function renderFaceTab(av: Avatar, set: (m: (a: Appearance) => void) => void): HTMLElement {
  const a = av.appearance;
  return h("div", { class: "col" }, [
    field("Face shape",
      chips(FACES, a.face, (v) => set((x) => { x.face = v; }))),
    field("Skin tone",
      h("div", {}, [
        swatchGrid(SWATCHES.skin, a.skin, (c) => set((x) => { x.skin = c; })),
        colorPicker(a.skin, (c) => set((x) => { x.skin = c; })),
      ])),
    field("Freckles",
      chips(FRECKLES, a.freckles, (v) => set((x) => { x.freckles = v; }))),
    field("Nose",
      chips(NOSE_SHAPES, a.noseShape, (v) => set((x) => { x.noseShape = v; }))),
    field("Body",
      chips(BODIES, a.body, (v) => set((x) => { x.body = v; }))),
    field("Height",
      chips(HEIGHTS, a.height, (v) => set((x) => { x.height = v; }))),
  ]);
}

function renderHairTab(av: Avatar, set: (m: (a: Appearance) => void) => void): HTMLElement {
  const a = av.appearance;
  return h("div", { class: "col" }, [
    field("Hair style",
      chips(HAIRS, a.hair, (v) => set((x) => { x.hair = v; }))),
    field("Hair colour",
      h("div", {}, [
        swatchGrid(SWATCHES.hair, a.hairColor, (c) => set((x) => { x.hairColor = c; })),
        colorPicker(a.hairColor, (c) => set((x) => { x.hairColor = c; })),
      ])),
    field("Facial hair",
      chips(FACIAL_HAIRS, a.facialHair, (v) => set((x) => { x.facialHair = v; }))),
    field("Eyebrow thickness",
      slider(a.browThickness, (n) => set((x) => { x.browThickness = n; }))),
  ]);
}

function renderEyesTab(av: Avatar, set: (m: (a: Appearance) => void) => void): HTMLElement {
  const a = av.appearance;
  return h("div", { class: "col" }, [
    field("Eye colour",
      chips(EYES, a.eyes, (v) => set((x) => { x.eyes = v; }))),
    field("Eye shape",
      chips(EYE_SHAPES, a.eyeShape, (v) => set((x) => { x.eyeShape = v; }))),
    field("Eye size",
      slider(a.eyeSize, (n) => set((x) => { x.eyeSize = n; }))),
    field("Eye spacing",
      slider(a.eyeSpacing, (n) => set((x) => { x.eyeSpacing = n; }))),
    field("Eyewear",
      chips(EYEWEARS, a.eyewear, (v) => set((x) => { x.eyewear = v; }))),
  ]);
}

function renderExtrasTab(av: Avatar, set: (m: (a: Appearance) => void) => void): HTMLElement {
  const a = av.appearance;
  return h("div", { class: "col" }, [
    field("Mouth expression",
      chips(MOUTH_SHAPES, a.mouthShape, (v) => set((x) => { x.mouthShape = v; }))),
    field("Mouth width",
      slider(a.mouthWidth, (n) => set((x) => { x.mouthWidth = n; }))),
    field("Lip colour",
      h("div", {}, [
        swatchGrid(SWATCHES.lip, a.lipColor, (c) => set((x) => { x.lipColor = c; })),
        colorPicker(a.lipColor, (c) => set((x) => { x.lipColor = c; })),
      ])),
    field("Headwear",
      chips(HEADWEARS, a.headwear, (v) => set((x) => { x.headwear = v; }))),
  ]);
}

function renderStyleTab(av: Avatar, set: (m: (a: Appearance) => void) => void): HTMLElement {
  const a = av.appearance;
  return h("div", { class: "col" }, [
    field("Outfit",
      chips(OUTFITS, a.outfit, (v) => set((x) => { x.outfit = v; }))),
    field("Outfit colour",
      h("div", {}, [
        swatchGrid(SWATCHES.outfit, a.outfitColor, (c) => set((x) => { x.outfitColor = c; })),
        colorPicker(a.outfitColor, (c) => set((x) => { x.outfitColor = c; })),
      ])),
  ]);
}

function renderPersonalityTab(id: "player" | "partner", av: Avatar): HTMLElement {
  return h("div", { class: "col" }, [
    field("Traits (max 3)",
      multiPicker(TRAITS, av.traits as string[], 3, (next) =>
        update((s) => { s[id].traits = next as PersonalityTrait[]; }))),
    field("Hobbies (max 3)",
      multiPicker(HOBBIES, av.hobbies as string[], 3, (next) =>
        update((s) => { s[id].hobbies = next as Hobby[]; }))),
    h("p", { class: "muted" }, [
      "Traits subtly affect outcomes — ", h("b", {}, ["ambitious"]),
      " makes the partner play tic-tac-toe with minimax (very tough), ",
      h("b", {}, ["romantic"]), " gives bigger date-night affection, ",
      h("b", {}, ["creative"]), " adds a beret, ",
      h("b", {}, ["playful"]), " adds randomness, etc.",
    ]),
  ]);
}

// ---------- shared widgets ----------

function field(label: string, body: HTMLElement | string): HTMLElement {
  return h("div", { class: "field" }, [
    h("div", { class: "field-label" }, [h("span", {}, [label])]),
    typeof body === "string" ? h("div", {}, [body]) : body,
  ]);
}

function chips<T extends string>(opts: T[], current: T, onPick: (v: T) => void): HTMLElement {
  return h("div", { class: "chips" },
    opts.map((o) =>
      h("button", {
        class: "chip",
        "aria-pressed": o === current,
        onclick: () => onPick(o),
      }, [o]),
    ),
  );
}

function swatchGrid(colors: string[], selected: string, onPick: (c: string) => void): HTMLElement {
  return h("div", { class: "swatches" },
    colors.map((c) =>
      h("button", {
        class: "swatch",
        "aria-pressed": c === selected,
        style: `background:${c}`,
        title: c,
        onclick: () => onPick(c),
      }, []),
    ),
  );
}

function colorPicker(current: string, onPick: (c: string) => void): HTMLElement {
  return h("div", { class: "color-picker-row" }, [
    h("input", {
      type: "color",
      value: current,
      oninput: (e: Event) => onPick((e.target as HTMLInputElement).value),
    }),
    h("input", {
      type: "text",
      value: current.toUpperCase(),
      maxlength: 7,
      oninput: (e: Event) => {
        const v = (e.target as HTMLInputElement).value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(v)) onPick(v.toLowerCase());
      },
    }),
  ]);
}

function slider(value: number, onChange: (v: number) => void): HTMLElement {
  return h("div", { class: "slider-field" }, [
    h("input", {
      type: "range",
      min: 0,
      max: 100,
      value: Math.round(value),
      oninput: (e: Event) => onChange(Number((e.target as HTMLInputElement).value)),
    }),
  ]);
}

function multiPicker(
  options: string[], current: string[], max: number, onChange: (v: string[]) => void,
): HTMLElement {
  return h("div", { class: "chips" },
    options.map((o) => {
      const active = current.includes(o);
      return h("button", {
        class: "chip",
        "aria-pressed": active,
        onclick: () => {
          let next = active ? current.filter((x) => x !== o) : [...current, o];
          if (next.length > max) next = next.slice(next.length - max);
          onChange(next);
        },
      }, [o]);
    }),
  );
}

// ---------- randomise / copy ----------

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]!; }

function randomise(id: "player" | "partner"): void {
  update((s) => {
    s[id].appearance = {
      skin: pick(SWATCHES.skin),
      hairColor: pick(SWATCHES.hair),
      hair: pick(HAIRS),
      eyes: pick(EYES),
      eyeShape: pick(EYE_SHAPES),
      face: pick(FACES),
      body: pick(BODIES),
      height: pick(HEIGHTS),
      outfitColor: pick(SWATCHES.outfit),
      outfit: pick(OUTFITS),
      facialHair: Math.random() < 0.4 ? pick(FACIAL_HAIRS) : "none",
      eyewear: Math.random() < 0.35 ? pick(EYEWEARS) : "none",
      headwear: Math.random() < 0.35 ? pick(HEADWEARS) : "none",
      freckles: pick(FRECKLES),
      noseShape: pick(NOSE_SHAPES),
      mouthShape: "auto",
      lipColor: pick(SWATCHES.lip),
      eyeSize: 30 + Math.random() * 50,
      eyeSpacing: 30 + Math.random() * 50,
      mouthWidth: 30 + Math.random() * 50,
      browThickness: 20 + Math.random() * 70,
    };
  });
}

function copyFromOther(id: "player" | "partner"): void {
  update((s) => {
    const other = id === "player" ? s.partner : s.player;
    s[id].appearance = { ...other.appearance };
  });
}

// ---------- SVG renderer ----------

function renderAvatarSvg(av: Avatar, key: string): SVGElement {
  const a = av.appearance;

  // Proportions
  const hScale = a.height === "short" ? 0.92 : a.height === "tall" ? 1.06 : 1.0;
  const bodyW = a.body === "slim" ? 60 : a.body === "stocky" ? 96 : 78;
  const faceDims = faceShape(a.face);
  const faceW = faceDims.w;
  const faceH = faceDims.h * hScale;
  const cx = 100, cy = 86;

  const skin = a.skin;
  const skinDark = shade(skin, -22);
  const skinLight = shade(skin, +12);
  const cheekColor = shade(skin, +24);
  const outfitDark = shade(a.outfitColor, -28);
  const outfitHi = shade(a.outfitColor, +22);

  const eye = EYE_HEX[a.eyes];

  // Eye geometry: spacing & size driven by sliders.
  const baseSpacing = 14;
  const spacing = baseSpacing + ((a.eyeSpacing - 50) / 50) * 8; // 6..22
  const eyeRX = 6 + ((a.eyeSize - 50) / 50) * 3; // 3..9
  const eyeRY = 4 + ((a.eyeSize - 50) / 50) * 2; // 2..6
  const eyeLX = cx - spacing, eyeRXc = cx + spacing, eyeY = cy + 4;

  // Mouth geometry
  const mouthW = 12 + ((a.mouthWidth - 50) / 50) * 8; // 4..20

  const browW = 10 + (a.browThickness / 100) * 14; // 10..24 (used as rough span)
  const browStroke = 2 + (a.browThickness / 100) * 2.4; // 2..4.4

  const happiness = av.stats.happiness;
  const stress = av.stats.stress;

  const skinGradId = `skin-${key}`;
  const lipGradId = `lip-${key}`;

  // Height comes from CSS (.avatar-stage svg); "auto" isn't a valid SVG attribute.
  return svg("svg", { viewBox: "0 0 200 280", width: "100%" }, [
    // gradient defs
    svg("defs", {}, [
      svg("radialGradient", { id: skinGradId, cx: "0.4", cy: "0.35", r: "0.75" }, [
        svg("stop", { offset: "0%", "stop-color": skinLight }),
        svg("stop", { offset: "70%", "stop-color": skin }),
        svg("stop", { offset: "100%", "stop-color": skinDark }),
      ]),
      svg("linearGradient", { id: lipGradId, x1: "0", y1: "0", x2: "0", y2: "1" }, [
        svg("stop", { offset: "0%", "stop-color": shade(a.lipColor, -10) }),
        svg("stop", { offset: "100%", "stop-color": a.lipColor }),
      ]),
    ]),

    // ground shadow
    svg("ellipse", { cx: 100, cy: 264, rx: 56, ry: 5, fill: "rgba(0,0,0,0.10)" }),

    // legs
    svg("rect", { x: 100 - bodyW / 4 - 4, y: 234, width: 14, height: 22, fill: "#3b3a44", rx: 3 }),
    svg("rect", { x: 100 + bodyW / 4 - 10, y: 234, width: 14, height: 22, fill: "#3b3a44", rx: 3 }),
    svg("ellipse", { cx: 100 - bodyW / 4 + 3, cy: 258, rx: 11, ry: 4, fill: "#1f1a1a" }),
    svg("ellipse", { cx: 100 + bodyW / 4 - 3, cy: 258, rx: 11, ry: 4, fill: "#1f1a1a" }),

    // arms
    svg("rect", { x: 100 - bodyW / 2 - 12, y: 152, width: 14, height: 78, rx: 7, fill: a.outfitColor }),
    svg("rect", { x: 100 + bodyW / 2 - 2, y: 152, width: 14, height: 78, rx: 7, fill: a.outfitColor }),
    svg("circle", { cx: 100 - bodyW / 2 - 5, cy: 232, r: 7, fill: skin }),
    svg("circle", { cx: 100 + bodyW / 2 + 5, cy: 232, r: 7, fill: skin }),

    // torso
    svg("rect", {
      x: 100 - bodyW / 2, y: 146, width: bodyW, height: 96,
      rx: 14, fill: a.outfitColor,
    }),
    svg("rect", {
      x: 100 + bodyW / 4, y: 146, width: bodyW / 4, height: 96,
      rx: 14, fill: outfitDark, opacity: 0.35,
    }),
    outfitDetail(a.outfit, a.outfitColor, outfitHi, outfitDark, av.traits),

    // neck
    svg("rect", { x: 92, y: 130, width: 16, height: 22, fill: skin }),
    svg("rect", { x: 100, y: 130, width: 8, height: 22, fill: skinDark, opacity: 0.35 }),
    // collar shadow
    svg("ellipse", { cx: 100, cy: 148, rx: 16, ry: 3, fill: "rgba(0,0,0,0.18)" }),

    // head — gradient-filled
    svg("ellipse", {
      cx, cy, rx: faceW, ry: faceH,
      fill: `url(#${skinGradId})`,
      stroke: "rgba(0,0,0,0.10)",
    }),
    // jaw shading via overlay
    jawShadow(a.face, faceW, faceH, skinDark),

    // ears
    svg("ellipse", { cx: cx - faceW + 2, cy: cy + 4, rx: 6, ry: 10, fill: skin, stroke: "rgba(0,0,0,0.08)" }),
    svg("ellipse", { cx: cx + faceW - 2, cy: cy + 4, rx: 6, ry: 10, fill: skin, stroke: "rgba(0,0,0,0.08)" }),

    // freckles (under hair, over face)
    freckles(a.freckles, cx, cy, faceW, skinDark),

    // hair (back layer for long styles)
    hairBack(a.hair, a.hairColor, faceW, faceH, cx, cy),
    // hair (front)
    hairFront(a.hair, a.hairColor, faceW, faceH, cx, cy),

    // eyebrows
    eyebrows(a.hairColor, stress, eyeLX, eyeRXc, browStroke, browW),

    // eyes (sclera + iris + pupil + highlight + animated lid)
    eyeGroup(eyeLX, eyeY, eyeRX, eyeRY, eye, a.eyeShape, "a", skin),
    eyeGroup(eyeRXc, eyeY, eyeRX, eyeRY, eye, a.eyeShape, "b", skin),

    // nose
    nose(a.noseShape, cx, cy, skinDark),

    // cheeks
    svg("ellipse", { cx: cx - 18, cy: cy + 16, rx: 7, ry: 3.5, fill: cheekColor, opacity: 0.5 }),
    svg("ellipse", { cx: cx + 18, cy: cy + 16, rx: 7, ry: 3.5, fill: cheekColor, opacity: 0.5 }),

    // mouth
    mouthEl(a.mouthShape, happiness, mouthW, cx, cy, lipGradId, a.lipColor),

    // facial hair
    facialHairEl(a.facialHair, a.hairColor, cx, cy, faceW, faceH),

    // eyewear (over eyes)
    eyewearEl(a.eyewear, eyeLX, eyeRXc, eyeY, eyeRX, eyeRY),

    // headwear (over hair)
    headwearEl(a.headwear, a.hairColor, cx, cy, faceW, faceH),

    // legacy trait flair (heart) on top
    traitFlair(av.traits, cx),

    // nameplate
    svg("rect", { x: 50, y: 268, width: 100, height: 12, rx: 6, fill: "#fff", stroke: "rgba(0,0,0,0.1)" }),
    svg("text", { x: 100, y: 277, "text-anchor": "middle", "font-size": 9, "font-weight": 700, fill: "#2b2a33" }, [av.name]),
  ]);
}

function faceShape(face: FaceShape): { w: number; h: number } {
  switch (face) {
    case "round":   return { w: 56, h: 58 };
    case "oval":    return { w: 50, h: 62 };
    case "angular": return { w: 46, h: 60 };
    case "heart":   return { w: 54, h: 60 };
    case "square":  return { w: 54, h: 56 };
  }
}

function jawShadow(face: FaceShape, fw: number, fh: number, dark: string): SVGElement {
  if (face === "angular" || face === "square") {
    return svg("path", {
      d: `M ${100 - fw + 6} ${86 + fh - 16} Q 100 ${86 + fh + 4} ${100 + fw - 6} ${86 + fh - 16}`,
      stroke: dark, "stroke-width": 1.4, fill: "none", opacity: 0.4,
    });
  }
  return svg("g", {}, []);
}

// ---------- hair ----------

function hairBack(style: HairStyle, color: string, fw: number, fh: number, cx: number, cy: number): SVGElement {
  const dark = shade(color, -18);
  switch (style) {
    case "long":
      return svg("path", {
        d: `M ${cx - fw - 2} ${cy - fh + 12} Q ${cx} ${cy - fh - 12} ${cx + fw + 2} ${cy - fh + 12}
            L ${cx + fw + 6} ${cy + fh + 60} L ${cx - fw - 6} ${cy + fh + 60} Z`,
        fill: color, opacity: 0.95,
      });
    case "ponytail":
      return svg("g", {}, [
        svg("path", { d: `M ${cx + fw - 4} ${cy - 10} Q ${cx + fw + 24} ${cy + 20} ${cx + fw + 18} ${cy + 70}`, stroke: color, "stroke-width": 16, fill: "none", "stroke-linecap": "round" }),
        svg("circle", { cx: cx + fw + 18, cy: cy + 70, r: 8, fill: dark }),
      ]);
    case "wavy":
      return svg("path", {
        d: `M ${cx - fw - 4} ${cy - fh + 16} Q ${cx} ${cy - fh - 8} ${cx + fw + 4} ${cy - fh + 16}
            Q ${cx + fw + 6} ${cy + 30} ${cx + fw - 4} ${cy + fh + 14}
            L ${cx - fw + 4} ${cy + fh + 14} Q ${cx - fw - 6} ${cy + 30} ${cx - fw - 4} ${cy - fh + 16} Z`,
        fill: color, opacity: 0.96,
      });
    case "afro":
      return svg("circle", { cx, cy: cy - fh + 14, r: fw + 18, fill: color });
    default:
      return svg("g", {}, []);
  }
}

function hairFront(style: HairStyle, color: string, fw: number, fh: number, cx: number, cy: number): SVGElement {
  const dark = shade(color, -18);
  const top = cy - fh;
  switch (style) {
    case "buzz":
      return svg("path", {
        d: `M ${cx - fw} ${top + 18} Q ${cx} ${top - 4} ${cx + fw} ${top + 18}
            L ${cx + fw - 4} ${top + 28} Q ${cx} ${top + 8} ${cx - fw + 4} ${top + 28} Z`,
        fill: color, opacity: 0.95,
      });
    case "short":
      return svg("path", {
        d: `M ${cx - fw} ${top + 14} Q ${cx} ${top - 14} ${cx + fw} ${top + 14}
            L ${cx + fw - 4} ${top + 36} Q ${cx} ${top + 4} ${cx - fw + 4} ${top + 36} Z`,
        fill: color,
      });
    case "long":
      return svg("path", {
        d: `M ${cx - fw - 2} ${top + 8} Q ${cx} ${top - 18} ${cx + fw + 2} ${top + 8}
            L ${cx + fw - 6} ${top + 32} Q ${cx} ${top + 6} ${cx - fw + 6} ${top + 32} Z`,
        fill: color,
      });
    case "curly":
      return svg("g", {}, [
        svg("circle", { cx: cx - 24, cy: top + 6, r: 16, fill: color }),
        svg("circle", { cx, cy: top - 4, r: 22, fill: color }),
        svg("circle", { cx: cx + 24, cy: top + 6, r: 16, fill: color }),
        svg("circle", { cx: cx - 36, cy: top + 22, r: 12, fill: color }),
        svg("circle", { cx: cx + 36, cy: top + 22, r: 12, fill: color }),
      ]);
    case "bun":
      return svg("g", {}, [
        svg("path", {
          d: `M ${cx - fw} ${top + 14} Q ${cx} ${top - 8} ${cx + fw} ${top + 14}
              L ${cx + fw - 4} ${top + 36} Q ${cx} ${top + 4} ${cx - fw + 4} ${top + 36} Z`,
          fill: color,
        }),
        svg("circle", { cx, cy: top - 18, r: 16, fill: color }),
        svg("circle", { cx, cy: top - 18, r: 10, fill: dark, opacity: 0.4 }),
      ]);
    case "wavy":
      return svg("path", {
        d: `M ${cx - fw - 4} ${top + 14} Q ${cx - 18} ${top - 8} ${cx} ${top - 6}
            Q ${cx + 18} ${top - 8} ${cx + fw + 4} ${top + 14}
            Q ${cx + fw} ${top + 28} ${cx + fw - 12} ${top + 38}
            Q ${cx} ${top + 8} ${cx - fw + 12} ${top + 38}
            Q ${cx - fw} ${top + 28} ${cx - fw - 4} ${top + 14} Z`,
        fill: color, opacity: 0.96,
      });
    case "pixie":
      return svg("path", {
        d: `M ${cx - fw} ${top + 16} Q ${cx - 10} ${top - 6} ${cx + 8} ${top + 4}
            Q ${cx + 22} ${top + 14} ${cx + fw} ${top + 18}
            L ${cx + fw - 6} ${top + 34} Q ${cx} ${top + 14} ${cx - fw + 4} ${top + 34} Z`,
        fill: color,
      });
    case "ponytail":
      return svg("path", {
        d: `M ${cx - fw} ${top + 16} Q ${cx} ${top - 10} ${cx + fw} ${top + 16}
            L ${cx + fw - 6} ${top + 34} Q ${cx} ${top + 8} ${cx - fw + 6} ${top + 34} Z`,
        fill: color,
      });
    case "mohawk":
      return svg("g", {}, [
        svg("path", {
          d: `M ${cx - 8} ${top + 22} L ${cx - 14} ${top - 22} L ${cx} ${top - 28} L ${cx + 14} ${top - 22} L ${cx + 8} ${top + 22} Z`,
          fill: color,
        }),
        svg("path", {
          d: `M ${cx - fw} ${top + 24} Q ${cx} ${top + 14} ${cx + fw} ${top + 24} L ${cx + fw - 6} ${top + 34} Q ${cx} ${top + 28} ${cx - fw + 6} ${top + 34} Z`,
          fill: dark, opacity: 0.7,
        }),
      ]);
    case "afro":
      return svg("g", {}, [
        svg("circle", { cx, cy: top + 4, r: fw + 6, fill: color }),
      ]);
    case "sidepart":
      return svg("g", {}, [
        svg("path", {
          d: `M ${cx - fw} ${top + 16} Q ${cx} ${top - 8} ${cx + fw} ${top + 16}
              L ${cx + fw - 4} ${top + 36} Q ${cx} ${top + 4} ${cx - fw + 4} ${top + 36} Z`,
          fill: color,
        }),
        svg("path", {
          d: `M ${cx - 18} ${top + 8} Q ${cx + 8} ${top + 20} ${cx + fw - 6} ${top + 18}`,
          stroke: dark, "stroke-width": 2, fill: "none", opacity: 0.6,
        }),
      ]);
    case "updo":
      return svg("g", {}, [
        svg("path", {
          d: `M ${cx - fw + 4} ${top + 18} Q ${cx} ${top - 4} ${cx + fw - 4} ${top + 18}
              L ${cx + fw - 8} ${top + 32} Q ${cx} ${top + 6} ${cx - fw + 8} ${top + 32} Z`,
          fill: color,
        }),
        svg("ellipse", { cx, cy: top - 14, rx: 22, ry: 14, fill: color }),
        svg("ellipse", { cx, cy: top - 14, rx: 14, ry: 8, fill: dark, opacity: 0.45 }),
      ]);
  }
}

// ---------- eyebrows ----------

function eyebrows(color: string, stress: number, lx: number, rx: number, sw: number, span: number): SVGElement {
  const tilt = Math.max(0, Math.min(6, (stress - 30) / 12));
  const half = span / 2;
  const left = `M ${lx - half} ${72 - tilt} Q ${lx} ${68} ${lx + half} ${72 + tilt}`;
  const right = `M ${rx - half} ${72 + tilt} Q ${rx} ${68} ${rx + half} ${72 - tilt}`;
  return svg("g", {}, [
    svg("path", { d: left, stroke: color, "stroke-width": sw, fill: "none", "stroke-linecap": "round" }),
    svg("path", { d: right, stroke: color, "stroke-width": sw, fill: "none", "stroke-linecap": "round" }),
  ]);
}

// ---------- eyes ----------

function eyeGroup(
  ex: number, ey: number, rx: number, ry: number, color: string,
  shape: EyeShape, key: string, skin: string,
): SVGElement {
  const sclera: Record<string, string | number> = { cx: ex, cy: ey, rx, ry, fill: "#fff" };
  let lashPath = "";
  let liftY = 0;
  switch (shape) {
    case "round": sclera.rx = rx + 1; sclera.ry = ry + 2; break;
    case "narrow": sclera.ry = ry - 1.5; break;
    case "upturned":
      sclera.ry = ry - 0.4;
      liftY = -1.4;
      lashPath = `M ${ex - rx} ${ey} Q ${ex} ${ey - ry - 2} ${ex + rx + 1} ${ey - 1.5}`;
      break;
    case "downturned":
      sclera.ry = ry - 0.4;
      lashPath = `M ${ex - rx - 1} ${ey - 1.5} Q ${ex} ${ey - ry - 2} ${ex + rx} ${ey + 1}`;
      break;
    case "almond": default: break;
  }
  return svg("g", {}, [
    svg("ellipse", sclera),
    // iris
    svg("circle", { cx: ex, cy: ey + liftY, r: ry - 0.2, fill: color }),
    svg("circle", { cx: ex, cy: ey + liftY, r: 1.6, fill: "#1a1a1a" }),
    svg("circle", { cx: ex + 1.2, cy: ey + liftY - 1, r: 0.7, fill: "#fff" }),
    lashPath ? svg("path", { d: lashPath, stroke: "#2b2a33", "stroke-width": 1.2, fill: "none" }) : svg("g", {}, []),
    // animated eyelid for blink
    svg("ellipse", {
      cx: ex, cy: ey, rx: rx + 0.5, ry: ry + 1,
      fill: skin, class: `eyelid ${key === "b" ? "b" : ""}`,
    }),
  ]);
}

// ---------- nose ----------

function nose(shape: NoseShape, cx: number, cy: number, dark: string): SVGElement {
  switch (shape) {
    case "small":
      return svg("path", { d: `M ${cx} ${cy + 8} Q ${cx + 1} ${cy + 14} ${cx} ${cy + 16}`, stroke: dark, "stroke-width": 1.3, fill: "none", "stroke-linecap": "round" });
    case "wide":
      return svg("g", {}, [
        svg("path", { d: `M ${cx - 4} ${cy + 14} Q ${cx} ${cy + 22} ${cx + 4} ${cy + 14}`, stroke: dark, "stroke-width": 1.4, fill: "none" }),
        svg("circle", { cx: cx - 2, cy: cy + 16, r: 1.2, fill: dark, opacity: 0.4 }),
        svg("circle", { cx: cx + 2, cy: cy + 16, r: 1.2, fill: dark, opacity: 0.4 }),
      ]);
    case "pointed":
      return svg("path", { d: `M ${cx} ${cy + 6} L ${cx + 3} ${cy + 20} L ${cx - 3} ${cy + 20} Z`, fill: "none", stroke: dark, "stroke-width": 1.4 });
    case "button":
      return svg("circle", { cx, cy: cy + 16, r: 3, fill: dark, opacity: 0.35 });
    case "medium":
    default:
      return svg("path", { d: `M ${cx} ${cy + 8} Q ${cx + 2} ${cy + 18} ${cx} ${cy + 20} Q ${cx - 3} ${cy + 22} ${cx} ${cy + 20}`, stroke: dark, "stroke-width": 1.4, fill: "none", "stroke-linecap": "round" });
  }
}

// ---------- mouth ----------

function mouthEl(
  shape: MouthShape, happiness: number, w: number,
  cx: number, cy: number, lipGradId: string, lipColor: string,
): SVGElement {
  const my = cy + 28;
  const half = w / 2;

  let effective: MouthShape = shape;
  if (shape === "auto") {
    effective = happiness >= 70 ? "open"
              : happiness >= 40 ? "smile"
              : happiness >= 20 ? "flat"
              : "pout";
  }

  switch (effective) {
    case "open":
      return svg("g", {}, [
        svg("path", { d: `M ${cx - half} ${my - 1} Q ${cx} ${my + 12} ${cx + half} ${my - 1} Q ${cx} ${my + 4} ${cx - half} ${my - 1} Z`, fill: `url(#${lipGradId})`, stroke: shade(lipColor, -25), "stroke-width": 1 }),
        svg("path", { d: `M ${cx - half + 2} ${my + 1} Q ${cx} ${my + 7} ${cx + half - 2} ${my + 1}`, fill: "#fff", opacity: 0.9 }),
      ]);
    case "smile":
      return svg("path", { d: `M ${cx - half} ${my - 1} Q ${cx} ${my + 7} ${cx + half} ${my - 1}`, fill: "none", stroke: lipColor, "stroke-width": 2.4, "stroke-linecap": "round" });
    case "flat":
      return svg("path", { d: `M ${cx - half} ${my} L ${cx + half} ${my}`, fill: "none", stroke: lipColor, "stroke-width": 2.4, "stroke-linecap": "round" });
    case "pout":
      return svg("g", {}, [
        svg("ellipse", { cx, cy: my + 1, rx: half, ry: 3, fill: lipColor }),
        svg("path", { d: `M ${cx - half + 1} ${my + 1} Q ${cx} ${my + 4} ${cx + half - 1} ${my + 1}`, stroke: shade(lipColor, -25), "stroke-width": 1, fill: "none" }),
      ]);
    case "smirk":
      return svg("path", { d: `M ${cx - half} ${my + 2} Q ${cx} ${my + 5} ${cx + half} ${my - 4}`, fill: "none", stroke: lipColor, "stroke-width": 2.4, "stroke-linecap": "round" });
  }
  return svg("g", {}, []);
}

// ---------- facial hair ----------

function facialHairEl(style: FacialHair, color: string, cx: number, cy: number, fw: number, fh: number): SVGElement {
  if (style === "none") return svg("g", {}, []);
  const my = cy + 28;
  const dark = shade(color, -10);
  switch (style) {
    case "stubble":
      return svg("g", {}, Array.from({ length: 24 }, (_, i) => {
        const ax = cx - 18 + (i % 6) * 7;
        const ay = my + 4 + Math.floor(i / 6) * 5;
        return svg("circle", { cx: ax, cy: ay, r: 0.7, fill: dark, opacity: 0.55 });
      }));
    case "mustache":
      return svg("path", {
        d: `M ${cx - 16} ${my - 4} Q ${cx - 8} ${my - 8} ${cx} ${my - 4} Q ${cx + 8} ${my - 8} ${cx + 16} ${my - 4} Q ${cx + 8} ${my} ${cx} ${my - 2} Q ${cx - 8} ${my} ${cx - 16} ${my - 4} Z`,
        fill: color, stroke: dark, "stroke-width": 0.8,
      });
    case "goatee":
      return svg("path", {
        d: `M ${cx - 8} ${my + 8} Q ${cx} ${my + 22} ${cx + 8} ${my + 8} Q ${cx} ${my + 14} ${cx - 8} ${my + 8} Z`,
        fill: color,
      });
    case "beard":
      return svg("path", {
        d: `M ${cx - 22} ${my - 2} Q ${cx} ${my + 28} ${cx + 22} ${my - 2}
            L ${cx + 18} ${my + 4} Q ${cx} ${my + 18} ${cx - 18} ${my + 4} Z`,
        fill: color, opacity: 0.95,
      });
    case "fullbeard":
      return svg("path", {
        d: `M ${cx - fw + 6} ${cy + 6} Q ${cx - fw + 2} ${cy + fh + 4} ${cx} ${cy + fh + 14}
            Q ${cx + fw - 2} ${cy + fh + 4} ${cx + fw - 6} ${cy + 6}
            L ${cx + fw - 16} ${cy + fh - 6} Q ${cx} ${cy + fh - 12} ${cx - fw + 16} ${cy + fh - 6} Z`,
        fill: color, opacity: 0.96,
      });
  }
}

// ---------- eyewear ----------

function eyewearEl(
  style: Eyewear, lx: number, rx: number, ey: number, erx: number, ery: number,
): SVGElement {
  if (style === "none") return svg("g", {}, []);
  const r = Math.max(erx, ery) + 3;
  const stroke = "#2b2a33";
  switch (style) {
    case "round":
      return svg("g", {}, [
        svg("circle", { cx: lx, cy: ey, r, fill: "rgba(255,255,255,0.15)", stroke, "stroke-width": 1.8 }),
        svg("circle", { cx: rx, cy: ey, r, fill: "rgba(255,255,255,0.15)", stroke, "stroke-width": 1.8 }),
        svg("line", { x1: lx + r - 1, y1: ey, x2: rx - r + 1, y2: ey, stroke, "stroke-width": 1.8 }),
      ]);
    case "square":
      return svg("g", {}, [
        svg("rect", { x: lx - r, y: ey - r + 1, width: r * 2, height: r * 2 - 2, rx: 2, fill: "rgba(255,255,255,0.15)", stroke, "stroke-width": 1.8 }),
        svg("rect", { x: rx - r, y: ey - r + 1, width: r * 2, height: r * 2 - 2, rx: 2, fill: "rgba(255,255,255,0.15)", stroke, "stroke-width": 1.8 }),
        svg("line", { x1: lx + r, y1: ey, x2: rx - r, y2: ey, stroke, "stroke-width": 1.8 }),
      ]);
    case "sunglasses":
      return svg("g", {}, [
        svg("rect", { x: lx - r, y: ey - r + 1, width: r * 2, height: r * 2 - 2, rx: 4, fill: "#1a1a1a" }),
        svg("rect", { x: rx - r, y: ey - r + 1, width: r * 2, height: r * 2 - 2, rx: 4, fill: "#1a1a1a" }),
        svg("rect", { x: lx - r + 1, y: ey - r + 2, width: 4, height: 2, fill: "#fff", opacity: 0.5 }),
        svg("rect", { x: rx - r + 1, y: ey - r + 2, width: 4, height: 2, fill: "#fff", opacity: 0.5 }),
        svg("line", { x1: lx + r, y1: ey, x2: rx - r, y2: ey, stroke: "#1a1a1a", "stroke-width": 2 }),
      ]);
    case "monocle":
      return svg("g", {}, [
        svg("circle", { cx: rx, cy: ey, r: r + 1, fill: "rgba(255,255,255,0.15)", stroke, "stroke-width": 1.6 }),
        svg("path", { d: `M ${rx - r} ${ey + 1} Q ${rx - r - 6} ${ey + 24} ${rx - r - 2} ${ey + 30}`, stroke, "stroke-width": 1, fill: "none" }),
      ]);
    case "cateye":
      return svg("g", {}, [
        svg("path", { d: `M ${lx - r - 2} ${ey - r + 4} Q ${lx} ${ey - r - 2} ${lx + r} ${ey - r + 1} L ${lx + r} ${ey + r - 1} Q ${lx} ${ey + r} ${lx - r} ${ey + r - 1} Z`, fill: "rgba(255,255,255,0.15)", stroke, "stroke-width": 1.6 }),
        svg("path", { d: `M ${rx - r} ${ey - r + 1} Q ${rx} ${ey - r - 2} ${rx + r + 2} ${ey - r + 4} L ${rx + r} ${ey + r - 1} Q ${rx} ${ey + r} ${rx - r} ${ey + r - 1} Z`, fill: "rgba(255,255,255,0.15)", stroke, "stroke-width": 1.6 }),
        svg("line", { x1: lx + r, y1: ey, x2: rx - r, y2: ey, stroke, "stroke-width": 1.6 }),
      ]);
  }
}

// ---------- headwear ----------

function headwearEl(style: Headwear, hairColor: string, cx: number, cy: number, fw: number, fh: number): SVGElement {
  if (style === "none") return svg("g", {}, []);
  const top = cy - fh;
  switch (style) {
    case "beanie":
      return svg("g", {}, [
        svg("path", { d: `M ${cx - fw - 2} ${top + 12} Q ${cx} ${top - 14} ${cx + fw + 2} ${top + 12} L ${cx + fw + 2} ${top + 26} L ${cx - fw - 2} ${top + 26} Z`, fill: "#3a4868" }),
        svg("rect", { x: cx - fw - 2, y: top + 22, width: (fw + 2) * 2, height: 8, fill: "#2b2a33" }),
        svg("circle", { cx, cy: top - 12, r: 6, fill: "#fff" }),
      ]);
    case "cap":
      return svg("g", {}, [
        svg("path", { d: `M ${cx - fw} ${top + 18} Q ${cx} ${top - 4} ${cx + fw} ${top + 18} L ${cx + fw} ${top + 24} L ${cx - fw} ${top + 24} Z`, fill: "#c46868" }),
        svg("ellipse", { cx, cy: top + 28, rx: fw + 16, ry: 6, fill: "#c46868" }),
      ]);
    case "beret":
      return svg("g", {}, [
        svg("ellipse", { cx, cy: top + 8, rx: fw + 4, ry: 14, fill: shade(hairColor, -25) }),
        svg("circle", { cx: cx + fw - 8, cy: top, r: 4, fill: shade(hairColor, -35) }),
      ]);
    case "flower":
      return svg("g", {}, [
        ...flowerPetals(cx - fw + 14, top + 14),
      ]);
    case "headband":
      return svg("g", {}, [
        svg("path", { d: `M ${cx - fw} ${top + 24} Q ${cx} ${top + 18} ${cx + fw} ${top + 24} L ${cx + fw} ${top + 30} Q ${cx} ${top + 24} ${cx - fw} ${top + 30} Z`, fill: "#c97b8a" }),
      ]);
    case "sunhat":
      return svg("g", {}, [
        svg("ellipse", { cx, cy: top + 22, rx: fw + 28, ry: 8, fill: "#e8d4a8" }),
        svg("path", { d: `M ${cx - fw + 4} ${top + 22} Q ${cx} ${top - 12} ${cx + fw - 4} ${top + 22} Z`, fill: "#d4ba88" }),
        svg("rect", { x: cx - fw + 6, y: top + 16, width: (fw - 6) * 2, height: 6, fill: "#7a3947" }),
      ]);
  }
}

function flowerPetals(cx: number, cy: number): SVGElement[] {
  const petals: SVGElement[] = [];
  const colors = ["#e8a5b6", "#f3c5d0", "#d4737a"];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    petals.push(svg("ellipse", {
      cx: cx + Math.cos(a) * 5,
      cy: cy + Math.sin(a) * 5,
      rx: 4, ry: 4, fill: colors[i % 3]!,
    }));
  }
  petals.push(svg("circle", { cx, cy, r: 3, fill: "#d4a24c" }));
  return petals;
}

// ---------- freckles ----------

function freckles(level: Freckles, cx: number, cy: number, fw: number, dark: string): SVGElement {
  if (level === "none") return svg("g", {}, []);
  const count = level === "light" ? 8 : 18;
  const dots: SVGElement[] = [];
  // Deterministic pseudo-random based on index for stable rendering.
  for (let i = 0; i < count; i++) {
    const ang = (i * 137.508) % 360;
    const rad = (i * 7) % (fw - 14) + 8;
    const x = cx + Math.cos((ang * Math.PI) / 180) * rad * 0.55;
    const y = cy + Math.sin((ang * Math.PI) / 180) * rad * 0.4 + 4;
    dots.push(svg("circle", { cx: x, cy: y, r: level === "heavy" ? 0.9 : 0.7, fill: dark, opacity: 0.55 }));
  }
  return svg("g", {}, dots);
}

// ---------- outfit detail ----------

function outfitDetail(
  style: OutfitStyle, _color: string, hi: string, dark: string, traits: string[],
): SVGElement {
  const els: SVGElement[] = [];
  switch (style) {
    case "formal":
      els.push(svg("path", { d: "M 86 146 L 100 170 L 78 214 L 78 170 Z", fill: dark }));
      els.push(svg("path", { d: "M 114 146 L 100 170 L 122 214 L 122 170 Z", fill: dark }));
      els.push(svg("rect", { x: 96, y: 146, width: 8, height: 28, fill: traits.includes("ambitious") ? "#c46868" : dark }));
      els.push(svg("polygon", { points: "96,174 104,174 100,184", fill: traits.includes("ambitious") ? "#c46868" : dark }));
      break;
    case "fancy":
      els.push(svg("path", { d: "M 80 146 Q 100 176 120 146 L 120 156 Q 100 166 80 156 Z", fill: hi }));
      els.push(svg("circle", { cx: 100, cy: 192, r: 3, fill: "#fff" }));
      els.push(svg("path", { d: "M 100 186 L 100 198 M 94 192 L 106 192", stroke: "#fff", "stroke-width": 1 }));
      break;
    case "sporty":
      els.push(svg("rect", { x: 96, y: 146, width: 8, height: 96, fill: hi }));
      els.push(svg("rect", { x: 88, y: 146, width: 4, height: 96, fill: dark, opacity: 0.6 }));
      els.push(svg("rect", { x: 108, y: 146, width: 4, height: 96, fill: dark, opacity: 0.6 }));
      els.push(svg("path", { d: "M 78 146 Q 100 138 122 146 L 116 156 Q 100 152 84 156 Z", fill: dark }));
      break;
    case "cozy":
      els.push(svg("path", { d: "M 78 156 Q 100 172 122 156", fill: "none", stroke: dark, "stroke-width": 3 }));
      for (let y = 162; y < 234; y += 8) {
        els.push(svg("path", {
          d: `M ${100 - 30} ${y} q 10 4 20 0 q 10 -4 20 0 q 10 4 20 0`,
          stroke: hi, "stroke-width": 1, fill: "none", opacity: 0.55,
        }));
      }
      break;
    case "casual":
      els.push(svg("path", { d: "M 86 146 Q 100 156 114 146 L 110 152 Q 100 158 90 152 Z", fill: dark }));
      els.push(svg("rect", { x: 110, y: 166, width: 16, height: 18, fill: "none", stroke: dark, "stroke-width": 1 }));
      break;
  }
  return svg("g", {}, els as never);
}

// ---------- trait flair (heart only — eyewear/headwear handle the rest) ----------

function traitFlair(traits: string[], cx: number): SVGElement {
  if (!traits.includes("romantic")) return svg("g", {}, []);
  return svg("path", {
    d: `M ${cx} 32 l -3 -3 a 2 2 0 0 1 3 -2 a 2 2 0 0 1 3 2 z`,
    fill: "#c97b8a", transform: `translate(0,-2) scale(1.2) translate(${-cx * 0.2},0)`,
  });
}

// ---------- color helpers ----------

function shade(hex: string, n: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const num = parseInt(m[1]!, 16);
  let r = (num >> 16) & 0xff, g = (num >> 8) & 0xff, b = num & 0xff;
  const adj = (c: number): number => Math.max(0, Math.min(255, c + Math.round(n * 1.6)));
  r = adj(r); g = adj(g); b = adj(b);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
