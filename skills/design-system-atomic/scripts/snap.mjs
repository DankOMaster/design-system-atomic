#!/usr/bin/env node
// Full-page screenshots of a site's pages, and how many pixels changed since an earlier run.
// Usage: node snap.mjs <url...> --out <folder> [--against <folder>] [--hide "<css selector>"] [--widths 1440,390] [--max-height 12000]
//
// Takes each page at desktop (1440) and phone (390) widths, animations off, lazy images loaded.
// Files are named from the URL path (/blog/post -> blog-post-1440.png), so "before" can be the live site
// and "after" a local server: the same path is compared.
// --against <folder>: compares with the screenshots there; writes <name>.diff.png (changed pixels in red
//   over a faded page) and a table: changed share, changed rows, height before -> after.
//   A height change shifts everything below it: rows are matched like lines in a text diff, so only the
//   changed bands are red and counted; the rest is the same, only shifted.
//   Exit 1 if any page changed (expected only where the approved changes list says so), 0 if none.
// --hide: elements that move on their own (carousel, date, ad, random order), hidden before the shot.
// --images <folder>: app screens instead of URLs (Mac, iOS, Android, Windows). The PNGs already in that
//   folder are the shots (same file name = same screen); with --against they are compared the same way.
//   Usage: node snap.mjs --images snaps/after --against snaps/before
// Needs Playwright: npm i -D playwright && npx playwright install chromium
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const argv = process.argv.slice(2);
const urls = [];
let out = null, against = null, images = null, hide = [], widths = [1440, 390], maxHeight = 12000;
const usage = () => fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1).join("\n").split(/\n(?!\/\/)/)[0].split("\n").map((l) => l.replace(/^\/\/ ?/, "")).join("\n");
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--out") out = argv[++i];
  else if (a === "--against") against = argv[++i];
  else if (a === "--hide") hide.push(argv[++i]);
  else if (a === "--images") images = argv[++i];
  else if (a === "--widths") widths = String(argv[++i]).split(",").map(Number).filter((w) => w > 0);
  else if (a === "--max-height") maxHeight = +argv[++i] || maxHeight;
  else if (a === "--help" || a === "-h") { console.log(usage()); process.exit(0); }
  else if (/^https?:\/\//.test(a)) urls.push(a);
  else { console.error(`Unknown argument: ${a}`); process.exit(2); }
}
if (images) {
  if (urls.length) { console.error("--images takes no URLs."); process.exit(2); }
  if (!fs.existsSync(images)) { console.error(`--images folder not found: ${images}`); process.exit(2); }
  if (out && path.resolve(out) !== path.resolve(images)) { console.error("With --images, the shots and diffs live in that folder: drop --out."); process.exit(2); }
  out = images;
}
if ((!urls.length && !images) || !out || !widths.length) { console.error("Usage: node snap.mjs <url...> --out <folder> [--against <folder>] [--hide <selector>]"); process.exit(2); }
if (against && !fs.existsSync(against)) { console.error(`--against folder not found: ${against}`); process.exit(2); }
if (against && path.resolve(against) === path.resolve(out)) { console.error("--out and --against must be different folders (otherwise each shot is compared with itself)."); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

// Same page path = same name, whatever the host.
const nameOf = (u) => { const x = new URL(u); return ((x.pathname + x.search).replace(/\/+$/, "").replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home").toLowerCase(); };
const names = urls.map(nameOf);
const dup = names.find((n, i) => names.indexOf(n) !== i);
if (dup) { console.error(`Two URLs give the same name "${dup}": use different paths.`); process.exit(2); }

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
const FREEZE = `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}` +
  (hide.length ? `${hide.join(",")}{visibility:hidden!important}` : "");

const shots = images
  ? fs.readdirSync(images).filter((f) => /\.png$/i.test(f) && !/\.diff\.png$/i.test(f)).sort().map((f) => ({ name: f.replace(/\.png$/i, ""), file: path.join(images, f), cut: false }))
  : [];
if (images && !shots.length) { console.error(`No PNG in ${images}.`); process.exit(2); }
try {
  if (!images) for (const w of widths) {
    const phone = w < 600;
    const ctx = await browser.newContext({ viewport: { width: w, height: phone ? 844 : 900 }, userAgent: phone ? UA_PHONE : UA, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone, reducedMotion: "reduce", bypassCSP: true });
    for (const [i, u] of urls.entries()) {
      const page = await ctx.newPage();
      const res = await page.goto(u, { waitUntil: "networkidle", timeout: 45000 }).catch((e) => (/Timeout/i.test(e.message) ? null : Promise.reject(e)));
      if (res && !res.ok()) throw new Error(`${u}: HTTP ${res.status()}`);
      await page.addStyleTag({ content: FREEZE });
      // Scroll once to the bottom so lazy images load, then back to the top.
      await page.evaluate(async (h) => { for (let y = 0; y < Math.min(document.body.scrollHeight, h); y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)); } window.scrollTo(0, 0); await document.fonts.ready; }, maxHeight);
      await page.waitForTimeout(800);
      // A page whose body scrolls (html,body{height:100%} body{overflow:auto}) would be shot one screen tall: unroll it.
      const full = await page.evaluate(() => {
        const d = document.documentElement, b = document.body;
        if (b.scrollHeight > d.scrollHeight + 10) { const s = document.createElement("style"); s.textContent = "html,body{height:auto!important;overflow:visible!important}"; document.head.append(s); }
        return Math.max(d.scrollHeight, b.scrollHeight);
      });
      const file = path.join(out, `${names[i]}-${w}.png`);
      await page.screenshot({ path: file, fullPage: true, animations: "disabled", clip: { x: 0, y: 0, width: w, height: Math.min(full, maxHeight) } });
      shots.push({ name: `${names[i]}-${w}`, file, url: u, cut: full > maxHeight });
      await page.close();
    }
    await ctx.close();
  }

  if (!against) {
    for (const s of shots) console.log(`${s.file}${s.cut ? ` (cut at ${maxHeight}px)` : ""}`);
    console.log(`\n${shots.length} screenshots in ${path.resolve(out)}. Compare later: --against ${out}`);
  } else {
    // Pixel compare in the browser (canvas): no extra dependency.
    const page = await browser.newPage();
    const rows = [];
    let changedPages = 0, cut = 0;
    for (const s of shots) {
      const before = path.join(against, path.basename(s.file));
      if (!fs.existsSync(before)) { rows.push(`| ${s.name} | no "before" shot | - | - |`); changedPages++; continue; }
      const b64 = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
      const r = await page.evaluate(async ([a, b]) => {
        const load = async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
        const A = await load(a), B = await load(b);
        const w = Math.max(A.w, B.w);
        // A height change shifts everything below it. Rows are matched like lines in a text diff:
        // at each difference, find the nearest place where both pages agree again (no distance limit).
        // Only the rows in between are a change; shifted rows are not counted and not red.
        // Equality is exact: same browser, lossless PNG, renders repeat exactly (#777 -> #7c7c7c counts).
        // Each row gets an id (same pixels = same id, checked byte by byte once per distinct row).
        const reps = new Map(); let nextId = 0;
        const rowIds = (I) => { const u = new Uint32Array(I.d.buffer), ids = new Int32Array(I.h), blank = new Uint8Array(I.h);
          for (let y = 0; y < I.h; y++) { let hv = I.w | 0, flat = 1; const f = u[y * I.w];
            for (let X = 0; X < I.w; X++) { const v = u[y * I.w + X]; hv = (Math.imul(hv, 31) + v) | 0; if (v !== f) flat = 0; }
            blank[y] = flat; const key = I.w + ":" + hv; let list = reps.get(key); if (!list) reps.set(key, (list = []));
            let id = -1; for (const r of list) { const o1 = r.y * r.I.w, o2 = y * I.w; let eq = r.I.w === I.w; for (let X = 0; eq && X < I.w; X++) if (r.u[o1 + X] !== u[o2 + X]) eq = false; if (eq) { id = r.id; break; } }
            if (id < 0) { id = nextId++; list.push({ I, u, y, id }); } ids[y] = id; }
          return { ids, blank }; };
        const RA = rowIds(A), RB = rowIds(B), IA = RA.ids, IB = RB.ids;
        // Where each row id appears in "after" (non-blank rows only: blank rows match anywhere).
        const posB = new Map(); for (let y = 0; y < B.h; y++) if (!RB.blank[y]) { let l = posB.get(IB[y]); if (!l) posB.set(IB[y], (l = [])); l.push(y); }
        // Agree again at (p, q): rows equal for at least 8 rows holding 3 non-blank ones, or equal to the end of both.
        const agree = (p, q) => { let n = 0, nb = 0;
          while (p + n < A.h && q + n < B.h) { if (IA[p + n] !== IB[q + n]) return false; if (!RB.blank[q + n]) nb++; n++; if ((n >= 8 && nb >= 3) || n >= 400) return true; }
          return p + n === A.h && q + n === B.h; };
        const mark = new Uint8Array(B.h), from = new Int32Array(B.h).fill(-1), removed = [];
        let i = 0, j = 0;
        while (i < A.h && j < B.h) {
          if (IA[i] === IB[j]) { i++; j++; continue; }
          // Nearest anchor: a non-blank "before" row i+a found in "after" at j+b, smallest a+b.
          let fa = A.h - i, fb = B.h - j;
          for (let a = 0; a < fa + fb && i + a < A.h; a++) {
            if (RA.blank[i + a]) continue;
            const l = posB.get(IA[i + a]); if (!l) continue;
            let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m] < j) lo = m + 1; else hi = m; }
            for (let k = lo; k < l.length && l[k] - j + a < fa + fb; k++) if (agree(i + a, l[k])) { fa = a; fb = l[k] - j; break; }
          }
          // Shifted blank rows just above the anchor are not a change.
          while (fa > 0 && fb > 0 && IA[i + fa - 1] === IB[j + fb - 1]) { fa--; fb--; }
          for (let t = 0; t < fb; t++) { mark[j + t] = 1; from[j + t] = t < fa ? i + t : -1; }
          if (fb === 0) removed.push(j);
          i += fa; j += fb;
        }
        for (; j < B.h; j++) mark[j] = 1;
        if (i < A.h) removed.push(B.h);
        let any = removed.length > 0; for (let y = 0; y < B.h && !any; y++) if (mark[y]) any = true;
        if (!any) return { changed: 0, share: 0, bands: [], hA: A.h, hB: B.h, png: null };
        const h = B.h, c = document.createElement("canvas"); c.width = w; c.height = h;
        const x = c.getContext("2d"); const o = x.createImageData(w, h); const od = o.data;
        let changed = 0;
        const differs = (ya, yb, X) => ya < 0 || X >= A.w || X >= B.w || A.d[(ya * A.w + X) * 4] !== B.d[(yb * B.w + X) * 4] || A.d[(ya * A.w + X) * 4 + 1] !== B.d[(yb * B.w + X) * 4 + 1] || A.d[(ya * A.w + X) * 4 + 2] !== B.d[(yb * B.w + X) * 4 + 2];
        for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
          const i2 = (y * w + X) * 4, ib = (y * B.w + X) * 4;
          // Content removed: a red line where it was.
          const cut = removed.some((r) => y >= Math.min(r, h - 3) && y < Math.min(r, h - 3) + 3);
          // Added rows (nothing to compare with): their content in red, added space in light red.
          const added = mark[y] && from[y] < 0, ink = added && X < B.w && (B.d[ib] !== B.d[y * B.w * 4] || B.d[ib + 1] !== B.d[y * B.w * 4 + 1] || B.d[ib + 2] !== B.d[y * B.w * 4 + 2]);
          if (added) changed++;
          if ((mark[y] && !added && differs(from[y], y, X)) || ink || cut) { if (!added) changed++; od[i2] = 230; od[i2 + 1] = 0; od[i2 + 2] = 0; od[i2 + 3] = 255; }
          else if (added) { od[i2] = 255; od[i2 + 1] = 205; od[i2 + 2] = 205; od[i2 + 3] = 255; }
          else { for (let q = 0; q < 3; q++) od[i2 + q] = X < B.w ? 255 - Math.round((255 - B.d[ib + q]) * 0.25) : 255; od[i2 + 3] = 255; }
        }
        x.putImageData(o, 0, 0);
        // Bands of changed rows ("after" coordinates), gaps under 20 rows merged.
        const bands = []; for (let y = 0; y < h; y++) if (mark[y]) { const L = bands[bands.length - 1]; if (L && y - L[1] <= 20) L[1] = y; else bands.push([y, y]); }
        for (const r of removed) bands.push([r, -1]);
        bands.sort((p, q) => p[0] - q[0]);
        return { changed, share: (100 * changed) / (w * h), bands, hA: A.h, hB: B.h, png: c.toDataURL("image/png") };
      }, [b64(before), b64(s.file)]);
      if (r.bands.length) {
        changedPages++;
        fs.writeFileSync(path.join(out, `${s.name}.diff.png`), Buffer.from(r.png.split(",")[1], "base64"));
      }
      if (s.cut) cut++;
      const list = r.bands.map(([p, q]) => (q < 0 ? `removed at ${p}` : p === q ? `${p}` : `${p}-${q}`));
      const band = list.length ? (list.length > 4 ? list.slice(0, 4).join(", ") + `px +${list.length - 4} more` : list.join(", ") + "px") : "-";
      const shift = r.hA === r.hB ? r.hB : `${r.hA} -> ${r.hB} (rest same, shifted)`;
      rows.push(`| ${s.name}${s.cut ? ` (cut at ${maxHeight}px)` : ""} | ${r.bands.length ? `${r.share < 0.01 ? "<0.01" : r.share.toFixed(2)}% (${r.changed} px)` : "0"} | ${band} | ${shift} |`);
    }
    console.log("| page | changed | changed rows (after) | height |\n|---|---|---|---|\n" + rows.join("\n"));
    console.log(changedPages ? `\n${changedPages} of ${shots.length} shots changed: see *.diff.png in ${path.resolve(out)}` : `\nNo change on ${shots.length} shots.`);
    if (cut) console.log(`Warning: ${cut} shots cut at ${maxHeight}px, nothing below was compared. Re-run both with a larger --max-height.`);
    process.exitCode = changedPages ? 1 : 0;
  }
} catch (e) {
  console.error(e.message.split("\n")[0]);
  process.exitCode = 2;
} finally {
  await browser.close();
}
