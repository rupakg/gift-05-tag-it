// Tag layout and text rules. Pure functions, shared by the browser and the Node tests.
//
// Design: every tag is the same size (88 x 48 mm, with a hole mark near the top-left corner). Tags sit in a grid
// on a sheet with 10 mm margins and 4 mm gaps. The same grid fits A4 and US Letter (2 columns x 5 rows = 10
// tags per sheet), so a tag never changes size between paper sizes. Columns and rows are computed from the paper
// size, not hard-coded, so the arithmetic is tested.
//
// Input: names one per line (blank lines ignored), an optional "From", an optional note. Limits keep every tag
// printable: 100 tags, 32 characters per name, 30 for From, 70 for the note.

export const PAPER = {
  A4: { label: "A4", w: 210, h: 297 },
  Letter: { label: "US Letter", w: 215.9, h: 279.4 },
};
export const TAG = { w: 88, h: 48 };
export const MARGIN = 10;
export const GAP = 4;
export const LIMITS = { tags: 100, name: 32, from: 30, note: 70 };
export const STYLES = ["classic", "ribbon", "plain"];
// Border and accent colors. Fixed hex values (not theme tokens) so a theme change never alters what prints.
export const COLORS = { red: { label: "Red", hex: "#B3261E" }, green: { label: "Green", hex: "#1E6B3A" }, gold: { label: "Gold", hex: "#9A6B00" }, blue: { label: "Blue", hex: "#1F5F8B" } };
export const COLOR_KEYS = Object.keys(COLORS);

const fit = (avail, size) => Math.max(0, Math.floor((avail + GAP + 1e-9) / (size + GAP)));

export function grid(paperKey) {
  const p = PAPER[paperKey];
  if (!p) throw new Error(`Unknown paper: ${paperKey}`);
  const cols = fit(p.w - 2 * MARGIN, TAG.w);
  const rows = fit(p.h - 2 * MARGIN, TAG.h);
  const usedW = cols * TAG.w + (cols - 1) * GAP;
  const usedH = rows * TAG.h + (rows - 1) * GAP;
  return { cols, rows, perSheet: cols * rows, left: (p.w - usedW) / 2, top: (p.h - usedH) / 2, usedW, usedH };
}

export function sheetCount(n, paperKey) {
  const per = grid(paperKey).perSheet;
  return n <= 0 ? 0 : Math.ceil(n / per);
}

// Split text on new lines (and commas on a single line is NOT done: names may contain commas). Trim, drop blanks,
// collapse inner whitespace, cut to the limits and report what was cut.
export function parseNames(text) {
  const raw = String(text ?? "").split(/\r?\n/).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  const notes = [];
  let names = raw.map((s) => {
    const chars = [...s];
    if (chars.length > LIMITS.name) { notes.push(`"${chars.slice(0, 12).join("")}..." was shortened to ${LIMITS.name} characters.`); return chars.slice(0, LIMITS.name).join(""); }
    return s;
  });
  if (names.length > LIMITS.tags) { notes.push(`Only the first ${LIMITS.tags} names are used.`); names = names.slice(0, LIMITS.tags); }
  return { names, notes };
}

export function clean(text, max) {
  return [...String(text ?? "").replace(/\s+/g, " ").trim()].slice(0, max).join("");
}

// Font-size tier for a name so long names shrink instead of overflowing. 1 = largest.
export function nameTier(name) {
  const n = [...name].length;
  return n <= 12 ? 1 : n <= 18 ? 2 : n <= 25 ? 3 : 4;
}

// Split into sheets of tag objects: [[{to, from, note}, ...], ...]
export function paginate(names, from, note, paperKey) {
  const per = grid(paperKey).perSheet;
  const tags = names.map((to) => ({ to, from: clean(from, LIMITS.from), note: clean(note, LIMITS.note) }));
  const sheets = [];
  for (let i = 0; i < tags.length; i += per) sheets.push(tags.slice(i, i + per));
  return sheets;
}

// US-style paper for the US, Canada, Mexico and a few others; A4 elsewhere. Only a default; the user picks.
export function guessPaper(locale = "") {
  return /-(US|CA|MX|CL|CO|VE|PH|CR|GT|PA|DO)\b/i.test(locale) ? "Letter" : "A4";
}
