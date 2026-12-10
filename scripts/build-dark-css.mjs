// Generates web/assets/css/dark.css: the dark theme for the site's existing stylesheets.
// The site's CSS hard-codes its light colours in hundreds of rules, so instead of editing each one this reads every
// rule, and for each declaration that paints a light background, a light border or navy/slate text, writes the same
// selector under [data-theme='dark'] with the dark token. Hand-written dark rules live in theme.css.
// Run after changing any stylesheet: node scripts/build-dark-css.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(import.meta.dirname, '../web/assets/css');
const SOURCES = ['main.css', 'future-gen.css', 'fixes.css'];

// Variables resolve to the colours their :root declares, so `var(--white)` counts as white.
const vars = {};
for (const f of SOURCES) for (const m of readFileSync(`${dir}/${f}`, 'utf8').matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) vars[m[1]] ??= m[2].trim();
const resolveVars = (v, depth = 0) => (depth > 4 ? v : v.replace(/var\((--[\w-]+)(?:\s*,\s*([^)]+))?\)/g, (_, n, fb) => resolveVars(vars[n] ?? fb ?? '', depth + 1)));

const lum = ([r, g, b]) => { const c = [r, g, b].map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
function colours(value) {
  const out = [];
  const v = resolveVars(value);
  for (const m of v.matchAll(/#([0-9a-f]{3,8})\b/gi)) {
    let h = m[1]; if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const a = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1;
    out.push({ rgb: [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), a });
  }
  for (const m of v.matchAll(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)/gi)) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    out.push({ rgb: [+m[1], +m[2], +m[3]], a });
  }
  if (/\bwhite\b/i.test(v)) out.push({ rgb: [255, 255, 255], a: 1 });
  return out;
}
// Faint white overlays (alpha up to 0.5) are drawn for navy grounds already, so they are left alone.
const isLight = (cs) => cs.length > 0 && cs.every((c) => lum(c.rgb) > 0.72 && c.a > 0.5);
// Text: navy ink, saturated brand blue (links, eyebrows) and slate greys each get their own dark token.
const textToken = (cs) => {
  if (cs.length !== 1 || cs[0].a < 0.5) return null;
  const [r, , b] = cs[0].rgb, L = lum(cs[0].rgb);
  if (L >= 0.3) return null;
  if (b - r > 100 && L > 0.05) return 'var(--dk-link)';
  if (L < 0.05) return 'var(--dk-ink)';
  return 'var(--dk-ink-soft)';
};

function darkDecls(body) {
  const decls = body.split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const i = d.indexOf(':'); return [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()]; });
  const bg = decls.find(([p]) => p === 'background' || p === 'background-color');
  const bgCs = bg ? colours(bg[1]) : [];
  // A faint tint (alpha under 0.3) sits on the page, so navy text on it still needs the dark ink.
  const ownBgIsColoured = bgCs.length > 0 && !isLight(bgCs) && bgCs.some((c) => c.a >= 0.3);
  const out = [];
  for (const [p, raw] of decls) {
    const imp = /!important/.test(raw) ? ' !important' : '';
    const v = raw.replace(/!important/, '').trim();
    if (/url\(/.test(v)) continue;
    const cs = colours(v);
    if (!cs.length) continue;
    if ((p === 'background' || p === 'background-color') && isLight(cs)) {
      const translucent = cs.every((c) => c.a < 0.97);
      const white = cs.every((c) => lum(c.rgb) > 0.97);
      out.push(`background:${translucent ? 'var(--dk-glass)' : white ? 'var(--dk-surface)' : 'var(--dk-tint)'}${imp}`);
    } else if (p === 'color' && !ownBgIsColoured) {
      const t = textToken(cs);
      if (t) out.push(`color:${t}${imp}`);
    } else if ((p === 'border' || /^border-(top|right|bottom|left)$/.test(p) || /border-color$/.test(p) || p === 'outline-color') && isLight(cs) && cs.every((c) => c.a > 0.97)) {
      // Translucent white borders are outlines drawn for navy grounds: they stay.
      out.push(`${p === 'border' || /^border-(top|right|bottom|left)$/.test(p) ? p + '-color' : p}:var(--dk-line)${imp}`);
    }
  }
  return out;
}

const scope = (sel) => sel.split(',').map((s) => s.trim()).filter(Boolean).map((s) =>
  /^(html|:root)\b/.test(s) ? s.replace(/^(html|:root)/, "html[data-theme='dark']") : /^body\b/.test(s) ? `html[data-theme='dark'] ${s}` : `html[data-theme='dark'] ${s}`).join(',\n');

// A small CSS walker: enough for flat rules inside @media and @supports. @keyframes and @font-face are skipped.
function walk(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '';
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) break;
    const head = css.slice(i, open).trim();
    let depth = 1, j = open + 1;
    while (j < css.length && depth) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    const body = css.slice(open + 1, j - 1);
    if (/^@(media|supports)/.test(head)) { const inner = walk(body); if (inner) out += `${head}{\n${inner}}\n`; }
    else if (!head.startsWith('@') && !/^(from|to|\d+%)/.test(head)) { const d = darkDecls(body); if (d.length) out += `${scope(head)}{${d.join(';')}}\n`; }
    i = j;
  }
  return out;
}

let result = '/* Generated by scripts/build-dark-css.mjs from ' + SOURCES.join(', ') + '. Do not edit: change theme.css or rerun. */\n';
for (const f of SOURCES) result += `\n/* ---- ${f} ---- */\n` + walk(readFileSync(`${dir}/${f}`, 'utf8'));
// Pages with their own <style> block: their rules are page-specific selectors, so they are safe to list here too.
const web = resolve(dir, '../..');
for (const f of readdirSync(web).filter((n) => n.endsWith('.html')).sort()) {
  const blocks = [...readFileSync(`${web}/${f}`, 'utf8').matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  const out = blocks && walk(blocks);
  if (out) result += `\n/* ---- ${f} <style> ---- */\n` + out;
}
writeFileSync(`${dir}/dark.css`, result);
console.log(`dark.css: ${result.split('\n').length} lines`);
