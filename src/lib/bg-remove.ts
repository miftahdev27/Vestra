/**
 * Lightweight, self-hosted background remover (no external model).
 * Flood-fills from the image edges, making pixels similar to the border colour transparent,
 * then feathers the edge. Works well for product photos shot on a plain/studio backdrop.
 * (For complex scenes, swap in @imgly/background-removal — see README.)
 */
export async function removeBackground(src: string, tolerance = 42): Promise<File> {
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d")!; ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h); const px = data.data;
  // Average border colour
  let r = 0, g = 0, b = 0, n = 0;
  const sample = (x: number, y: number) => { const i = (y * w + x) * 4; r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; };
  for (let x = 0; x < w; x += 4) { sample(x, 0); sample(x, h - 1); }
  for (let y = 0; y < h; y += 4) { sample(0, y); sample(w - 1, y); }
  r /= n; g /= n; b /= n;
  const dist = (i: number) => Math.sqrt((px[i] - r) ** 2 + (px[i + 1] - g) ** 2 + (px[i + 2] - b) ** 2);
  const seen = new Uint8Array(w * h); const stack: number[] = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const p = stack.pop()!; if (seen[p]) continue; seen[p] = 1;
    const d = dist(p * 4); if (d > tolerance) continue;
    px[p * 4 + 3] = d > tolerance * 0.6 ? Math.round(255 * ((d - tolerance * 0.6) / (tolerance * 0.4))) : 0;
    const x = p % w, y = (p / w) | 0;
    if (x > 0) stack.push(p - 1); if (x < w - 1) stack.push(p + 1); if (y > 0) stack.push(p - w); if (y < h - 1) stack.push(p + w);
  }
  ctx.putImageData(data, 0, 0);
  const blob = await new Promise<Blob>((res) => cv.toBlob((b) => res(b!), "image/png"));
  return new File([blob], `cutout-${Date.now()}.png`, { type: "image/png" });
}
