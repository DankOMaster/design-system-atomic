#!/usr/bin/env node
// Audit d'un design system : tout ce qui sort des tokens et des composants du DS.
// Usage : node audit.mjs --tokens a.css [b.css] --ds ui.css [...] --app src/pages [src/app] [--icons 16,20] [--md] [--max 15]
// --tokens : fichiers où les valeurs brutes sont permises (définition des tokens).
// --ds     : CSS des composants du DS (doivent n'utiliser que des tokens).
// --app    : dossiers des écrans (CSS maison, classes, style=, valeurs Tailwind arbitraires).
// --icons  : tailles d'icônes permises en px (défaut 16,20) ; les autres sont signalées.
// Exemples de code dans la doc (<Code>{`…`}, <pre>, code={`…`} sur plusieurs lignes) : ignorés.
// Sans dépendance. Lecture seule.
import fs from "node:fs";
import path from "node:path";

const args = { tokens: [], ds: [], app: [], md: false, max: 15, icons: [16, 20] };
{
  let k = null;
  for (const a of process.argv.slice(2)) {
    if (a === "--md") { args.md = true; k = null; }
    else if (a === "--max") k = "max";
    else if (a === "--icons") k = "icons";
    else if (a.startsWith("--")) k = a.slice(2);
    else if (k === "max") { args.max = +a; k = null; }
    else if (k === "icons") { args.icons = a.split(",").map(Number); k = null; }
    else if (k && Array.isArray(args[k])) args[k].push(path.resolve(a));
  }
}
if (!args.ds.length && !args.app.length) {
  console.error("Usage : node audit.mjs --tokens <css...> --ds <css...> --app <dossiers...> [--md] [--max N]");
  process.exit(2);
}

const SKIP = /(^|\/)(node_modules|dist|build|\.git|_archive|\.wrangler)(\/|$)/;
function walk(p, out = []) {
  if (SKIP.test(p) || !fs.existsSync(p)) return out;
  const st = fs.statSync(p);
  if (st.isFile()) out.push(p);
  else for (const f of fs.readdirSync(p)) walk(path.join(p, f), out);
  return out;
}
const appFiles = [...new Set(args.app.flatMap((d) => walk(d)))];
const tokenSet = new Set(args.tokens);
const dsSet = new Set(args.ds);
const appCss = appFiles.filter((f) => f.endsWith(".css") && !tokenSet.has(f) && !dsSet.has(f));
const appCode = appFiles.filter((f) => /\.(tsx|jsx|ts|js|vue|svelte|html)$/.test(f));
const rel = (f) => path.relative(process.cwd(), f);

// --- Lecture CSS : sélecteurs, déclarations, @media, avec numéro de ligne.
function parseCss(file) {
  const src = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const decls = [], medias = [], selectors = [];
  const stack = [];
  let buf = "", line = 1, bufLine = 1;
  for (const ch of src) {
    if (ch === "{") {
      const sel = buf.trim();
      stack.push(sel);
      if (sel.startsWith("@media")) medias.push({ q: sel.replace(/\s+/g, " "), line: bufLine });
      else if (!sel.startsWith("@")) selectors.push({ sel, line: bufLine });
      buf = ""; bufLine = line;
    } else if (ch === "}" || ch === ";") {
      const d = buf.trim();
      const m = d.match(/^([\w-]+)\s*:\s*([\s\S]+)$/);
      if (m && stack.length) decls.push({ prop: m[1], value: m[2].trim(), sel: stack.filter((s) => !s.startsWith("@")).at(-1) || "", line: bufLine });
      if (ch === "}") stack.pop();
      buf = ""; bufLine = line;
    } else {
      if (!buf.trim() && ch.trim()) bufLine = line;
      buf += ch;
    }
    if (ch === "\n") line++;
  }
  return { decls, medias, selectors };
}

const cssFiles = [...args.tokens, ...args.ds, ...appCss];
const parsed = Object.fromEntries(cssFiles.filter((f) => fs.existsSync(f)).map((f) => [f, parseCss(f)]));

// --- Valeurs brutes (hors fichiers de tokens, hors définition de token).
const stripVars = (v) => { let s = v, p; do { p = s; s = s.replace(/var\(--[\w-]+(,[^()]*)?\)/g, "T"); } while (s !== p); return s; };
function rawKinds(prop, value) {
  const v = stripVars(value), out = [];
  for (const m of v.matchAll(/(?<![\w.-])(\d*\.?\d+)px\b/g)) if (+m[1] !== 0) out.push(m[0]);
  for (const m of v.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) out.push(m[0]);
  for (const m of v.matchAll(/\b(oklch|rgba?|hsla?|lab|lch)\(\s*(?!from)[\d.]/g)) out.push(m[1] + "()");
  if (/^font-weight$/.test(prop) && /^\d+$/.test(v)) out.push("graisse " + v);
  if (/^(line-height)$/.test(prop) && /^\d*\.?\d+$/.test(v)) out.push("interligne " + v);
  if (/^(letter-spacing)$/.test(prop) && /em\b/.test(v)) out.push("espacement " + v);
  if (/^z-index$/.test(prop) && /^\d+$/.test(v)) out.push("z-index " + v);
  for (const m of v.matchAll(/(?<![\w.-])\d+ms\b/g)) out.push(m[0]);
  return out;
}
const raw = []; // {file,line,prop,kind}
const tokenDefs = new Map(); // name -> [{file,sel,value,line}]
const breakpoints = new Map(); // valeur -> count
let important = [];
for (const [file, p] of Object.entries(parsed)) {
  for (const d of p.decls) {
    if (d.prop.startsWith("--")) {
      if (!tokenDefs.has(d.prop)) tokenDefs.set(d.prop, []);
      tokenDefs.get(d.prop).push({ file, sel: d.sel, value: d.value, line: d.line });
      continue;
    }
    if (/!important/.test(d.value)) important.push({ file, line: d.line });
    if (tokenSet.has(file)) continue;
    for (const k of rawKinds(d.prop, d.value)) raw.push({ file, line: d.line, prop: d.prop, kind: k });
  }
  for (const m of p.medias) for (const b of m.q.matchAll(/(min|max)-width:\s*([\d.]+(px|rem|em))/g)) {
    // min-width 861px et max-width 860px = un seul seuil (860).
    const px = parseFloat(b[2]) * (/px/.test(b[3]) ? 1 : 16), key = String(b[1] === "min" && px % 10 === 1 ? px - 1 : px);
    breakpoints.set(key, (breakpoints.get(key) || 0) + 1);
  }
}
const hairline = raw.filter((r) => r.kind === "1px" && /border|outline|inset|shadow/.test(r.prop));
const rawReal = raw.filter((r) => !hairline.includes(r));

// --- Tokens définis à plusieurs endroits ou hors fichiers de tokens.
const modeKey = (sel) => (/dark/.test(sel) ? "sombre" : "clair/base");
const dupTokens = [], outsideTokens = [];
for (const [name, defs] of tokenDefs) {
  const files = [...new Set(defs.map((d) => d.file))];
  const rootDefs = defs.filter((d) => /:root|^html|^body|\[data-/.test(d.sel));
  const byMode = {};
  for (const d of rootDefs) (byMode[modeKey(d.sel)] ||= []).push(d);
  for (const [mode, ds] of Object.entries(byMode)) {
    const f = [...new Set(ds.map((d) => d.file))];
    const vals = [...new Set(ds.map((d) => d.value.replace(/\s+/g, " ")))];
    if (f.length > 1 && vals.length > 1) dupTokens.push({ name, mode, defs: ds });
  }
  if (args.tokens.length && rootDefs.some((d) => !tokenSet.has(d.file))) outsideTokens.push({ name, files: files.filter((f) => !tokenSet.has(f)) });
}

// --- Classes : définies par le DS, définies par l'app, utilisées dans le code.
const classesIn = (files) => new Set(files.flatMap((f) => (parsed[f]?.selectors || []).flatMap((s) => [...s.sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]))));
const dsClasses = classesIn([...args.tokens, ...args.ds].filter((f) => parsed[f]));
const appClasses = classesIn(appCss);
// Chaînes de classes d'une ligne : class="…" ou className={…} (accolades équilibrées, seulement les littéraux, ${…} retirés).
function classStrings(l) {
  const out = [];
  for (const m of l.matchAll(/class(?:Name)?=/g)) {
    let i = m.index + m[0].length;
    if (l[i] === '"' || l[i] === "'") { const q = l[i], j = l.indexOf(q, i + 1); if (j > 0) out.push([l.slice(i + 1, j)]); continue; }
    if (l[i] !== "{") continue;
    let depth = 0, j = i;
    for (; j < l.length; j++) { if (l[j] === "{") depth++; else if (l[j] === "}" && --depth === 0) break; }
    // Littéraux comparés (p.load === "busy") : des valeurs, pas des classes.
    const expr = l.slice(i + 1, j).replace(/(===|!==|==|!=)\s*(["'])[^"']*\2/g, "$1 X").replace(/(["'])[^"']*\1\s*(===|!==|==|!=)/g, "X $2");
    const lits = [...expr.matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)].map((x) => (x[1] ?? x[2] ?? x[3]).replace(/([\w-]*)\$\{([^}]*)\}/g, (_, pre, e) => " " + [...e.matchAll(/"([^"]*)"|'([^']*)'/g)].map((y) => y[1] ?? y[2]).filter(Boolean).map((v) => pre + v).join(" ") + " "));
    out.push(lits);
  }
  return out;
}
const used = new Map(); // classe -> [file:line]
const inlineStyles = [], arbitrary = [], codeColors = [], icons = new Map(); // icons : taille -> [file:line]
for (const file of appCode) {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  let sample = false; // dans un exemple de code de la doc (<Code>{`…`})
  lines.forEach((l, i) => {
    const at = `${rel(file)}:${i + 1}`;
    const ticks = (l.replace(/\\`/g, "").match(/`/g) || []).length;
    if (sample) { if (ticks % 2) sample = false; return; }
    // exemple : <Code>{`, code={`, ou chaîne de plusieurs lignes qui commence comme du code (// , /*, <balise, import)
    if (ticks % 2 && /<(Code|pre|code)\b[^>]*>\s*\{?\s*`|\bcode\s*[=:]\s*\{?\s*`|[=:(,]\s*`\s*(\/\/|\/\*|<[A-Za-z]|import\b)/.test(l)) { sample = true; return; }
    for (const m of l.matchAll(/\bsize=\{?["']?(\d+(?:\.\d+)?)["']?\}?/g)) { const n = +m[1]; if (!icons.has(n)) icons.set(n, []); icons.get(n).push(at); }
    for (const strs of classStrings(l)) for (const s of strs) for (const c of s.split(/\s+/)) {
      if (!c || c.includes("$") || c.endsWith("-") || /^[a-z_]\w*\.[a-z_]/i.test(c) || !/^-?[_a-zA-Z][\w:/.[\]#%-]*$/.test(c)) continue;
      if (/\[[^\]]+\]/.test(c)) arbitrary.push({ c, at });
      if (!used.has(c)) used.set(c, []);
      used.get(c).push(at);
    }
    if (/\bstyle=\{\{|\bstyle="/.test(l.replace(/"(?:[^"\\]|\\.)*"/g, '""'))) { // style= cité dans un texte de doc : ignoré
      const body = (l.match(/style=\{\{(.*?)\}\}/) || l.match(/style="([^"]*)"/) || [, l])[1];
      const bad = /(font|color|background|margin|padding|gap|border|radius|shadow)/i.test(body.replace(/"--[\w-]+"\s*:/g, ""));
      inlineStyles.push({ at, bad, body: body.trim().slice(0, 90) });
    }
    if (/\.(tsx|jsx|vue|svelte)$/.test(file)) for (const m of l.matchAll(/["'`](#[0-9a-fA-F]{3,8}|(?:oklch|rgba?|hsla?)\([^)]*\))["'`]/g)) codeColors.push({ at, v: m[1] });
  });
}
const notDs = [...used.entries()].filter(([c]) => !dsClasses.has(c));
const maison = notDs.filter(([c]) => appClasses.has(c));
const inconnues = notDs.filter(([c]) => !appClasses.has(c));

// --- Échelles : valeurs distinctes par propriété (DS + app, hors tokens).
const scale = (re) => { const m = new Map(); for (const r of rawReal) if (re.test(r.prop)) m.set(r.kind, (m.get(r.kind) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]); };

// --- Sortie.
const top = (arr, n = args.max) => arr.slice(0, n);
const byFile = (arr) => { const m = new Map(); for (const r of arr) m.set(rel(r.file), (m.get(rel(r.file)) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
const rows = [
  ["Valeurs brutes hors tokens (DS + app)", rawReal.length, rawReal.length ? "dette" : "ok"],
  ["  dont couleurs", rawReal.filter((r) => /#|\(\)/.test(r.kind)).length, ""],
  ["Bordures 1px (tolérées, à passer en token)", hairline.length, "détail"],
  ["Tokens redéfinis dans 2 fichiers, valeurs différentes", dupTokens.length, dupTokens.length ? "bloquant" : "ok"],
  ["Tokens définis hors fichiers de tokens", args.tokens.length ? outsideTokens.length : "n/a", outsideTokens.length ? "dette" : "ok"],
  ["Seuils d'écran distincts (viser ≤ 3)", breakpoints.size, breakpoints.size > 4 ? "dette" : "ok"],
  ["Classes maison utilisées (CSS de l'app)", maison.length, maison.length ? "dette" : "ok"],
  ["Classes utilisées introuvables dans le DS ni l'app", inconnues.length, inconnues.length ? "à voir" : "ok"],
  ["style= dans le code", inlineStyles.length, ""],
  ["  dont style visuel (police, couleur, marge…)", inlineStyles.filter((s) => s.bad).length, inlineStyles.some((s) => s.bad) ? "dette" : "ok"],
  ["Valeurs arbitraires Tailwind", arbitrary.length, arbitrary.length ? "dette" : "ok"],
  ["Couleurs écrites dans le code (tsx/jsx)", codeColors.length, codeColors.length ? "dette" : "ok"],
  ["Tailles d'icônes hors échelle (" + args.icons.join(", ") + " px)", [...icons.keys()].filter((n) => !args.icons.includes(n)).length, [...icons.keys()].some((n) => !args.icons.includes(n)) ? "dette" : "ok"],
  ["!important", important.length, important.length ? "détail" : "ok"],
];

const out = [];
const h = (t) => out.push(args.md ? `\n## ${t}` : `\n== ${t}`);
const li = (t) => out.push(args.md ? `- ${t}` : `  ${t}`);
out.push(args.md ? "# Audit design system" : "AUDIT DESIGN SYSTEM");
out.push(`Fichiers : ${args.tokens.length} tokens, ${args.ds.length} DS, ${appCss.length} CSS app, ${appCode.length} code`);
h("Résumé");
if (args.md) { out.push("| Contrôle | Nombre | Gravité |", "|---|---|---|"); for (const r of rows) out.push(`| ${r[0].trim()} | ${r[1]} | ${r[2]} |`); }
else for (const r of rows) out.push(`  ${String(r[1]).padStart(5)}  ${r[0]}${r[2] ? "  [" + r[2] + "]" : ""}`);

if (dupTokens.length) { h("Tokens redéfinis (une seule source attendue)"); for (const t of top(dupTokens)) li(`${t.name} (${t.mode}) : ` + t.defs.map((d) => `${rel(d.file)}:${d.line} = ${d.value}`).join(" | ")); }
if (rawReal.length) {
  h("Valeurs brutes par fichier"); for (const [f, n] of byFile(rawReal)) li(`${f} : ${n}`);
  h("Échelles réelles (valeur : nombre)");
  li("tailles px (font-size) : " + scale(/^font-size$|^font$/).map(([k, n]) => `${k}:${n}`).join(" ") || "-");
  li("rayons : " + scale(/radius/).map(([k, n]) => `${k}:${n}`).join(" "));
  li("dimensions (width/height/max/min) : " + top(scale(/width|height/), 20).map(([k, n]) => `${k}:${n}`).join(" "));
  li("couleurs : " + scale(/color|background|fill|stroke|shadow|border|outline/).filter(([k]) => /#|\(\)/.test(k)).map(([k, n]) => `${k}:${n}`).join(" "));
  li("autres : " + scale(/weight|line-height|letter|z-index|transition|animation/).map(([k, n]) => `${k}:${n}`).join(" "));
  h(`Exemples (${Math.min(args.max, rawReal.length)} premiers)`); for (const r of top(rawReal)) li(`${rel(r.file)}:${r.line}  ${r.prop}  ${r.kind}`);
}
if (breakpoints.size) { h("Seuils d'écran (px, min N+1 compté avec N)"); li([...breakpoints.entries()].sort((a, b) => a[0] - b[0]).map(([k, n]) => `${k} ×${n}`).join(" · ")); }
if (args.tokens.length && outsideTokens.length) { h("Tokens définis hors fichiers de tokens"); for (const t of top(outsideTokens, 40)) li(`${t.name} : ${t.files.map(rel).join(", ")}`); }
if (maison.length) { h("Classes maison"); for (const [c, at] of top(maison, 40)) li(`.${c} ×${at.length} (${at[0]})`); }
if (inconnues.length) { h("Classes introuvables (Tailwind, faute de frappe, ou CSS non fourni)"); for (const [c, at] of top(inconnues, 40)) li(`${c} ×${at.length} (${at[0]})`); }
if (inlineStyles.length) { h("style= dans le code"); for (const s of top(inlineStyles, 30)) li(`${s.bad ? "DÉFAUT " : ""}${s.at}  ${s.body}`); }
if (icons.size) { h("Tailles d'icônes (size=)"); for (const [n, at] of [...icons.entries()].sort((a, b) => b[1].length - a[1].length)) li(`${args.icons.includes(n) ? "" : "HORS ÉCHELLE "}${n} px ×${at.length} (${at[0]})`); }
if (arbitrary.length) { h("Valeurs arbitraires Tailwind"); for (const a of top(arbitrary)) li(`${a.c}  ${a.at}`); }
if (codeColors.length) { h("Couleurs dans le code"); for (const c of top(codeColors)) li(`${c.at}  ${c.v}`); }
console.log(out.join("\n"));
