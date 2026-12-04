import type { FurnitureDef, FurnitureKind } from "./types";

export const FURNITURE: Record<FurnitureKind, FurnitureDef> = {
  bed:       { kind: "bed",       label: "Bed",        glyph: "🛏️", price: 200, size: { w: 2, h: 2 }, effect: { energy: +35, stress: -10 } },
  sofa:      { kind: "sofa",      label: "Sofa",       glyph: "🛋️", price: 180, size: { w: 2, h: 1 }, effect: { happiness: +15, energy: +5 } },
  fridge:    { kind: "fridge",    label: "Fridge",     glyph: "🧊", price: 150, size: { w: 1, h: 1 }, effect: { hunger: +25 } },
  shower:    { kind: "shower",    label: "Shower",     glyph: "🚿", price: 120, size: { w: 1, h: 1 }, effect: { hygiene: +40, stress: -5 } },
  desk:      { kind: "desk",      label: "Desk",       glyph: "🖥️", price: 250, size: { w: 1, h: 1 }, effect: { stress: +5 }, unlocksAt: 0 },
  tv:        { kind: "tv",        label: "TV",         glyph: "📺", price: 220, size: { w: 1, h: 1 }, effect: { happiness: +12 } },
  stove:     { kind: "stove",     label: "Stove",      glyph: "🍳", price: 170, size: { w: 1, h: 1 }, effect: { hunger: +35, happiness: +5 } },
  plant:     { kind: "plant",     label: "Plant",      glyph: "🪴", price: 35,  size: { w: 1, h: 1 }, effect: { happiness: +2, stress: -2 } },
  table:     { kind: "table",     label: "Table",      glyph: "🪑", price: 90,  size: { w: 2, h: 1 }, effect: { happiness: +3 } },
  bookshelf: { kind: "bookshelf", label: "Bookshelf",  glyph: "📚", price: 130, size: { w: 1, h: 2 }, effect: { happiness: +6, stress: -8 }, unlocksAt: 500 },
  rug:       { kind: "rug",       label: "Rug",        glyph: "🟫", price: 60,  size: { w: 2, h: 2 }, effect: { happiness: +1 } },
  lamp:      { kind: "lamp",      label: "Lamp",       glyph: "💡", price: 40,  size: { w: 1, h: 1 }, effect: { happiness: +1 } },
};

// Items available at game start (the bare minimum to live).
export const STARTER_UNLOCKS: FurnitureKind[] = [
  "bed", "sofa", "fridge", "shower", "tv", "stove", "table", "plant", "lamp", "rug",
];

// Items that need a money milestone before showing in the catalog.
export const PROGRESSION_UNLOCKS: { kind: FurnitureKind; threshold: number }[] = [
  { kind: "desk",      threshold: 300 },
  { kind: "bookshelf", threshold: 500 },
];

// Color swatch presets used by the avatar editor.
export const SWATCHES = {
  skin:  [
    "#fce6d3", "#f5d4b1", "#eec196", "#e8b687", "#d29a73",
    "#c98c5a", "#a87148", "#8b5a3c", "#6b4327", "#4a2e1a",
  ],
  hair:  [
    "#0e0a0a", "#1f1a1a", "#3b2a1f", "#5a3a23", "#7a4f2d",
    "#a05a2c", "#c97b46", "#caa472", "#e0c98c", "#f5e6a8",
    "#b86a82", "#6c8ea4", "#7aa974", "#8b6fa6", "#c46868",
  ],
  outfit:[
    "#c97b8a", "#a8526a", "#6c8ea4", "#3a5d7a", "#7aa974",
    "#4a7a48", "#d4a24c", "#a87830", "#5b6f99", "#3a4868",
    "#8b6fa6", "#5e3f78", "#c46868", "#2b2a33", "#fafafa",
  ],
  lip:   [
    "#a86566", "#c46868", "#d4737a", "#c97b8a", "#9a4f5a",
    "#7a3947", "#b58a73", "#a36c5a", "#d29a8c", "#e8b29c",
  ],
};
