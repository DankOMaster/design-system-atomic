#!/usr/bin/env node
// Measure a live site's design values: to start a DS inspired by it (never a copy of its brand),
// or to harvest the values your own site already uses before unifying it (references/unify.md).
// Usage: node extract.mjs <url...> [--out folder] [--max-height 12000]
// Several URLs of the same site: measures are added up into one summary (screenshots per page).
//
// Opens the page in a headless browser at desktop (1440) and phone (390) widths and reads what is
// actually drawn: colors with their share of the screen, fonts, text sizes, spacing, radii, shadows,
// breakpoints, the site's own CSS variables. Close colors are merged. Writes, in the out folder:
//   extract.json   all values, with counts
//   summary.md     one screen to read: the values to build tokens from
//   desktop.png / mobile.png (first screen), desktop-full.jpg / mobile-full.jpg (whole page);
//   2nd URL onward: desktop-2.png, mobile-2-full.jpg...
// Needs Playwright: npm i -D playwright && npx playwright install chromium
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const argv = process.argv.slice(2);
const urls = [];
let out = null, maxHeight = 12000;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--out") out = argv[++i];
  else if (a === "--max-height") maxHeight = +argv[++i] || maxHeight;
  else if (a === "--help" || a === "-h") { console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1).join("\n").split(/\n(?!\/\/)/)[0].split("\n").map((l) => l.replace(/^\/\/ ?/, "")).join("\n")); process.exit(0); }
  else if (/^https?:\/\//.test(a)) urls.push(a);
  else { console.error(`Unknown argument: ${a}`); process.exit(2); }
}
if (!urls.length) { console.error("Usage: node extract.mjs <url...> [--out folder] [--max-height 12000]"); process.exit(2); }
const url = urls[0];
out = out || new URL(url).hostname.replace(/^www\./, "") + "-extract";
fs.mkdirSync(out, { recursive: true });

function loadPlaywright() {
  const roots = [path.join(process.cwd(), "noop.js")];
  try { roots.push(path.join(execSync("npm root -g", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(), "noop.js")); } catch {}
  for (const r of roots) { try { return createRequire(r)("playwright"); } catch {} }
  return null;
}
const pw = loadPlaywright();
if (!pw) { console.error("Playwright not found. Install: npm i -D playwright && npx playwright install chromium"); process.exit(2); }
let browser = null;
for (const opts of [{}, { channel: "chrome" }, { channel: "msedge" }]) { try { browser = await pw.chromium.launch(opts); break; } catch {} }
if (!browser) { console.error("No browser. Run: npx playwright install chromium"); process.exit(2); }

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const UA_PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

// Runs inside the page. Returns raw measures; all grouping happens in Node.
async function measure(maxHeight) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Any CSS color (rgb, oklch, color(), named) -> [r,g,b,a] by painting one pixel.
  const cv = document.createElement("canvas"); cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const cache = new Map();
  const rgba = (c) => {
    if (cache.has(c)) return cache.get(c);
    let v = null;
    if (c && c !== "transparent" && c !== "rgba(0, 0, 0, 0)") {
      cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      const a = d[3] / 255;
      v = a === 0 ? null : [0, 1, 2].map((i) => Math.min(255, Math.round(d[i] / a))).concat(+a.toFixed(2));
    }
    cache.set(c, v); return v;
  };
  const over = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => Math.round(top[i] * a + under[i] * (1 - a))).concat(1); };
  const styleOf = new Map();
  const cs = (el) => { let s = styleOf.get(el); if (!s) { s = getComputedStyle(el); styleOf.set(el, s); } return s; };
  // Background drawn at an element: its own color over its parents' (alpha composited). "image" if a picture.
  const bgAt = (el) => {
    const layers = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const s = cs(e);
      if (/^(IMG|VIDEO|CANVAS|PICTURE|IFRAME)$/.test(e.tagName) || /url\(/.test(s.backgroundImage)) return "image";
      if (/gradient\(/.test(s.backgroundImage)) return "gradient";
      const c = rgba(s.backgroundColor);
      if (c) { layers.push(c); if (c[3] >= 0.99) break; }
    }
    let base = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) base = layers[i][3] >= 0.99 ? layers[i] : over(layers[i], base);
    return base.slice(0, 3).join(",");
  };

  // 1. Surface share: sample a grid on each screen of the page.
  if (document.body.scrollHeight > document.documentElement.scrollHeight + 10) { const s = document.createElement("style"); s.textContent = "html,body{height:auto!important;overflow:visible!important}"; document.head.append(s); }
  const H = Math.min(document.documentElement.scrollHeight, maxHeight);
  const surfaces = {}; let samples = 0;
  const step = Math.max(16, Math.round(innerWidth / 60));
  for (let y = 0; y < H; y += innerHeight) {
    window.scrollTo(0, y); await sleep(150);
    const rows = Math.min(innerHeight, H - y);
    for (let py = step / 2; py < rows; py += step) for (let px = step / 2; px < innerWidth; px += step) {
      const el = document.elementFromPoint(px, py); if (!el) continue;
      const k = bgAt(el); surfaces[k] = (surfaces[k] || 0) + 1; samples++;
    }
  }
  window.scrollTo(0, 0); await sleep(200);

  // 2. Text: each visible text run, weighted by its characters.
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.textContent.replace(/\s+/g, " ").trim(); if (!t) continue;
    const el = n.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) continue;
    const s = cs(el); if (s.visibility === "hidden" || s.display === "none" || +s.opacity === 0) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.top + scrollY > maxHeight) continue;
    const c = rgba(s.color); if (!c) continue;
    const fs = parseFloat(s.fontSize);
    const lh = s.lineHeight === "normal" ? null : parseFloat(s.lineHeight);
    texts.push({
      chars: t.length, color: c.slice(0, 3).join(","), alpha: c[3], bg: bgAt(el),
      family: s.fontFamily.split(",")[0].replace(/["']/g, "").trim(), stack: s.fontFamily,
      size: Math.round(fs * 10) / 10, weight: +s.fontWeight || 400,
      lh: lh ? Math.round((lh / fs) * 100) / 100 : null,
      ls: s.letterSpacing === "normal" ? 0 : Math.round((parseFloat(s.letterSpacing) / fs) * 1000) / 1000,
      upper: s.textTransform === "uppercase", tag: el.closest("h1,h2,h3,h4,h5,h6,button,a,label,li,p")?.tagName.toLowerCase() || el.tagName.toLowerCase(),
      sample: t.slice(0, 40),
    });
  }

  // 3. Boxes: spacing, radii, shadows, borders, widths, interactive colors.
  const px = (v) => Math.round(parseFloat(v) || 0);
  const boxes = { padding: {}, gap: {}, margin: {}, radius: {}, shadow: {}, border: {}, maxWidth: {}, action: {} };
  const inc = (o, k, w = 1) => { o[k] = (o[k] || 0) + w; };
  let count = 0;
  for (const el of document.body.querySelectorAll("*")) {
    if (count > 6000) break;
    const s = cs(el); if (s.display === "none" || s.visibility === "hidden") continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.top + scrollY > maxHeight) continue;
    count++;
    for (const side of ["Top", "Right", "Bottom", "Left"]) { const v = px(s["padding" + side]); if (v > 0) inc(boxes.padding, v); }
    for (const side of ["Top", "Bottom"]) { const v = px(s["margin" + side]); if (v > 0) inc(boxes.margin, v); }
    if (/flex|grid/.test(s.display)) { for (const g of [s.rowGap, s.columnGap]) { const v = px(g); if (v > 0) inc(boxes.gap, v); } }
    const rad = s.borderTopLeftRadius;
    if (rad && rad !== "0px") { const v = /%/.test(rad) ? "50%" : px(rad) >= Math.min(r.width, r.height) / 2 - 1 ? "pill" : px(rad); if (v) inc(boxes.radius, v); }
    if (s.boxShadow && s.boxShadow !== "none") inc(boxes.shadow, s.boxShadow);
    const bw = px(s.borderTopWidth) || px(s.borderBottomWidth);
    if (bw > 0 && s.borderTopStyle !== "none") { const c = rgba(s.borderTopColor) || rgba(s.borderBottomColor); if (c) inc(boxes.border, `${bw}px ${c.slice(0, 3).join(",")}${c[3] < 1 ? "@" + c[3] : ""}`); }
    if (s.maxWidth !== "none" && /px/.test(s.maxWidth) && px(s.maxWidth) >= 320) inc(boxes.maxWidth, px(s.maxWidth));
    if (el.matches("button, a, [role=button], input[type=submit]")) {
      const c = rgba(s.backgroundColor); if (c && c[3] > 0.5) inc(boxes.action, c.slice(0, 3).join(","), r.width * r.height);
    }
  }

  // 4. Breakpoints and the site's own variables (readable sheets only).
  const media = {}, vars = {};
  const walk = (rules) => { for (const r of rules) {
    if (r.media && r.cssRules) {
      for (const m of String(r.media.mediaText).matchAll(/(min|max)-width:\s*([\d.]+)(px|em|rem)|width\s*([<>]=?)\s*([\d.]+)(px|em|rem)/g)) {
        const v = m[2] ?? m[5], unit = m[3] ?? m[6]; inc(media, Math.round(unit === "px" ? +v : +v * 16));
      }
      walk(r.cssRules);
    } else if (r.cssRules) walk(r.cssRules);
    if (r.style && /^(:root|html|body)\b/.test(r.selectorText || "")) for (const p of r.style) if (p.startsWith("--")) vars[p] = r.style.getPropertyValue(p).trim();
  } };
  let unreadable = 0;
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { unreadable++; } }
  const fonts = [...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family.replace(/["']/g, "")} ${f.weight} ${f.style}`);
  return { width: innerWidth, height: H, fullHeight: document.documentElement.scrollHeight, samples, surfaces, texts, boxes, media, vars, fonts: [...new Set(fonts)], unreadable, title: document.title };
}

async function run(viewport, ua, label, url) {
  const phone = label.startsWith("mobile");
  const ctx = await browser.newContext({ viewport, userAgent: ua, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  const page = await ctx.newPage();
  let res = null;
  try { res = await page.goto(url, { waitUntil: "networkidle", timeout: 45000 }); }
  catch (e) { if (!/Timeout/i.test(e.message)) { console.error(`${label}: ${e.message.split("\n")[0]}`); process.exit(1); } }
  if (res && !res.ok()) { console.error(`${url}: HTTP ${res.status()} (error page, not measured)`); process.exit(1); }
  await page.evaluate(async (h) => { for (let y = 0; y < Math.min(document.body.scrollHeight, h); y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); }, maxHeight).catch(() => {});
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, `${label}.png`) });
  const m = await page.evaluate(measure, maxHeight);
  await page.evaluate(() => window.scrollTo(0, 0));
  const fullH = Math.min(m.fullHeight, maxHeight);
  const png = await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: fullH } }).catch(() => null);
  await page.screenshot({ path: path.join(out, `${label}-full.jpg`), type: "jpeg", quality: 60, fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: fullH } }).catch(() => {});
  // Every pixel drawn (CSS, images, canvas, layers the mouse can't hit): 16 levels per channel, average kept per bucket.
  m.pixels = png ? await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const x = c.getContext("2d"); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, b = {};
    for (let i = 0; i < d.length; i += 4 * 5) {
      const k = (d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4);
      const o = (b[k] ||= [0, 0, 0, 0]); o[0] += d[i]; o[1] += d[i + 1]; o[2] += d[i + 2]; o[3]++;
    }
    const r = {}; for (const o of Object.values(b)) r[[0, 1, 2].map((j) => Math.round(o[j] / o[3])).join(",")] = o[3];
    return r;
  }, "data:image/png;base64," + png.toString("base64")).catch(() => ({})) : {};
  await ctx.close();
  return m;
}

// Several pages: counts added up, so a value used on every page weighs more than a one-page value.
function merge(ms) {
  if (ms.length === 1) return ms[0];
  const add = (a, b) => { for (const [k, v] of Object.entries(b || {})) a[k] = (a[k] || 0) + v; return a; };
  const r = { ...ms[0], samples: 0, surfaces: {}, texts: [], boxes: {}, media: {}, vars: {}, fonts: [], unreadable: 0, pixels: {} };
  for (const m of ms) {
    r.samples += m.samples; add(r.surfaces, m.surfaces); r.texts.push(...m.texts);
    for (const k of Object.keys(m.boxes)) add((r.boxes[k] ||= {}), m.boxes[k]);
    add(r.media, m.media); r.vars = { ...m.vars, ...r.vars }; r.fonts = [...new Set([...r.fonts, ...m.fonts])];
    r.unreadable += m.unreadable; add(r.pixels, m.pixels);
  }
  return r;
}
const runs = { desktop: [], mobile: [] };
for (const [i, u] of urls.entries()) {
  const n = i ? `-${i + 1}` : "";
  runs.desktop.push(await run({ width: 1440, height: 900 }, UA, "desktop" + n, u));
  runs.mobile.push(await run({ width: 390, height: 844 }, UA_PHONE, "mobile" + n, u));
}
await browser.close();
const desk = merge(runs.desktop), mob = merge(runs.mobile);

// ---------- Grouping (Node) ----------
const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
function oklab([r, g, b]) {
  [r, g, b] = [r, g, b].map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const isColor = (k) => /^\d/.test(k);
const parse = (k) => k.split(",").map(Number);
const hex = (k) => "#" + parse(k).map((x) => x.toString(16).padStart(2, "0")).join("");
const oklch = (k) => { const [L, a, b] = oklab(parse(k)); const C = Math.hypot(a, b); let h = (Math.atan2(b, a) * 180) / Math.PI; if (h < 0) h += 360; return { L: +L.toFixed(3), C: +C.toFixed(3), h: Math.round(h) }; };
const css = (k) => { const { L, C, h } = oklch(k); return `oklch(${L} ${C} ${C < 0.01 ? 0 : h})`; };
const dist = (a, b) => { const A = oklab(parse(a)), B = oklab(parse(b)); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
const lum = (k) => { const [r, g, b] = parse(k).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };

// Merge colors closer than about a just-visible difference; the heaviest member names the group.
function cluster(weights, threshold = 0.035) {
  const groups = [];
  for (const [k, w] of Object.entries(weights).sort((a, b) => b[1] - a[1])) {
    const g = isColor(k) && groups.find((g) => isColor(g.key) && dist(g.key, k) < threshold);
    if (g) { g.weight += w; g.members++; } else groups.push({ key: k, weight: w, members: 1 });
  }
  const total = groups.reduce((s, g) => s + g.weight, 0) || 1;
  return groups.map((g) => ({ ...g, share: +((100 * g.weight) / total).toFixed(1) })).sort((a, b) => b.weight - a.weight);
}
const top = (o, n = 8) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);

// Drop invisible layers (Tailwind's empty ring and shadow slots: transparent, 0 offset).
function shadowClean(o) {
  const r = {};
  for (const [v, n] of Object.entries(o)) {
    const k = v.split(/,(?![^(]*\))/).map((x) => x.trim()).filter((x) => !/^(rgba\(0, 0, 0, 0\)|transparent)/.test(x) && !/^\S+\(.*\/ 0\)/.test(x)).join(", ");
    if (k) r[k] = (r[k] || 0) + n;
  }
  return r;
}

function analyse(m) {
  const surfaces = cluster(m.surfaces);
  const tw = {}; for (const t of m.texts) tw[t.color] = (tw[t.color] || 0) + t.chars;
  const textColors = cluster(tw).map((g) => {
    // The background this color is mostly read on, for its contrast.
    const on = {}; for (const t of m.texts) if (isColor(t.bg) && (t.color === g.key || dist(t.color, g.key) < 0.035)) on[t.bg] = (on[t.bg] || 0) + t.chars;
    const bg = top(on, 1)[0]?.[0];
    return { ...g, on: bg, contrast: bg ? contrast(g.key, bg) : null };
  });
  const fam = {}; for (const t of m.texts) fam[t.family] = (fam[t.family] || 0) + t.chars;
  const chars = sum(m.texts, (t) => t.chars) || 1;
  // Text styles: size + weight + family, weighted by characters.
  const st = {};
  for (const t of m.texts) {
    const k = `${t.size}|${t.weight}|${t.family}`;
    const s = (st[k] ||= { size: t.size, weight: t.weight, family: t.family, chars: 0, runs: 0, lh: {}, ls: {}, upper: 0, tags: {}, sample: t.sample });
    s.chars += t.chars; s.runs++; s.upper += t.upper ? t.chars : 0;
    if (t.lh) s.lh[t.lh] = (s.lh[t.lh] || 0) + t.chars;
    s.ls[t.ls] = (s.ls[t.ls] || 0) + t.chars; s.tags[t.tag] = (s.tags[t.tag] || 0) + 1;
  }
  const styles = Object.values(st)
    .map((s) => ({ ...s, share: +((100 * s.chars) / chars).toFixed(1), lh: +(top(s.lh, 1)[0]?.[0] ?? 0) || null, ls: +top(s.ls, 1)[0][0], upper: s.upper > s.chars / 2, tags: top(s.tags, 3).map(([k]) => k) }))
    .filter((s) => s.runs >= 2 || s.share >= 1 || s.size >= 24).sort((a, b) => b.size - a.size);
  const spacing = {}; for (const k of ["padding", "gap", "margin"]) for (const [v, n] of Object.entries(m.boxes[k])) spacing[v] = (spacing[v] || 0) + n;
  const spTotal = sum(Object.values(spacing), (x) => x) || 1;
  const onGrid = (g) => Math.round((100 * sum(Object.entries(spacing).filter(([v]) => v % g === 0), ([, n]) => n)) / spTotal);
  return {
    pixels: cluster(m.pixels || {}, 0.05).slice(0, 8),
    surfaces: surfaces.slice(0, 8), textColors: textColors.slice(0, 6), action: cluster(m.boxes.action).filter((g) => isColor(g.key)).slice(0, 4),
    families: top(fam, 4).map(([f, n]) => ({ family: f, share: +((100 * n) / chars).toFixed(1), stack: m.texts.find((t) => t.family === f)?.stack })),
    styles, spacing: top(spacing, 12).map(([v, n]) => ({ px: +v, count: n })).sort((a, b) => a.px - b.px), grid4: onGrid(4), grid8: onGrid(8),
    radius: top(m.boxes.radius, 8).map(([v, n]) => ({ value: isNaN(+v) ? v : +v, count: n })),
    shadows: top(shadowClean(m.boxes.shadow), 5).map(([v, n]) => ({ value: v, count: n })),
    borders: top(m.boxes.border, 5).map(([v, n]) => ({ value: v, count: n })),
    maxWidth: top(m.boxes.maxWidth, 4).map(([v, n]) => ({ px: +v, count: n })),
    breakpoints: top(m.media, 8).map(([v, n]) => ({ px: +v, count: n })).sort((a, b) => a.px - b.px),
    fonts: m.fonts, vars: m.vars, unreadable: m.unreadable, height: m.height, fullHeight: m.fullHeight, title: m.title,
  };
}

const D = analyse(desk), M = analyse(mob);
const chroma = (k) => (isColor(k) ? oklch(k).C : 0);
// Role hints only: the person names roles from the summary and the screenshots (references/extract.md).
// Background: the color covering most of the drawn page, else the main CSS background.
const bg = (D.pixels[0]?.share >= 40 && isColor(D.pixels[0].key) && (D.surfaces.find((s) => isColor(s.key) && dist(s.key, D.pixels[0].key) < 0.05)?.key || D.pixels[0].key)) || D.surfaces.find((s) => isColor(s.key))?.key;
// Text = the most contrasted of the common text colors; muted = the next one still readable (3:1).
const common = D.textColors.filter((g) => g.share >= 10 && isColor(g.key)).sort((a, b) => (b.contrast ?? 0) - (a.contrast ?? 0));
const text = common[0]?.key || D.textColors[0]?.key;
// Accent: the most colorful CSS color; else the most colorful drawn pixels (may come from a photo: check the screenshot).
const byChroma = (l) => l.filter((g) => chroma(g.key) > 0.06).sort((a, b) => chroma(b.key) - chroma(a.key));
const cssAccent = byChroma([...D.action, ...D.surfaces, ...D.textColors])[0], pxAccent = byChroma(D.pixels.filter((p) => p.share >= 2))[0];
const hints = { bg, text, muted: D.textColors.find((g) => g.key !== text && g.contrast >= 3 && g.contrast < (common[0]?.contrast ?? 99))?.key, accent: (cssAccent || pxAccent)?.key, accentFrom: cssAccent ? "css" : pxAccent ? "pixels" : null };
const colorVars = Object.entries(D.vars).filter(([, v]) => /#|rgb|hsl|oklch|lab\(/.test(v)).length;

fs.writeFileSync(path.join(out, "extract.json"), JSON.stringify({ url, urls, date: new Date().toISOString().slice(0, 10), desktop: D, mobile: M, hints }, null, 1));

// ---------- One-screen summary ----------
const c = (k) => (isColor(k) ? `${hex(k)} ${css(k)}` : k);
const near = (list, k) => list.find((x) => x.key === k || (isColor(x.key) && isColor(k) && dist(x.key, k) < 0.035));
const L = [];
L.push(`# ${new URL(url).hostname}, measured ${new Date().toISOString().slice(0, 10)}${urls.length > 1 ? `, ${urls.length} pages added up` : ""}`);
if (urls.length > 1) L.push(`Pages: ${urls.map((u) => new URL(u).pathname).join(", ")}. Heights below: first page.`);
L.push(`Page height ${D.fullHeight}px desktop, ${M.fullHeight}px phone${D.fullHeight > maxHeight ? ` (measured the first ${maxHeight}px)` : ""}. Screenshots: desktop.png, mobile.png, *-full.jpg.`);
L.push("", "## Colors (share of the screen, desktop | phone)");
L.push(`- pixels (all drawn, images included): ${D.pixels.slice(0, 6).map((p) => `${hex(p.key)} ${p.share}%`).join(", ")}`);
for (const s of D.surfaces.slice(0, 6)) { const p = near(M.surfaces, s.key); L.push(`- css background ${c(s.key)}: ${s.share}% | ${p ? p.share + "%" : "-"}`); }
for (const t of D.textColors.slice(0, 4)) L.push(`- text ${c(t.key)}: ${t.share}% of characters${t.on ? `, ${t.contrast}:1 on ${hex(t.on)}` : ""}`);
for (const a of D.action.slice(0, 3)) L.push(`- buttons/links background ${c(a.key)}`);
L.push(`- hints: bg ${hints.bg ? hex(hints.bg) : "?"}, text ${hints.text ? hex(hints.text) : "?"}, muted ${hints.muted ? hex(hints.muted) : "?"}, accent ${hints.accent ? hex(hints.accent) + (hints.accentFrom === "pixels" ? " (from pixels: image or canvas? check the screenshot)" : "") : "none (neutral site)"}`);
L.push("", "## Type");
for (const f of D.families) L.push(`- ${f.family}: ${f.share}% of text (stack: ${f.stack})`);
L.push(`- loaded fonts: ${D.fonts.slice(0, 6).join("; ") || "none (system)"}`);
L.push("", "| px desk / phone | weight | line h. (ratio) | where |", "|---|---|---|---|");
for (const s of D.styles.slice(0, 10)) {
  const ph = M.styles.filter((x) => x.family === s.family && x.weight === s.weight && x.tags.some((t) => s.tags.includes(t))).sort((a, b) => Math.abs(a.size - s.size) - Math.abs(b.size - s.size))[0];
  L.push(`| ${s.size} / ${ph ? ph.size : "-"} | ${s.weight}${s.upper ? " caps" : ""}${s.ls ? ` ls ${s.ls}em` : ""} | ${s.lh ?? "normal"} | ${s.tags.join(" ")} ${s.share}% "${s.sample.slice(0, 18)}" |`);
}
L.push("", "## Layout");
L.push(`- spacing (px×count): ${D.spacing.map((s) => `${s.px}×${s.count}`).join(" ")}; on a 4px grid ${D.grid4}%, 8px ${D.grid8}%`);
L.push(`- radii: ${D.radius.map((r) => `${r.value}${typeof r.value === "number" ? "px" : ""}×${r.count}`).join(" ") || "none (square)"}`);
L.push(`- shadows: ${D.shadows.length ? D.shadows.slice(0, 3).map((s) => `${s.value} ×${s.count}`).join(" | ") : "none"}`);
L.push(`- borders: ${D.borders.slice(0, 3).map((b) => b.value.replace(/(\d+,\d+,\d+)/, (k) => hex(k)) + " ×" + b.count).join(" | ") || "none"}`);
L.push(`- content max widths: ${D.maxWidth.map((w) => w.px + "px").join(" ") || "none set"}; breakpoints: ${D.breakpoints.map((b) => b.px).join(" ") || "none readable"}${D.unreadable ? ` (${D.unreadable} sheets unreadable)` : ""}`);
L.push(`- site variables on :root: ${Object.keys(D.vars).length} (${colorVars} colors), full list in extract.json`);
fs.writeFileSync(path.join(out, "summary.md"), L.join("\n") + "\n");
console.log(L.join("\n"));
console.log(`\nWritten: ${path.resolve(out)}/ (extract.json, summary.md, screenshots)`);
