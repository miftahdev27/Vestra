/**
 * Programmatic placeholder garment art (transparent SVG). URL format:
 *   /garment/{type}-{hex}-{side}.svg   e.g. /garment/tee-0e0e0e-front.svg
 * Replace with real photos from Admin → Products at any time.
 */
export const GARMENT_TYPES = ["tee", "graphic", "hoodie", "zip", "shirt", "plaid", "stripe", "bomber", "trucker", "cargo", "sweat", "cap", "tote"] as const;

function shade(hex: string, amt: number) {
  const n = parseInt(hex, 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((v) => v.toString(16).padStart(2, "0")).join("");
}
const TEE = "M140 40 L100 55 L38 108 L74 160 L110 136 L110 440 L290 440 L290 136 L326 160 L362 108 L300 55 L260 40 Q200 {N} 140 40 Z";
const LONG = "M140 40 L95 58 Q62 80 55 150 L40 395 L82 400 L108 190 L108 440 L292 440 L292 190 L318 400 L360 395 L345 150 Q338 80 305 58 L260 40 Q200 {N} 140 40 Z";
const PANTS = "M118 40 L282 40 L302 440 L214 440 L200 170 L186 440 L98 440 Z";

export function garmentSvg(type: string, hex: string, side: "front" | "back") {
  const base = `#${hex}`, dark = `#${shade(hex, -0.28)}`, light = `#${shade(hex, 0.18)}`;
  const isLight = parseInt(hex.slice(0, 2), 16) + parseInt(hex.slice(2, 4), 16) + parseInt(hex.slice(4, 6), 16) > 560;
  const ink = isLight ? "#0e0e0e" : "#f4f2ee";
  const neck = side === "front" ? "82" : "54";
  let fill = base, defs = "", body = "", extra = "";
  if (type === "plaid") {
    defs = `<pattern id="p" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#1d2a4a"/><rect x="0" y="22" width="60" height="10" fill="#2f6b4f" opacity=".85"/><rect x="22" y="0" width="10" height="60" fill="#2f6b4f" opacity=".7"/><rect x="0" y="48" width="60" height="2" fill="#c9d2e8" opacity=".5"/><rect x="48" y="0" width="2" height="60" fill="#c9d2e8" opacity=".5"/></pattern>`;
    fill = "url(#p)";
  } else if (type === "stripe") {
    defs = `<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#eef4fb"/><rect width="7" height="16" fill="${base}"/></pattern>`;
    fill = "url(#p)";
  }
  defs += `<linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>`;
  const stitch = `stroke="${dark}" stroke-width="1.6" fill="none" stroke-dasharray="4 4" opacity=".7"`;
  const top = (p: string) => `<path d="${p.replace("{N}", neck)}" fill="${fill}"/><path d="${p.replace("{N}", neck)}" fill="url(#g)"/>`;

  switch (type) {
    case "tee": case "graphic":
      body = top(TEE) + `<path d="M140 40 Q200 ${neck} 260 40" stroke="${dark}" stroke-width="7" fill="none"/><path d="M112 430 L288 430" ${stitch}/>`;
      if (type === "graphic") extra = side === "front"
        ? `<circle cx="200" cy="170" r="34" fill="#c6ff3d"/><text x="200" y="176" font-family="monospace" font-size="15" font-weight="700" text-anchor="middle" fill="#0e0e0e">PULSE</text>`
        : `<text x="200" y="190" font-family="sans-serif" font-size="34" font-weight="800" text-anchor="middle" fill="#c6ff3d" letter-spacing="4">VESTRA</text><text x="200" y="214" font-family="monospace" font-size="11" text-anchor="middle" fill="${ink}" opacity=".7">WEAR THE QUIET LOUD</text>`;
      else if (side === "back") extra = `<text x="200" y="98" font-family="monospace" font-size="10" text-anchor="middle" fill="${ink}" opacity=".55">VESTRA · 240 GSM</text>`;
      break;
    case "shirt": case "plaid": case "stripe":
      body = top(TEE) + (side === "front"
        ? `<path d="M140 40 L172 96 L200 70 L228 96 L260 40 L232 34 L200 60 L168 34 Z" fill="${type === "shirt" ? light : "#1a2440"}" opacity=".95"/><path d="M200 70 L200 440" stroke="${dark}" stroke-width="2"/>${[120, 180, 240, 300, 360].map((y) => `<circle cx="207" cy="${y}" r="3.5" fill="#e9e6df"/>`).join("")}<rect x="128" y="150" width="46" height="52" fill="none" stroke="${dark}" stroke-width="1.5"/>`
        : `<path d="M140 40 Q200 54 260 40 L262 52 Q200 66 138 52 Z" fill="#1a2440" opacity=".8"/><path d="M110 120 L290 120" ${stitch}/>`)
        + (type === "plaid" ? `<path d="M38 108 L74 160 L110 136 L100 55 Z" fill="#2f6b4f"/><path d="M362 108 L326 160 L290 136 L300 55 Z" fill="#2f6b4f"/>` : "");
      break;
    case "hoodie": case "zip":
      body = (side === "front"
        ? `<path d="M138 42 Q150 -6 200 -8 Q250 -6 262 42 Q200 96 138 42 Z" fill="${dark}"/>`
        : "") + top(LONG) + (side === "front"
        ? `<path d="M140 40 Q200 96 260 40" stroke="${dark}" stroke-width="10" fill="none"/>${type === "hoodie"
          ? `<path d="M140 300 L260 300 L282 392 L118 392 Z" fill="${dark}" opacity=".35"/><path d="M186 70 L182 150 M214 70 L218 150" stroke="#e9e6df" stroke-width="3"/>`
          : `<path d="M200 66 L200 440" stroke="#c9c6bd" stroke-width="5"/><rect x="194" y="110" width="12" height="20" fill="#c9c6bd"/><path d="M130 320 L172 320 L172 380 M270 320 L228 320 L228 380" stroke="${dark}" stroke-width="2" fill="none"/>`}`
        : `<path d="M136 46 Q150 0 200 -4 Q250 0 264 46 Q248 150 200 160 Q152 150 136 46 Z" fill="${base}"/><path d="M136 46 Q150 0 200 -4 Q250 0 264 46 Q248 150 200 160 Q152 150 136 46 Z" fill="url(#g)"/><path d="M200 0 L200 158" stroke="${dark}" stroke-width="1.5"/>`)
        + `<rect x="108" y="418" width="184" height="22" fill="${dark}" opacity=".5"/><rect x="40" y="380" width="42" height="20" fill="${dark}" opacity=".5"/><rect x="318" y="380" width="42" height="20" fill="${dark}" opacity=".5"/>`;
      break;
    case "bomber": case "trucker":
      body = top(LONG) + (type === "bomber"
        ? `<path d="M140 40 Q200 ${neck} 260 40" stroke="${dark}" stroke-width="12" fill="none"/><rect x="108" y="410" width="184" height="30" fill="${dark}"/><rect x="40" y="378" width="42" height="22" fill="${dark}"/><rect x="318" y="378" width="42" height="22" fill="${dark}"/>${side === "front" ? `<path d="M200 70 L200 410" stroke="#8a8a85" stroke-width="3"/><path d="M262 140 L292 128" stroke="#c6ff3d" stroke-width="6"/>` : ""}`
        : `<path d="M140 40 L170 92 L200 60 L230 92 L260 40" fill="${dark}"/><path d="M108 220 L292 220" ${stitch}/>${side === "front" ? `<path d="M200 60 L200 440" stroke="${dark}" stroke-width="2"/>${[110, 170, 250, 320, 390].map((y) => `<circle cx="210" cy="${y}" r="4" fill="#c8a35a"/>`).join("")}<rect x="126" y="140" width="50" height="56" fill="none" ${stitch.replace('fill="none"', "")}/><rect x="224" y="140" width="50" height="56" fill="none" ${stitch.replace('fill="none"', "")}/>` : `<path d="M140 150 L200 210 L260 150" ${stitch}/>`}<path d="M108 410 L292 410" ${stitch}/>`);
      if (type === "bomber") body = body.replace(`fill="${fill}"/>`, `fill="${fill}"/><path d="${LONG.replace("{N}", neck)}" fill="#fff" opacity=".05"/>`);
      break;
    case "cargo": case "sweat":
      body = `<path d="${PANTS}" fill="${fill}"/><path d="${PANTS}" fill="url(#g)"/><rect x="118" y="40" width="164" height="26" fill="${dark}"/>` + (type === "cargo"
        ? `<rect x="104" y="230" width="44" height="64" fill="${dark}" opacity=".6"/><rect x="252" y="230" width="44" height="64" fill="${dark}" opacity=".6"/><path d="M120 66 Q150 110 140 140 M280 66 Q250 110 260 140" stroke="${dark}" stroke-width="2" fill="none"/>`
        : `<rect x="98" y="414" width="88" height="26" fill="${dark}" opacity=".6"/><rect x="214" y="414" width="88" height="26" fill="${dark}" opacity=".6"/>${side === "front" ? `<path d="M192 66 L188 120 M208 66 L212 120" stroke="#e9e6df" stroke-width="3"/>` : ""}`)
        + `<path d="M200 66 L200 170" stroke="${dark}" stroke-width="2"/>`;
      break;
    case "cap":
      body = side === "front"
        ? `<path d="M90 230 Q90 90 200 86 Q310 90 310 230 Z" fill="${base}"/><path d="M90 230 Q90 90 200 86 Q310 90 310 230 Z" fill="url(#g)"/><path d="M200 88 L200 230 M145 100 Q130 160 140 230 M255 100 Q270 160 260 230" stroke="${dark}" stroke-width="1.5" fill="none"/><path d="M70 236 Q200 290 330 236 Q320 224 200 222 Q80 224 70 236 Z" fill="${dark}"/><text x="200" y="182" font-family="sans-serif" font-size="22" font-weight="800" text-anchor="middle" fill="${hex.toLowerCase() === "c6ff3d" ? "#0e0e0e" : "#c6ff3d"}" letter-spacing="2">VSTR</text><circle cx="200" cy="86" r="6" fill="${dark}"/>`
        : `<path d="M90 230 Q90 90 200 86 Q310 90 310 230 Z" fill="${base}"/><path d="M90 230 Q90 90 200 86 Q310 90 310 230 Z" fill="url(#g)"/><path d="M160 230 Q200 180 240 230 Z" fill="#0b0b0a" opacity=".5"/><rect x="170" y="212" width="60" height="10" fill="${dark}"/><circle cx="200" cy="86" r="6" fill="${dark}"/>`;
      break;
    case "tote":
      body = `<path d="M150 150 Q150 40 200 40 Q250 40 250 150" stroke="${dark}" stroke-width="14" fill="none"/><rect x="100" y="140" width="200" height="270" fill="${base}"/><rect x="100" y="140" width="200" height="270" fill="url(#g)"/><path d="M100 160 L300 160" ${stitch}/>${side === "front" ? `<text x="200" y="300" font-family="sans-serif" font-size="30" font-weight="800" text-anchor="middle" fill="${ink}" letter-spacing="3">VESTRA</text><text x="200" y="322" font-family="monospace" font-size="10" text-anchor="middle" fill="${ink}" opacity=".6">EVERYDAY CARRY</text>` : ""}`;
      break;
    default:
      body = top(TEE);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -20 400 480" width="800" height="960"><defs>${defs}</defs>${body}${extra}</svg>`;
}
