/** Builds the runtime CSS-variable stylesheet from theme settings (server-rendered → no flash). */
import { contrast, type Palette, type ThemeSettings } from "./settings-defaults";
const vars = (p: Palette) =>
  `--bg:${p.bg};--surface:${p.surface};--text:${p.text};--muted:${p.muted};--border:${p.border};--accent:${p.accent};--accent-text:${p.accentText};--sale:${p.sale};--success:${p.success};--header:${p.header};--footer:${p.footer};--footer-text:${contrast(p.footer, "#ffffff") > contrast(p.footer, "#0e0e0e") ? "#F4F2EE" : "#0E0E0E"};`;
export function themeCss(t: ThemeSettings) {
  return `:root{${vars(t.light)}--radius-btn:${t.radiusButton}px;--radius-card:${t.radiusCard}px;--font-heading:var(--f-${t.headingFont}),var(--f-hind),sans-serif;--font-body:var(--f-${t.bodyFont}),var(--f-hind),sans-serif;--font-bn:var(--f-${t.bnFont}),sans-serif;--font-scale:${t.fontScale};color-scheme:light}html.dark{${vars(t.dark)}color-scheme:dark}`;
}
/**
 * Runs before paint. A first-time visitor always gets light mode unless the site's default is
 * explicitly dark; only a deliberate "system" choice (stored after a click) follows the OS.
 */
export function modeScript(defaultMode: string) {
  return `(function(){try{var s=localStorage.getItem('vestra-mode');var m=s||('${defaultMode}'==='dark'?'dark':'light');var d=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;
}
