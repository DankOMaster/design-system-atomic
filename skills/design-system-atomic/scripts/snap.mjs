#!/usr/bin/env node
// Full-page screenshots of a site's pages, and how many pixels changed since an earlier run.
// Usage: node snap.mjs <url...> --out <folder> [--against <folder>] [--hide "<css selector>"] [--widths 1440,390] [--max-height 12000]
//
// Takes each page at desktop (1440) and phone (390) widths, animations off, lazy images loaded.
// Files are named from the URL path (/blog/post -> blog-post-1440.png), so "before" can be the live site
// and "after" a local server: the same path is compared.
// --against <folder>: compares with the screenshots there; writes <name>.diff.png (changed pixels in red
//   over a faded page) and a table: changed share, first changed row, height before -> after.
//   Exit 1 if any page changed (expected only where the approved changes list says so), 0 if none.
// --hide: elements that move on their own (carousel, date, ad, random order), hidden before the shot.
// Needs Playwright: npm i -D playwright && npx playwright install chromium
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const argv = process.argv.slice(2);
const urls = [];
let out = null, against = null, hide = [], widths = [1440, 390], maxHeight = 12000;
const usage = () => fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1).join("\n").split(/\n(?!\/\/)/)[0].split("\n").map((l) => l.replace(/^\/\/ ?/, "")).join("\n");
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--out") out = argv[++i];
  else if (a === "--against") against = argv[++i];
  else if (a === "--hide") hide.push(argv[++i]);
  else if (a === "--widths") widths = String(argv[++i]).split(",").map(Number).filter((w) => w > 0);
  else if (a === "--max-height") maxHeight = +argv[++i] || maxHeight;
  else if (a === "--help" || a === "-h") { console.log(usage()); process.exit(0); }
  else if (/^https?:\/\//.test(a)) urls.push(a);
  else { console.error(`Unknown argument: ${a}`); process.exit(2); }
}
if (!urls.length || !out || !widths.length) { console.error("Usage: node snap.mjs <url...> --out <folder> [--against <folder>] [--hide <selector>]"); process.exit(2); }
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

const shots = [];
try {
  for (const w of widths) {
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
        const w = Math.max(A.w, B.w), h = Math.max(A.h, B.h);
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const x = c.getContext("2d"); const o = x.createImageData(w, h); const od = o.data;
        let changed = 0, firstY = -1;
        for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
          const i = (y * w + X) * 4, inA = X < A.w && y < A.h, inB = X < B.w && y < B.h;
          const ia = (y * A.w + X) * 4, ib = (y * B.w + X) * 4;
          // Tolerance: 1/255 per channel. Same browser, lossless PNG: renders repeat exactly, and #777 -> #7c7c7c must count.
          const diff = !inA || !inB || Math.abs(A.d[ia] - B.d[ib]) > 1 || Math.abs(A.d[ia + 1] - B.d[ib + 1]) > 1 || Math.abs(A.d[ia + 2] - B.d[ib + 2]) > 1;
          if (diff) { changed++; if (firstY < 0) firstY = y; od[i] = 230; od[i + 1] = 0; od[i + 2] = 0; od[i + 3] = 255; }
          else { for (let k = 0; k < 3; k++) od[i + k] = 255 - Math.round((255 - B.d[ib + k]) * 0.25); od[i + 3] = 255; }
        }
        if (changed) x.putImageData(o, 0, 0);
        return { changed, share: (100 * changed) / (w * h), firstY, hA: A.h, hB: B.h, png: changed ? c.toDataURL("image/png") : null };
      }, [b64(before), b64(s.file)]);
      if (r.changed) {
        changedPages++;
        fs.writeFileSync(path.join(out, `${s.name}.diff.png`), Buffer.from(r.png.split(",")[1], "base64"));
      }
      if (s.cut) cut++;
      rows.push(`| ${s.name}${s.cut ? ` (cut at ${maxHeight}px)` : ""} | ${r.changed ? `${r.share < 0.01 ? "<0.01" : r.share.toFixed(2)}% (${r.changed} px)` : "0"} | ${r.firstY < 0 ? "-" : r.firstY + "px"} | ${r.hA === r.hB ? r.hB : `${r.hA} -> ${r.hB}`} |`);
    }
    console.log("| page | changed | first changed row | height |\n|---|---|---|---|\n" + rows.join("\n"));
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
