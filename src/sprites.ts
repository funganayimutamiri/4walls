// Procedural SVG sprites for furniture. Each sprite returns markup sized to a
// 100×100 viewBox; the host element scales it to the cell's pixel size.
// Sprites are designed in their "natural" 0° orientation; CSS transforms
// rotate them to match the placed rotation.

import type { FurnitureKind, RoomTheme } from "./types";

type SpriteFn = (theme: RoomTheme) => string;

const wood = "#a87650";
const woodDark = "#7a5236";
const woodLight = "#caa472";
const fabric = (theme: RoomTheme): string =>
  theme === "luxury" ? "#5b3a72" :
  theme === "modern" ? "#3a4a5e" :
  theme === "minimalist" ? "#cfcfcf" : "#c97b8a";
const accent = (theme: RoomTheme): string =>
  theme === "luxury" ? "#d4a24c" :
  theme === "modern" ? "#6c8ea4" :
  theme === "minimalist" ? "#2b2a33" : "#7aa974";

// Each sprite is drawn assuming the *natural* footprint:
//   bed       2×2     -> 200 wide × 200 tall reference
//   sofa      2×1     -> 200 × 100
//   bookshelf 1×2     -> 100 × 200
//   1×1 items        100 × 100
//   table     2×1     -> 200 × 100
//   rug       2×2     -> 200 × 200
// We size the host SVG accordingly. The actual aspect ratio is set by the
// container, so each sprite's viewBox matches its w*100 × h*100 footprint.

export const SPRITES: Record<FurnitureKind, { vbW: number; vbH: number; render: SpriteFn }> = {
  bed: {
    vbW: 200, vbH: 200,
    render: (t) => `
      <rect x="10" y="40" width="180" height="150" rx="14" fill="${wood}" stroke="${woodDark}" stroke-width="3"/>
      <rect x="20" y="60" width="160" height="110" rx="10" fill="${fabric(t)}"/>
      <rect x="20" y="60" width="160" height="40" rx="10" fill="#fff" opacity="0.9"/>
      <rect x="36" y="64" width="56" height="32" rx="8" fill="#fff" stroke="rgba(0,0,0,0.1)"/>
      <rect x="108" y="64" width="56" height="32" rx="8" fill="#fff" stroke="rgba(0,0,0,0.1)"/>
      <rect x="10" y="20" width="180" height="32" rx="10" fill="${woodDark}"/>
      <rect x="14" y="180" width="14" height="14" fill="${woodDark}"/>
      <rect x="172" y="180" width="14" height="14" fill="${woodDark}"/>
    `,
  },
  sofa: {
    vbW: 200, vbH: 100,
    render: (t) => `
      <rect x="6" y="30" width="188" height="55" rx="14" fill="${fabric(t)}"/>
      <rect x="6" y="14" width="188" height="40" rx="14" fill="${fabric(t)}" stroke="rgba(0,0,0,0.08)"/>
      <rect x="14" y="38" width="56" height="36" rx="8" fill="#fff" opacity="0.35"/>
      <rect x="76" y="38" width="48" height="36" rx="8" fill="#fff" opacity="0.25"/>
      <rect x="130" y="38" width="56" height="36" rx="8" fill="#fff" opacity="0.35"/>
      <rect x="0" y="40" width="14" height="50" rx="6" fill="${fabric(t)}"/>
      <rect x="186" y="40" width="14" height="50" rx="6" fill="${fabric(t)}"/>
      <rect x="20" y="84" width="10" height="12" fill="${woodDark}"/>
      <rect x="170" y="84" width="10" height="12" fill="${woodDark}"/>
    `,
  },
  fridge: {
    vbW: 100, vbH: 100,
    render: (_t) => `
      <rect x="14" y="6" width="72" height="88" rx="6" fill="#e9eef3" stroke="#9aa6b2" stroke-width="2"/>
      <line x1="14" y1="38" x2="86" y2="38" stroke="#9aa6b2" stroke-width="2"/>
      <rect x="20" y="14" width="6" height="16" rx="2" fill="#9aa6b2"/>
      <rect x="20" y="46" width="6" height="22" rx="2" fill="#9aa6b2"/>
      <circle cx="76" cy="22" r="2" fill="#c46868"/>
    `,
  },
  shower: {
    vbW: 100, vbH: 100,
    render: (_t) => `
      <rect x="8" y="8" width="84" height="84" rx="10" fill="#e6f0f4" stroke="#8fb4c9" stroke-width="2"/>
      <rect x="16" y="16" width="68" height="68" rx="6" fill="#cfe1ea"/>
      <circle cx="50" cy="26" r="8" fill="#8fb4c9"/>
      <line x1="50" y1="34" x2="40" y2="70" stroke="#8fb4c9" stroke-width="2"/>
      <line x1="50" y1="34" x2="50" y2="72" stroke="#8fb4c9" stroke-width="2"/>
      <line x1="50" y1="34" x2="60" y2="70" stroke="#8fb4c9" stroke-width="2"/>
    `,
  },
  desk: {
    vbW: 100, vbH: 100,
    render: (_t) => `
      <rect x="8" y="60" width="84" height="10" rx="2" fill="${woodLight}" stroke="${woodDark}"/>
      <rect x="14" y="70" width="6" height="22" fill="${woodDark}"/>
      <rect x="80" y="70" width="6" height="22" fill="${woodDark}"/>
      <rect x="28" y="22" width="46" height="34" rx="3" fill="#2b2a33"/>
      <rect x="32" y="26" width="38" height="26" fill="#6c8ea4"/>
      <rect x="44" y="56" width="14" height="6" fill="#2b2a33"/>
    `,
  },
  tv: {
    vbW: 100, vbH: 100,
    render: (_t) => `
      <rect x="8" y="22" width="84" height="50" rx="4" fill="#2b2a33"/>
      <rect x="12" y="26" width="76" height="42" fill="#5b6f99"/>
      <rect x="20" y="32" width="20" height="14" fill="#fff" opacity="0.25"/>
      <rect x="42" y="72" width="16" height="6" fill="#2b2a33"/>
      <rect x="30" y="78" width="40" height="4" rx="2" fill="#2b2a33"/>
    `,
  },
  stove: {
    vbW: 100, vbH: 100,
    render: (_t) => `
      <rect x="10" y="14" width="80" height="78" rx="6" fill="#dcdfe3" stroke="#9aa6b2"/>
      <rect x="14" y="50" width="72" height="38" rx="4" fill="#2b2a33"/>
      <circle cx="32" cy="68" r="8" fill="#c46868"/>
      <circle cx="68" cy="68" r="8" fill="#c46868"/>
      <rect x="14" y="20" width="72" height="22" rx="3" fill="#fff"/>
      <circle cx="26" cy="31" r="3" fill="#9aa6b2"/>
      <circle cx="42" cy="31" r="3" fill="#9aa6b2"/>
      <circle cx="58" cy="31" r="3" fill="#9aa6b2"/>
      <circle cx="74" cy="31" r="3" fill="#9aa6b2"/>
    `,
  },
  plant: {
    vbW: 100, vbH: 100,
    render: (_t) => `
      <path d="M 50 60 Q 22 40 28 14 Q 50 28 50 60 Z" fill="#7aa974"/>
      <path d="M 50 60 Q 78 38 72 14 Q 50 30 50 60 Z" fill="#5e8a5b"/>
      <path d="M 50 60 Q 50 30 64 8 Q 56 36 50 60 Z" fill="#9bc18a"/>
      <path d="M 30 64 L 70 64 L 64 92 L 36 92 Z" fill="${wood}" stroke="${woodDark}"/>
    `,
  },
  table: {
    vbW: 200, vbH: 100,
    render: (_t) => `
      <ellipse cx="100" cy="56" rx="92" ry="22" fill="${woodLight}" stroke="${woodDark}" stroke-width="2"/>
      <ellipse cx="100" cy="50" rx="92" ry="22" fill="${wood}" stroke="${woodDark}" stroke-width="2"/>
      <rect x="18" y="56" width="6" height="32" fill="${woodDark}"/>
      <rect x="176" y="56" width="6" height="32" fill="${woodDark}"/>
    `,
  },
  bookshelf: {
    vbW: 100, vbH: 200,
    render: (_t) => `
      <rect x="8" y="6" width="84" height="188" rx="4" fill="${wood}" stroke="${woodDark}" stroke-width="2"/>
      <line x1="8" y1="56" x2="92" y2="56" stroke="${woodDark}" stroke-width="2"/>
      <line x1="8" y1="106" x2="92" y2="106" stroke="${woodDark}" stroke-width="2"/>
      <line x1="8" y1="156" x2="92" y2="156" stroke="${woodDark}" stroke-width="2"/>
      ${book(14, 12, 8, 40, "#c46868")}
      ${book(24, 14, 7, 38, "#d4a24c")}
      ${book(33, 18, 9, 34, "#7aa974")}
      ${book(46, 12, 8, 40, "#6c8ea4")}
      ${book(56, 16, 7, 36, "#8b6fa6")}
      ${book(66, 12, 9, 40, "#c97b8a")}
      ${book(78, 14, 7, 38, "#5b6f99")}
      ${book(14, 64, 9, 38, "#7aa974")}
      ${book(26, 66, 8, 36, "#d4a24c")}
      ${book(36, 62, 7, 40, "#c46868")}
      ${book(46, 66, 9, 36, "#6c8ea4")}
      ${book(58, 62, 8, 40, "#8b6fa6")}
      ${book(70, 64, 9, 38, "#c97b8a")}
      ${book(14, 116, 8, 38, "#6c8ea4")}
      ${book(24, 114, 9, 40, "#d4a24c")}
      ${book(36, 118, 8, 36, "#7aa974")}
      ${book(48, 116, 7, 38, "#c46868")}
      ${book(57, 114, 9, 40, "#5b6f99")}
      ${book(70, 116, 8, 38, "#8b6fa6")}
      <rect x="14" y="166" width="68" height="22" fill="${woodLight}" stroke="${woodDark}"/>
      <circle cx="30" cy="178" r="4" fill="${woodDark}"/>
      <circle cx="66" cy="178" r="4" fill="${woodDark}"/>
    `,
  },
  rug: {
    vbW: 200, vbH: 200,
    render: (t) => `
      <rect x="6" y="6" width="188" height="188" rx="6" fill="${accent(t)}" opacity="0.7"/>
      <rect x="18" y="18" width="164" height="164" rx="4" fill="none" stroke="${fabric(t)}" stroke-width="3"/>
      <rect x="34" y="34" width="132" height="132" rx="2" fill="none" stroke="${fabric(t)}" stroke-width="2" stroke-dasharray="6 4"/>
      <circle cx="100" cy="100" r="36" fill="none" stroke="${fabric(t)}" stroke-width="2"/>
    `,
  },
  lamp: {
    vbW: 100, vbH: 100,
    render: (_t) => `
      <path d="M 30 30 L 70 30 L 60 56 L 40 56 Z" fill="#f5e6a8" stroke="${woodDark}"/>
      <rect x="48" y="56" width="4" height="30" fill="${woodDark}"/>
      <ellipse cx="50" cy="88" rx="18" ry="4" fill="${woodDark}"/>
      <circle cx="50" cy="42" r="14" fill="#fff7c2" opacity="0.6"/>
    `,
  },
};

function book(x: number, y: number, w: number, h: number, color: string): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" stroke="rgba(0,0,0,0.15)"/>`;
}

export function spriteSvg(kind: FurnitureKind, theme: RoomTheme): string {
  const s = SPRITES[kind];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.vbW} ${s.vbH}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${s.render(theme)}</svg>`;
}
