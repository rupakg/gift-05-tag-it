// Entry point: shell, then the tag sheet. Layout rules live in layout.js (pure, tested).
import config from "./series-config.js";
import { getGift, renderHeader, renderFooter, applyGiftTheme } from "./shell.js";
import { initShare } from "./share.js";
import { ICONS, ICON_KEYS } from "./icons.js";
import { PAPER, TAG, MARGIN, GAP, LIMITS, STYLES, COLORS, COLOR_KEYS, grid, parseNames, clean, nameTier, paginate, guessPaper } from "./layout.js";

const gift = getGift(document.documentElement.dataset.gift);
if (!gift) throw new Error("Set <html data-gift> to a gift number from series-config.json");

applyGiftTheme(gift);
renderHeader(document.getElementById("site-header"));
renderFooter(document.getElementById("site-footer"), gift);
initShare({
  button: document.getElementById("share-btn"),
  status: document.getElementById("share-status"),
  fallbackInput: document.getElementById("share-fallback"),
  title: `${gift.name} | ${config.seriesName}`,
});

const KEY = "tagit.v1";
const $ = (id) => document.getElementById(id);
const els = { names: $("names"), from: $("from"), note: $("note"), sheets: $("sheets"), namesStatus: $("names-status"), sheetStatus: $("sheet-status") };
const DEFAULTS = () => ({ names: "Ana\nBen\nCarmen\nDev", from: "", note: "Happy holidays", style: "classic", color: "red", icon: "tree", paper: guessPaper(navigator.language || "") });

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === "object") {
      const d = DEFAULTS();
      return {
        names: typeof s.names === "string" ? s.names.slice(0, 6000) : d.names,
        from: typeof s.from === "string" ? s.from : d.from,
        note: typeof s.note === "string" ? s.note : d.note,
        style: STYLES.includes(s.style) ? s.style : d.style,
        color: COLOR_KEYS.includes(s.color) ? s.color : d.color,
        icon: ICON_KEYS.includes(s.icon) ? s.icon : d.icon,
        paper: PAPER[s.paper] ? s.paper : d.paper,
      };
    }
  } catch { /* storage blocked or bad JSON: use defaults */ }
  return DEFAULTS();
}
function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: still works, just not saved */ } }

let state = load();

function readState() {
  return {
    names: els.names.value, from: els.from.value, note: els.note.value,
    style: document.querySelector('input[name="style"]:checked')?.value || "classic",
    color: document.querySelector('input[name="color"]:checked')?.value || "red",
    icon: document.querySelector('input[name="icon"]:checked')?.value || "tree",
    paper: document.querySelector('input[name="paper"]:checked')?.value || "A4",
  };
}
function writeState(s) {
  els.names.value = s.names; els.from.value = s.from; els.note.value = s.note;
  document.querySelector(`input[name="style"][value="${s.style}"]`).checked = true;
  document.querySelector(`input[name="color"][value="${s.color}"]`).checked = true;
  document.querySelector(`input[name="icon"][value="${s.icon}"]`).checked = true;
  document.querySelector(`input[name="paper"][value="${s.paper}"]`).checked = true;
}

// Color and icon pickers are built here from COLORS and ICONS so the lists live in one place.
function chip(name, value, label, faceHtml, extraClass = "") {
  const l = document.createElement("label"); l.className = "chip";
  const i = document.createElement("input"); i.type = "radio"; i.name = name; i.value = value;
  const f = document.createElement("span"); f.className = `chip-face ${extraClass}`; f.innerHTML = faceHtml; f.title = label;
  const t = document.createElement("span"); t.className = "sr-only"; t.textContent = label;
  l.append(i, f, t); return l;
}
$("color-choices").append(...COLOR_KEYS.map((k) => { const c = chip("color", k, COLORS[k].label, "", "chip-swatch"); c.querySelector(".chip-face").style.setProperty("--c", COLORS[k].hex); return c; }));
$("icon-choices").append(...ICON_KEYS.map((k) => chip("icon", k, k === "none" ? "No icon" : ICONS[k].label, k === "none" ? '<span class="chip-none">None</span>' : ICONS[k].svg)));

function p(cls, text) { const n = document.createElement("p"); n.className = cls; n.textContent = text; return n; }

function tagEl(t, style, color, icon) {
  const a = document.createElement("article");
  a.className = `tag tag--${style} tier-${nameTier(t.to)}`;
  a.style.setProperty("--c", COLORS[color].hex);
  a.style.width = `${TAG.w}mm`; a.style.height = `${TAG.h}mm`;
  const hole = document.createElement("span"); hole.className = "tag-hole";
  const ic = document.createElement("div"); ic.className = "tag-icon"; ic.setAttribute("aria-hidden", "true");
  if (icon !== "none") ic.innerHTML = ICONS[icon].svg;
  const body = document.createElement("div"); body.className = "tag-body";
  const main = document.createElement("div"); main.className = "tag-main";
  main.append(p("tag-label", "To"), p("tag-name", t.to));
  if (t.note) main.append(p("tag-note", t.note));
  body.append(main);
  if (t.from) body.append(p("tag-from", `From ${t.from}`)); // sits at the bottom of the card
  a.append(hole, ic, body);
  return a;
}

function pageRule(paper) {
  let st = document.getElementById("page-rule");
  if (!st) { st = document.createElement("style"); st.id = "page-rule"; document.head.append(st); }
  st.textContent = `@page { size: ${PAPER[paper].label.replace("US ", "")}; margin: 0; }`;
}

function render() {
  state = readState();
  const { names, notes } = parseNames(state.names);
  const g = grid(state.paper), pp = PAPER[state.paper];
  const pages = paginate(names, state.from, state.note, state.paper);
  els.namesStatus.textContent = notes.join(" ");
  els.sheetStatus.textContent = names.length
    ? `${names.length} ${names.length === 1 ? "tag" : "tags"} on ${pages.length} ${pages.length === 1 ? "sheet" : "sheets"} of ${PAPER[state.paper].label} (${g.perSheet} per sheet).`
    : "Add at least one name to print.";
  $("print-btn").disabled = !names.length;
  pageRule(state.paper);

  const frag = document.createDocumentFragment();
  if (!pages.length) {
    const e = document.createElement("p"); e.className = "empty no-print"; e.textContent = "Your tags will appear here."; frag.append(e);
  }
  pages.forEach((tags, i) => {
    const wrap = document.createElement("div"); wrap.className = "sheet-wrap";
    const sheet = document.createElement("section"); sheet.className = "sheet";
    sheet.setAttribute("aria-label", `Sheet ${i + 1} of ${pages.length}`);
    sheet.style.width = `${pp.w}mm`; sheet.style.height = `${pp.h}mm`;
    sheet.style.paddingLeft = `${g.left}mm`; sheet.style.paddingTop = `${g.top}mm`;
    const grd = document.createElement("div"); grd.className = "sheet-grid";
    grd.style.gridTemplateColumns = `repeat(${g.cols}, ${TAG.w}mm)`; grd.style.gap = `${GAP}mm`;
    for (const t of tags) grd.append(tagEl(t, state.style, state.color, state.icon));
    sheet.append(grd); wrap.append(sheet); frag.append(wrap);
  });
  els.sheets.replaceChildren(frag);
  fitPreview();
  save(state);
}

// Scale each sheet to the width of the page on screen. Transform only; printing resets it in CSS.
const MM = 96 / 25.4;
function fitPreview() {
  const pp = PAPER[state.paper];
  const avail = els.sheets.clientWidth;
  const s = Math.min(1, avail / (pp.w * MM));
  for (const wrap of els.sheets.querySelectorAll(".sheet-wrap")) {
    wrap.style.setProperty("--s", String(s));
    wrap.style.width = `${pp.w * MM * s}px`; wrap.style.height = `${pp.h * MM * s}px`;
  }
}
new ResizeObserver(fitPreview).observe(els.sheets);

$("controls").addEventListener("input", render);
$("controls").addEventListener("submit", (e) => e.preventDefault());
$("print-btn").addEventListener("click", () => { render(); window.print(); });
$("clear-btn").addEventListener("click", () => {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  const d = DEFAULTS(); d.names = ""; d.note = "";
  writeState(d); render(); els.names.focus();
});

els.note.maxLength = LIMITS.note; els.from.maxLength = LIMITS.from;
writeState(state);
render();
