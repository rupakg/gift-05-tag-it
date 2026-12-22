import test from "node:test";
import assert from "node:assert/strict";
import { grid, sheetCount, parseNames, nameTier, paginate, guessPaper, clean, LIMITS, PAPER, TAG, MARGIN, GAP } from "../layout.js";

// Hand-checked: A4 usable width 190 mm. 2 tags = 2*88 + 4 = 180 <= 190; 3 tags = 3*88 + 8 = 272 > 190. So 2 columns.
// Usable height 277. 5 rows = 5*48 + 4*4 = 256 <= 277; 6 rows = 6*48 + 5*4 = 308 > 277. So 5 rows.
test("A4 grid is 2 x 5 = 10 tags, centered", () => {
  const g = grid("A4");
  assert.deepEqual([g.cols, g.rows, g.perSheet], [2, 5, 10]);
  assert.equal(g.usedW, 180);
  assert.equal(g.usedH, 256);
  assert.equal(g.left, 15);
  assert.equal(g.top, 20.5);
});

// Letter usable width 195.9, 2 columns = 180 fits. Usable height 259.4: 5 rows = 256 fits, 6 rows = 308 does not.
test("Letter grid is 2 x 5 = 10 tags, centered", () => {
  const g = grid("Letter");
  assert.deepEqual([g.cols, g.rows, g.perSheet], [2, 5, 10]);
  assert.ok(Math.abs(g.left - 17.95) < 1e-9);
  assert.ok(Math.abs(g.top - 11.7) < 1e-9);
});

test("the grid never leaves the margins on either paper", () => {
  for (const k of Object.keys(PAPER)) {
    const g = grid(k);
    assert.ok(g.left >= MARGIN && g.top >= MARGIN, k);
    assert.ok(g.left + g.usedW <= PAPER[k].w - MARGIN + 1e-9, k);
    assert.ok(g.top + g.usedH <= PAPER[k].h - MARGIN + 1e-9, k);
  }
  assert.throws(() => grid("B5"));
});

test("sheet count rounds up", () => {
  assert.equal(sheetCount(0, "A4"), 0);
  assert.equal(sheetCount(1, "A4"), 1);
  assert.equal(sheetCount(10, "Letter"), 1);
  assert.equal(sheetCount(11, "Letter"), 2);
  assert.equal(sheetCount(100, "A4"), 10);
});

test("parseNames trims, drops blanks, keeps commas, collapses spaces", () => {
  const { names, notes } = parseNames("  Ana  Maria \n\n Lee, Jr.\r\nO'Brien\n   \n");
  assert.deepEqual(names, ["Ana Maria", "Lee, Jr.", "O'Brien"]);
  assert.deepEqual(notes, []);
});

test("parseNames caps length by code point and count, and says so", () => {
  const long = "x".repeat(40);
  const r = parseNames(long);
  assert.equal([...r.names[0]].length, LIMITS.name);
  assert.equal(r.notes.length, 1);
  const many = parseNames(Array.from({ length: 130 }, (_, i) => `N${i}`).join("\n"));
  assert.equal(many.names.length, 100);
  assert.match(many.notes[0], /first 100/);
  // emoji / astral characters count as one
  assert.equal([...parseNames("🎁".repeat(32)).names[0]].length, 32);
  assert.deepEqual(parseNames(null), { names: [], notes: [] });
});

test("nameTier steps down as names get longer", () => {
  assert.equal(nameTier("Ana"), 1);
  assert.equal(nameTier("x".repeat(12)), 1);
  assert.equal(nameTier("x".repeat(13)), 2);
  assert.equal(nameTier("x".repeat(19)), 3);
  assert.equal(nameTier("x".repeat(26)), 4);
});

test("paginate puts 10 per sheet and carries from and note", () => {
  const names = Array.from({ length: 23 }, (_, i) => `Name ${i + 1}`);
  const s = paginate(names, " Sam ", "Open  late", "A4");
  assert.deepEqual(s.map((x) => x.length), [10, 10, 3]);
  assert.deepEqual(s[2][2], { to: "Name 23", from: "Sam", note: "Open late" });
  assert.deepEqual(paginate([], "", "", "A4"), []);
});

test("clean limits the note", () => {
  assert.equal([...clean("a".repeat(100), LIMITS.note)].length, 70);
});

test("paper default: Letter in the US and Canada, A4 elsewhere", () => {
  assert.equal(guessPaper("en-US"), "Letter");
  assert.equal(guessPaper("en-CA"), "Letter");
  assert.equal(guessPaper("en-GB"), "A4");
  assert.equal(guessPaper("de-DE"), "A4");
  assert.equal(guessPaper(""), "A4");
  assert.equal(TAG.w + GAP, 92);
});

// Colors and icons: every color has a 6-digit hex; every icon key has an SVG using currentColor; "none" is allowed and has no SVG.
import { COLORS, COLOR_KEYS } from "../layout.js";
import { ICONS, ICON_KEYS } from "../icons.js";
test("colors are valid hex and icons are drawn in currentColor", () => {
  assert.deepEqual(COLOR_KEYS, ["red", "green", "gold", "blue"]);
  for (const k of COLOR_KEYS) assert.match(COLORS[k].hex, /^#[0-9A-Fa-f]{6}$/);
  assert.equal(ICON_KEYS[0], "none");
  assert.equal(Object.keys(ICONS).length, 7);
  for (const k of Object.keys(ICONS)) {
    assert.match(ICONS[k].svg, /^<svg [^>]*aria-hidden="true"/, k);
    assert.ok(ICONS[k].svg.includes("currentColor"), k);
    assert.ok(!/\sid="/.test(ICONS[k].svg), `${k}: no ids, tags repeat the same icon`);
  }
});
