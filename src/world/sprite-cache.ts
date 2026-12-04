// Caches SVG strings as decoded HTMLImageElements so we can drawImage() them
// to a canvas. drawImage with an image whose .complete is false silently no-ops,
// so the first frame after a cache miss is blank — the next frame fills in.

const cache = new Map<string, HTMLImageElement>();

export function getSprite(key: string, svg: string): HTMLImageElement {
  const hit = cache.get(key);
  if (hit) return hit;
  const img = new Image();
  img.src = "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  cache.set(key, img);
  return img;
}

export function clearSprite(key: string): void {
  cache.delete(key);
}
