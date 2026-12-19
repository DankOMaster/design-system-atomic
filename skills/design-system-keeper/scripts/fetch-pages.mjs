#!/usr/bin/env node
// Save a live site's pages and CSS for `audit.mjs --built`.
// Usage: node fetch-pages.mjs <url> [more urls] [--pages 4] [--out site] [--no-js]
//
// With Playwright installed, pages are rendered in a headless browser: what visitors see, including
// content drawn by JS (SPA, Readymag, links built by scripts). Without it, the raw HTML is saved and the
// run says so. Install: npm i -D playwright && npx playwright install chromium
// --pages : total pages to save (the given URLs, then same-site links found on the first page). Default 4.
// --out   : output folder (pages/ and css/ inside). Default: the first URL's host name.
// --no-js : raw HTML even if Playwright is there.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const args = { urls: [], pages: 4, out: null, js: true };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--pages") args.pages = Math.max(1, +argv[++i] || 4);
  else if (a === "--out") args.out = argv[++i];
  else if (a === "--no-js") args.js = false;
  else if (/^https?:\/\//.test(a)) { const u = new URL(a); u.hash = ""; args.urls.push(u.href); }
  else { console.error(`Unknown argument: ${a}`); process.exit(2); }
}
if (!args.urls.length) { console.error("Usage: node fetch-pages.mjs <url> [more urls] [--pages 4] [--out site] [--no-js]"); process.exit(2); }
let origin = new URL(args.urls[0]).origin; // the final origin after redirects, once the first page is loaded
const out = args.out || new URL(args.urls[0]).hostname.replace(/^www\./, "");
// Never mix two runs: older pages would be audited too.
for (const d of ["pages", "css"]) if (fs.existsSync(path.join(out, d)) && fs.readdirSync(path.join(out, d)).length) { console.error(`${path.join(out, d)} is not empty: pick another --out, or empty it first.`); process.exit(2); }
fs.mkdirSync(path.join(out, "pages"), { recursive: true });
fs.mkdirSync(path.join(out, "css"), { recursive: true });

// Playwright from the project, then from the global npm folder.
function loadPlaywright() {
  const roots = [path.join(process.cwd(), "noop.js")];
  try { roots.push(path.join(execSync("npm root -g", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(), "noop.js")); } catch {}
  for (const r of roots) { try { return createRequire(r)("playwright"); } catch {} }
  return null;
}

// Same-site page links (no files, no anchors, no duplicates).
const pageLinks = (hrefs, base) => [...new Set(hrefs.map((h) => { try { const u = new URL(h, base); u.hash = ""; return u; } catch { return null; } })
  .filter((u) => u && u.origin === origin && !/\.(pdf|jpe?g|png|gif|webp|svg|zip|mp4|xml|json|txt|ico|css|js)$/i.test(u.pathname)).map((u) => u.href))];

const cssSaved = new Map(); // url -> file
async function saveCss(href, get) {
  const key = href.split("#")[0];
  if (cssSaved.has(key)) return;
  const name = path.basename(new URL(key).pathname).replace(/[^\w.-]/g, "_").replace(/\.css$/i, "") || "style";
  const file = path.join(out, "css", `${String(cssSaved.size).padStart(2, "0")}-${name}.css`);
  cssSaved.set(key, file);
  try { const t = await get(key); if (t) fs.writeFileSync(file, `/* ${key} */\n${t}`); else cssSaved.delete(key); } catch { cssSaved.delete(key); }
}
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const getText = async (u) => { const r = await fetch(u, { headers: { "user-agent": UA } }); return r.ok ? r.text() : null; };

async function rendered(pw) {
  let browser = null;
  for (const opts of [{}, { channel: "chrome" }, { channel: "msedge" }]) { try { browser = await pw.chromium.launch(opts); break; } catch {} }
  if (!browser) return "nobrowser";
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, userAgent: UA });
  const queue = [...args.urls]; const done = []; let saved = 0;
  while (queue.length && saved < args.pages) {
    const url = queue.shift(); if (done.includes(url)) continue;
    const page = await ctx.newPage();
    let res = null, failed = false;
    try { res = await page.goto(url, { waitUntil: "networkidle", timeout: 45000 }); }
    catch (e) { if (/Timeout/i.test(e.message)) res = "timeout"; else { console.error(`  ${url}: ${e.message.split("\n")[0]}`); failed = true; } } // networkidle never reached: keep what loaded
    if (failed || (res && res !== "timeout" && !res.ok())) { if (res && res !== "timeout") console.error(`  ${url}: HTTP ${res.status()}`); await page.close(); done.push(url); continue; }
    if (!saved) origin = new URL(page.url()).origin;
    // Scroll once so lazy content is drawn, then let animations settle.
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 800) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); }).catch(() => {});
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => {
      // Rules added by script (insertRule) live only in the CSSOM: write them back into their <style> tag,
      // so each rule is in the saved page once. Sheets with no tag (adoptedStyleSheets) get a new <style>.
      for (const s of document.querySelectorAll("style")) {
        // Rewrite only a tag missing rules (the browser drops comments such as /*! tailwindcss */, which the audit reads).
        try {
          const n = s.sheet.cssRules.length; if (!n) continue;
          const fromText = new CSSStyleSheet(); fromText.replaceSync(s.textContent);
          if (fromText.cssRules.length < n) s.textContent = (s.textContent.match(/^\s*(\/\*[\s\S]*?\*\/\s*)+/) || [""])[0] + [...s.sheet.cssRules].map((r) => r.cssText).join("\n");
        } catch {}
      }
      for (const sh of document.adoptedStyleSheets || []) { try { const t = document.createElement("style"); t.textContent = [...sh.cssRules].map((r) => r.cssText).join("\n"); document.head.append(t); } catch {} }
      const css = [...document.querySelectorAll('link[rel~="stylesheet"][href]')].map((l) => l.href);
      const links = [...document.querySelectorAll("a[href]")].map((a) => a.href);
      return { html: "<!doctype html>\n" + document.documentElement.outerHTML, css, links };
    }).catch(() => null);
    if (info) {
      const file = path.join(out, "pages", `p${saved}.html`);
      fs.writeFileSync(file, info.html.replace(/<head([^>]*)>/i, '<head$1><meta name="ds-fetch" content="rendered">'));
      for (const h of info.css) await saveCss(h, async (u) => { const r = await ctx.request.get(u); return r.ok() ? r.text() : null; });
      if (!saved) queue.push(...pageLinks(info.links, page.url()).filter((u) => !args.urls.includes(u)));
      done.push(url); saved++; console.log(`  ${file}  ${url}`);
    }
    await page.close();
  }
  await browser.close();
  return saved > 0 ? "ok" : "nopage";
}

async function raw() {
  const queue = [...args.urls]; const done = []; let saved = 0;
  while (queue.length && saved < args.pages) {
    const url = queue.shift(); if (done.includes(url)) continue;
    const r = await fetch(url, { headers: { "user-agent": UA } }).catch(() => null);
    const html = r && r.ok ? await r.text() : null;
    if (!html) { console.error(`  ${url}: not fetched${r ? ` (HTTP ${r.status})` : ""}`); done.push(url); continue; }
    const base = r.url || url;
    if (!saved) origin = new URL(base).origin;
    const file = path.join(out, "pages", `p${saved}.html`);
    fs.writeFileSync(file, html.replace(/<head([^>]*)>/i, '<head$1><meta name="ds-fetch" content="raw">'));
    const tags = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).filter((t) => /rel=["']?[^"'>]*stylesheet/i.test(t));
    for (const t of tags) { const h = (t.match(/href=["']?([^"'\s>]+)/i) || [])[1]; if (h) await saveCss(new URL(h.replace(/&amp;/g, "&"), base).href, getText); }
    if (!saved) queue.push(...pageLinks([...html.matchAll(/<a\b[^>]*href=["']?([^"'\s>]+)/gi)].map((m) => m[1].replace(/&amp;/g, "&")), base).filter((u) => !args.urls.includes(u)));
    done.push(url); saved++; console.log(`  ${file}  ${url}`);
  }
  return saved > 0;
}

let mode = "raw";
if (args.js) {
  const pw = loadPlaywright();
  if (!pw) console.log("Playwright not found: saving raw HTML. Content drawn by JS (SPA, page builders, links made by scripts) will be missing.\nTo see pages as visitors do: npm i -D playwright && npx playwright install chromium");
  else { const r = await rendered(pw);
    if (r === "ok") mode = "rendered";
    else if (r === "nopage") { console.error("No page saved."); process.exit(1); }
    else console.log("Playwright found but no browser could start: saving raw HTML. Fix: npx playwright install chromium"); }
}
if (mode === "raw" && !(await raw())) { console.error("No page saved."); process.exit(1); }
console.log(`\nSaved ${fs.readdirSync(path.join(out, "pages")).length} page(s), ${cssSaved.size} CSS file(s) in ${out}/ (${mode === "rendered" ? "rendered with JS" : "raw HTML, no JS"}).\nNext: node audit.mjs --built --app ${out}/pages ${out}/css`);
