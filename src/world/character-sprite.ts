// Builds a small Sims-style character sprite from an Avatar's appearance.
// Returns an SVG string designed for a 64×120 footprint, intended to be
// drawn at the bottom-centre of a tile (anchored at feet).

import type { Appearance, Avatar, Facing } from "../types";

const W = 64;
const H = 120;

export function characterSprite(av: Avatar, facing: Facing, walking: boolean): string {
  const a = av.appearance;
  const skin = a.skin;
  const skinDark = shade(skin, -22);
  const hair = a.hairColor;
  const outfit = a.outfitColor;
  const outfitDark = shade(outfit, -25);

  const flip = facing === "w";
  const transform = flip ? `translate(${W} 0) scale(-1 1)` : "";
  const lean = walking ? (facing === "n" ? -1 : 1) * 1.5 : 0;
  const stepA = walking ? 2 : 0;
  const stepB = walking ? -2 : 0;

  const eyeColor = eyeHex(a.eyes);
  const lipColor = a.lipColor;

  // Hair tuft variation per style — kept simple but distinct enough to read.
  const hairTop = hairTuftPath(a.hair);

  const eyeY = 36;
  const eyeSpacing = 7;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <defs>
      <radialGradient id="cs-skin" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0%" stop-color="${shade(skin, +12)}"/>
        <stop offset="100%" stop-color="${skinDark}"/>
      </radialGradient>
    </defs>
    <g transform="${transform}">
      <ellipse cx="${W/2}" cy="${H - 4}" rx="14" ry="3" fill="rgba(0,0,0,0.20)"/>
      <!-- legs -->
      <rect x="${W/2 - 9}" y="${H - 38 + stepA}" width="7" height="22" rx="2" fill="#3b3a44"/>
      <rect x="${W/2 + 2}" y="${H - 38 + stepB}" width="7" height="22" rx="2" fill="#3b3a44"/>
      <!-- shoes -->
      <ellipse cx="${W/2 - 6}" cy="${H - 14 + stepA}" rx="6" ry="2.5" fill="#1f1a1a"/>
      <ellipse cx="${W/2 + 6}" cy="${H - 14 + stepB}" rx="6" ry="2.5" fill="#1f1a1a"/>
      <!-- torso -->
      <g transform="translate(${lean} 0)">
        <rect x="${W/2 - 14}" y="${H - 64}" width="28" height="32" rx="6" fill="${outfit}"/>
        <rect x="${W/2}" y="${H - 64}" width="14" height="32" rx="6" fill="${outfitDark}" opacity="0.4"/>
        <!-- arms -->
        <rect x="${W/2 - 18}" y="${H - 62}" width="6" height="22" rx="3" fill="${outfit}"/>
        <rect x="${W/2 + 12}" y="${H - 62}" width="6" height="22" rx="3" fill="${outfit}"/>
        <!-- hands -->
        <circle cx="${W/2 - 15}" cy="${H - 38}" r="3.4" fill="${skin}"/>
        <circle cx="${W/2 + 15}" cy="${H - 38}" r="3.4" fill="${skin}"/>
        <!-- neck -->
        <rect x="${W/2 - 4}" y="${H - 70}" width="8" height="8" fill="${skin}"/>
        <!-- head -->
        <ellipse cx="${W/2}" cy="${H - 80}" rx="14" ry="16" fill="url(#cs-skin)" stroke="rgba(0,0,0,0.10)"/>
        <!-- hair -->
        ${hairTop(W/2, H - 80, hair)}
        <!-- eyes -->
        <circle cx="${W/2 - eyeSpacing}" cy="${eyeY + (H - 116)}" r="1.4" fill="${eyeColor}"/>
        <circle cx="${W/2 + eyeSpacing}" cy="${eyeY + (H - 116)}" r="1.4" fill="${eyeColor}"/>
        <!-- mouth -->
        <path d="M ${W/2 - 4} ${H - 72} Q ${W/2} ${H - 69} ${W/2 + 4} ${H - 72}"
              stroke="${lipColor}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        ${facialHairFront(av.appearance, W/2, H - 72)}
        ${eyewearFront(av.appearance, W/2, eyeY + (H - 116), eyeSpacing)}
        ${headwearFront(av.appearance, W/2, H - 96, hair)}
      </g>
    </g>
  </svg>`;
}

function hairTuftPath(style: Appearance["hair"]): (cx: number, cy: number, color: string) => string {
  return (cx, cy, color) => {
    switch (style) {
      case "buzz":
        return `<path d="M ${cx - 13} ${cy - 12} Q ${cx} ${cy - 18} ${cx + 13} ${cy - 12}
                       L ${cx + 11} ${cy - 6} Q ${cx} ${cy - 14} ${cx - 11} ${cy - 6} Z" fill="${color}"/>`;
      case "short":
      case "pixie":
      case "sidepart":
      case "casual" as never:
        return `<path d="M ${cx - 14} ${cy - 14} Q ${cx} ${cy - 22} ${cx + 14} ${cy - 14}
                       L ${cx + 12} ${cy - 4} Q ${cx} ${cy - 12} ${cx - 12} ${cy - 4} Z" fill="${color}"/>`;
      case "long":
        return `<path d="M ${cx - 15} ${cy - 12} Q ${cx} ${cy - 24} ${cx + 15} ${cy - 12}
                       L ${cx + 16} ${cy + 28} L ${cx - 16} ${cy + 28} Z" fill="${color}" opacity="0.95"/>`;
      case "curly":
        return `<g fill="${color}">
          <circle cx="${cx - 10}" cy="${cy - 16}" r="6"/>
          <circle cx="${cx}" cy="${cy - 20}" r="8"/>
          <circle cx="${cx + 10}" cy="${cy - 16}" r="6"/>
          <circle cx="${cx - 14}" cy="${cy - 8}" r="5"/>
          <circle cx="${cx + 14}" cy="${cy - 8}" r="5"/>
        </g>`;
      case "bun":
        return `<g fill="${color}">
          <path d="M ${cx - 13} ${cy - 12} Q ${cx} ${cy - 18} ${cx + 13} ${cy - 12} L ${cx + 11} ${cy - 4} Q ${cx} ${cy - 12} ${cx - 11} ${cy - 4} Z"/>
          <circle cx="${cx}" cy="${cy - 24}" r="6"/>
        </g>`;
      case "wavy":
        return `<path d="M ${cx - 15} ${cy - 12} Q ${cx} ${cy - 22} ${cx + 15} ${cy - 12}
                       Q ${cx + 14} ${cy + 6} ${cx + 8} ${cy + 12}
                       Q ${cx} ${cy} ${cx - 8} ${cy + 12}
                       Q ${cx - 14} ${cy + 6} ${cx - 15} ${cy - 12} Z" fill="${color}" opacity="0.95"/>`;
      case "ponytail":
        return `<g fill="${color}">
          <path d="M ${cx - 13} ${cy - 12} Q ${cx} ${cy - 22} ${cx + 13} ${cy - 12} L ${cx + 11} ${cy - 4} Q ${cx} ${cy - 12} ${cx - 11} ${cy - 4} Z"/>
          <path d="M ${cx + 13} ${cy - 6} Q ${cx + 22} ${cy + 6} ${cx + 16} ${cy + 22}" stroke="${color}" stroke-width="6" fill="none" stroke-linecap="round"/>
        </g>`;
      case "mohawk":
        return `<g fill="${color}">
          <path d="M ${cx - 4} ${cy + 8} L ${cx - 6} ${cy - 22} L ${cx + 6} ${cy - 22} L ${cx + 4} ${cy + 8} Z"/>
          <path d="M ${cx - 14} ${cy - 4} Q ${cx} ${cy - 8} ${cx + 14} ${cy - 4} L ${cx + 12} ${cy + 2} Q ${cx} ${cy - 2} ${cx - 12} ${cy + 2} Z" opacity="0.7"/>
        </g>`;
      case "afro":
        return `<circle cx="${cx}" cy="${cy - 8}" r="18" fill="${color}"/>`;
      case "updo":
        return `<g fill="${color}">
          <path d="M ${cx - 12} ${cy - 12} Q ${cx} ${cy - 18} ${cx + 12} ${cy - 12} L ${cx + 10} ${cy - 4} Q ${cx} ${cy - 10} ${cx - 10} ${cy - 4} Z"/>
          <ellipse cx="${cx}" cy="${cy - 22}" rx="10" ry="6"/>
        </g>`;
    }
  };
}

function facialHairFront(a: Appearance, cx: number, my: number): string {
  switch (a.facialHair) {
    case "none": return "";
    case "stubble":
      return `<g fill="${shade(a.hairColor, -10)}" opacity="0.55">
        ${dots(cx - 6, my + 3, 4, 2)}
        ${dots(cx + 1, my + 3, 4, 2)}
      </g>`;
    case "mustache":
      return `<path d="M ${cx - 7} ${my - 2} Q ${cx} ${my - 5} ${cx + 7} ${my - 2} Q ${cx} ${my + 1} ${cx - 7} ${my - 2} Z" fill="${a.hairColor}"/>`;
    case "goatee":
      return `<path d="M ${cx - 4} ${my + 4} Q ${cx} ${my + 12} ${cx + 4} ${my + 4} Q ${cx} ${my + 8} ${cx - 4} ${my + 4} Z" fill="${a.hairColor}"/>`;
    case "beard":
      return `<path d="M ${cx - 11} ${my - 3} Q ${cx} ${my + 16} ${cx + 11} ${my - 3} L ${cx + 8} ${my + 1} Q ${cx} ${my + 10} ${cx - 8} ${my + 1} Z" fill="${a.hairColor}" opacity="0.95"/>`;
    case "fullbeard":
      return `<path d="M ${cx - 12} ${my - 6} Q ${cx} ${my + 20} ${cx + 12} ${my - 6} L ${cx + 14} ${my} Q ${cx} ${my + 14} ${cx - 14} ${my} Z" fill="${a.hairColor}"/>`;
  }
}

function dots(x: number, y: number, w: number, h: number): string {
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += `<circle cx="${x + (i % 3) * (w/3)}" cy="${y + Math.floor(i/3) * h}" r="0.4"/>`;
  }
  return out;
}

function eyewearFront(a: Appearance, cx: number, ey: number, sp: number): string {
  if (a.eyewear === "none") return "";
  const r = 3;
  const stroke = "#2b2a33";
  switch (a.eyewear) {
    case "round":
    case "square":
      return `<g fill="rgba(255,255,255,0.18)" stroke="${stroke}" stroke-width="0.9">
        <circle cx="${cx - sp}" cy="${ey}" r="${r}"/>
        <circle cx="${cx + sp}" cy="${ey}" r="${r}"/>
        <line x1="${cx - sp + r}" y1="${ey}" x2="${cx + sp - r}" y2="${ey}"/>
      </g>`;
    case "sunglasses":
      return `<g fill="#1a1a1a"><rect x="${cx - sp - r}" y="${ey - r}" width="${r*2}" height="${r*2}" rx="1.5"/><rect x="${cx + sp - r}" y="${ey - r}" width="${r*2}" height="${r*2}" rx="1.5"/></g>`;
    case "monocle":
      return `<circle cx="${cx + sp}" cy="${ey}" r="${r + 0.5}" fill="rgba(255,255,255,0.18)" stroke="${stroke}" stroke-width="0.9"/>`;
    case "cateye":
      return `<g fill="rgba(255,255,255,0.18)" stroke="${stroke}" stroke-width="0.9">
        <path d="M ${cx - sp - r - 1} ${ey - r + 1} Q ${cx - sp} ${ey - r - 1} ${cx - sp + r} ${ey - r}
                 L ${cx - sp + r} ${ey + r - 1} Q ${cx - sp} ${ey + r} ${cx - sp - r} ${ey + r - 1} Z"/>
        <path d="M ${cx + sp - r} ${ey - r} Q ${cx + sp} ${ey - r - 1} ${cx + sp + r + 1} ${ey - r + 1}
                 L ${cx + sp + r} ${ey + r - 1} Q ${cx + sp} ${ey + r} ${cx + sp - r} ${ey + r - 1} Z"/>
      </g>`;
  }
}

function headwearFront(a: Appearance, cx: number, top: number, hair: string): string {
  switch (a.headwear) {
    case "none": return "";
    case "beanie":
      return `<path d="M ${cx - 14} ${top + 4} Q ${cx} ${top - 6} ${cx + 14} ${top + 4} L ${cx + 14} ${top + 12} L ${cx - 14} ${top + 12} Z" fill="#3a4868"/>`;
    case "cap":
      return `<g fill="#c46868"><path d="M ${cx - 13} ${top + 5} Q ${cx} ${top - 2} ${cx + 13} ${top + 5} L ${cx + 13} ${top + 8} L ${cx - 13} ${top + 8} Z"/><ellipse cx="${cx + 4}" cy="${top + 10}" rx="14" ry="2"/></g>`;
    case "beret":
      return `<ellipse cx="${cx}" cy="${top + 4}" rx="13" ry="6" fill="${shade(hair, -25)}"/>`;
    case "flower":
      return `<g><circle cx="${cx - 10}" cy="${top + 6}" r="2.5" fill="#e8a5b6"/><circle cx="${cx - 12}" cy="${top + 4}" r="2" fill="#f3c5d0"/><circle cx="${cx - 8}" cy="${top + 4}" r="2" fill="#d4737a"/><circle cx="${cx - 10}" cy="${top + 6}" r="1.2" fill="#d4a24c"/></g>`;
    case "headband":
      return `<rect x="${cx - 14}" y="${top + 8}" width="28" height="3" fill="#c97b8a"/>`;
    case "sunhat":
      return `<g><ellipse cx="${cx}" cy="${top + 8}" rx="22" ry="4" fill="#e8d4a8"/><ellipse cx="${cx}" cy="${top + 4}" rx="11" ry="6" fill="#d4ba88"/></g>`;
  }
}

function eyeHex(c: Appearance["eyes"]): string {
  return ({
    brown: "#5b3a26", blue: "#5b8cc7", green: "#6ba36b",
    hazel: "#a07a3c", violet: "#8b6fa6", amber: "#c9881d", gray: "#8b8b95",
  })[c];
}

function shade(hex: string, n: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const num = parseInt(m[1]!, 16);
  let r = (num >> 16) & 0xff, g = (num >> 8) & 0xff, b = num & 0xff;
  const adj = (c: number): number => Math.max(0, Math.min(255, c + Math.round(n * 1.6)));
  r = adj(r); g = adj(g); b = adj(b);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function characterCacheKey(av: Avatar, facing: Facing, walking: boolean): string {
  // Include every appearance field that affects the sprite.
  const a = av.appearance;
  return [
    av.id, facing, walking ? "w" : "i",
    a.skin, a.hairColor, a.hair, a.eyes, a.outfitColor,
    a.facialHair, a.eyewear, a.headwear, a.lipColor,
  ].join("|");
}
