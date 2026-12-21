// Optional local browser check (not run in CI): drives headless Chrome over the DevTools protocol.
// Usage: node --experimental-websocket scripts/browser-check.mjs [outDir]
// Checks layout at 320/375/414/768, footer/badge/hub link, the three styles, A4 and Letter, persistence,
// clear, long names, XSS text, and prints real PDFs (Page.printToPDF with the page's own @page size) into outDir;
// then reads them back with pdfinfo / pdftotext when poppler is installed.
import http from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { spawn, spawnSync } from "node:child_process";

const CONFIG = JSON.parse(readFileSync("series-config.json", "utf8"));
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const out = process.argv[2] || join(process.env.TMPDIR || "/tmp", "tagit-out");
mkdirSync(out, { recursive: true });
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
const root = process.cwd();
const requests = [];
const server = http.createServer((req, res) => {
  requests.push(req.url);
  const p = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  const file = join(root, p === "/" ? "index.html" : p);
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" }); res.end(readFileSync(file));
}).listen(0);
const BASE = `http://localhost:${server.address().port}/`;
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9335", "--no-first-run", "--user-data-dir=" + join(process.env.TMPDIR || "/tmp", "ti-chrome-" + Date.now()), "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tab;
for (let i = 0; i < 50 && !tab; i++) { try { tab = (await (await fetch("http://localhost:9335/json")).json()).find((t) => t.type === "page"); } catch { await sleep(200); } }
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails)); return r.result.result.value; };
const open = async (url) => { await send("Page.navigate", { url: "about:blank" }); await sleep(100); await send("Page.navigate", { url }); await sleep(700); };
const size = (w, h = 800, mobile = w < 600) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile });
const shot = async (name, full = false) => { await ev("window.scrollTo(0,0)"); await sleep(150); const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full }); writeFileSync(join(out, name + ".png"), Buffer.from(r.result.data, "base64")); };
await send("Page.enable"); await send("Runtime.enable");
let fails = 0;
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails++; };
const set = (names, from, note, style, paper) => ev(`(() => { const s = (id, v) => { const e = document.getElementById(id); e.value = v; }; s("names", ${JSON.stringify(names)}); s("from", ${JSON.stringify(from)}); s("note", ${JSON.stringify(note)}); document.querySelector('input[name=style][value=${style}]').checked = true; document.querySelector('input[name=paper][value=${paper}]').checked = true; document.getElementById("controls").dispatchEvent(new Event("input", { bubbles: true })); })()`);
const NOHSCROLL = `document.documentElement.scrollWidth <= window.innerWidth`;
const SMALLTAPS = `[...document.querySelectorAll("button:not([hidden]), summary, input:not([type=radio]):not([hidden]), textarea, .tap-row")].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5 && e.getBoundingClientRect().height > 0).map(e => e.id || e.className || e.tagName)`;
// every tag text box stays inside its tag
const OVERFLOW = `[...document.querySelectorAll(".tag")].filter(t => { const r = t.getBoundingClientRect(); return [...t.querySelectorAll("p")].some(p => { const q = p.getBoundingClientRect(); return q.right > r.right + 1 || q.bottom > r.bottom + 1 || p.scrollWidth > p.clientWidth + 1; }); }).length`;
const pdf = async (name) => { const r = await send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true }); const f = join(out, name + ".pdf"); writeFileSync(f, Buffer.from(r.result.data, "base64")); return f; };
const info = (f) => { const r = spawnSync("pdfinfo", [f], { encoding: "utf8" }); if (r.error) return null; return { pages: +/Pages:\s+(\d+)/.exec(r.stdout)[1], size: /Page size:\s+([\d.]+) x ([\d.]+) pts/.exec(r.stdout).slice(1).map(Number) }; };
const text = (f) => spawnSync("pdftotext", ["-layout", f, "-"], { encoding: "utf8" }).stdout || "";

// ---- layout at four widths
for (const w of [320, 375, 414, 768]) {
  await size(w); await open(BASE);
  await ev(`localStorage.clear()`); await open(BASE);
  check(await ev(NOHSCROLL), `${w}px: no horizontal scroll`);
  const small = await ev(SMALLTAPS); check(small.length === 0, `${w}px: tap targets >= 44px ${JSON.stringify(small)}`);
  const d = await ev(`(() => { const w = document.querySelector(".sheet-wrap").getBoundingClientRect(); return [w.width, innerWidth]; })()`);
  check(d[0] <= d[1] && d[0] > d[1] * 0.7, `${w}px: sheet preview fits (${Math.round(d[0])} of ${d[1]})`);
  await sleep(900); await shot(`page-${w}`, true);
}

// ---- shell
await size(375); await open(BASE);
check(await ev(`document.querySelector(".site-footer").textContent.includes(${JSON.stringify(CONFIG.disclaimer)})`), "footer shows the disclaimer constant");
check(await ev(`!!document.querySelector(".site-footer a[href*='opensource.org']") && document.querySelector(".badge").textContent === "Gift 5" && [...document.querySelectorAll(".site-footer a")].some(a => a.textContent === "All the gifts")`), "footer: MIT link, 'Gift 5' badge, hub link");
check(await ev(`document.documentElement.dataset.skin === "utility" && getComputedStyle(document.documentElement).getPropertyValue("--accent").trim().toLowerCase() === "#1f5f8b"`), "utility skin, accent #1F5F8B");

// ---- both papers, three styles, real PDFs
const ten = Array.from({ length: 23 }, (_, i) => `Guest ${i + 1}`).join("\n");
await size(1000, 900);
for (const paper of ["A4", "Letter"]) {
  for (const style of ["classic", "ribbon", "plain"]) {
    await set(ten, "Sam", "Open me last", style, paper); await sleep(200);
    check((await ev(`document.querySelectorAll(".sheet").length`)) === 3 && (await ev(`document.querySelectorAll(".tag").length`)) === 23, `${paper}/${style}: 23 tags on 3 sheets`);
    check((await ev(OVERFLOW)) === 0, `${paper}/${style}: no text leaves its tag`);
    const f = await pdf(`${paper}-${style}`); const i = info(f);
    if (i) {
      const want = paper === "A4" ? [595, 842] : [612, 792];
      check(i.pages === 3 && Math.abs(i.size[0] - want[0]) <= 2 && Math.abs(i.size[1] - want[1]) <= 2, `${paper}/${style}: PDF has ${i.pages} pages of ${i.size.join(" x ")} pt`);
      const t = text(f);
      check(t.includes("Guest 23") && t.includes("Open me last") && t.includes("From Sam") && !/Names, one per line|Print or save|Disclaimer/.test(t), `${paper}/${style}: PDF holds only the tags`);
    } else console.log("skip pdfinfo not installed");
  }
}
await set("Ana\nBen\nCarmen\nDev", "Sam", "Happy holidays", "ribbon", "A4"); await sleep(200); await shot("sheet-ribbon-a4", true);
await set("Ana\nBen\nCarmen\nDev", "Sam", "Happy holidays", "classic", "Letter"); await sleep(200); await shot("sheet-classic-letter", true);
await set("Ana\nBen\nCarmen\nDev", "Sam", "Happy holidays", "plain", "A4"); await sleep(200); await shot("sheet-plain-a4", true);

// ---- long names, odd input, XSS
await set(["A".repeat(60), "Wolfeschlegelsteinhausenbergerdorff Jr.", "Ana Maria de los Angeles Fernandez", "<img src=x onerror=window.__x=1> & \"quotes\""].join("\n"), "Someone with a rather long name indeed", "N".repeat(120), "ribbon", "A4"); await sleep(200);
check((await ev(OVERFLOW)) === 0, "long names, long From, long note stay inside the tag (ribbon)");
await ev(`document.querySelector('input[name=style][value=classic]').click()`); await sleep(200);
check((await ev(OVERFLOW)) === 0, "long names stay inside the tag (classic)");
await ev(`document.querySelector('input[name=style][value=plain]').click()`); await sleep(200);
check((await ev(OVERFLOW)) === 0, "long names stay inside the tag (plain)");
check(await ev(`!window.__x && !document.querySelector(".sheet img")`), "markup in a name is shown as text, not run");
check(await ev(`document.getElementById("names-status").textContent.includes("shortened")`), "over-long name is reported");
await shot("long-names", true);
await set(Array.from({ length: 130 }, (_, i) => `N${i}`).join("\n"), "", "", "plain", "A4"); await sleep(200);
check((await ev(`document.querySelectorAll(".tag").length`)) === 100, "130 names are capped at 100 tags");

// ---- empty, persistence, clear
await set("", "", "", "classic", "A4"); await sleep(200);
check(await ev(`document.getElementById("print-btn").disabled && document.getElementById("sheet-status").textContent.includes("Add at least one")`), "empty list disables print and says why");
await set("Persist Me", "Pat", "Kept", "ribbon", "Letter"); await sleep(200);
await open(BASE);
check(await ev(`document.getElementById("names").value === "Persist Me" && document.querySelector("input[name=style]:checked").value === "ribbon" && document.querySelector("input[name=paper]:checked").value === "Letter"`), "settings come back after a reload");
await ev(`document.getElementById("clear-btn").click()`); await sleep(200);
check(await ev(`document.getElementById("names").value === "" && !localStorage.getItem("tagit.v1") || JSON.parse(localStorage.getItem("tagit.v1")).names === ""`), "clear empties the list");
await ev(`localStorage.setItem("tagit.v1", "{bad json")`); await open(BASE);
check(await ev(`document.querySelectorAll(".tag").length === 4`), "damaged saved data falls back to the defaults");

// ---- print button calls window.print
await ev(`window.__printed = 0; window.print = () => { window.__printed++; }`);
await ev(`document.getElementById("print-btn").click()`);
check((await ev(`window.__printed`)) === 1, "print button calls window.print");

// ---- keyboard: focus ring is visible on controls
await size(375); await open(BASE);
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
check(await ev(`document.activeElement && document.activeElement.className.includes("skip-link")`), "first Tab stops on the skip link");

// ---- reduced motion
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await open(BASE);
check(await ev(`getComputedStyle(document.querySelector(".hero-swing")).animationName === "none"`), "reduced motion: hero tag does not swing");
await send("Emulation.setEmulatedMedia", { features: [] });

// ---- no third-party requests
check(requests.every((u) => !/^https?:/.test(u)), "every request is same-origin");

console.log(fails ? `\n${fails} check(s) failed` : "\nAll browser checks passed");
console.log("Output:", out);
chrome.kill(); server.close(); process.exit(fails ? 1 : 0);
