# Tag It (Gift 5)

![Tag It preview](og/og.png)

Type names and a short note, pick a style, and print a sheet of gift tags on A4 or US Letter. Free, MIT licensed, provided as-is.

Part of the Playing Santa: Gifts Unwrapped series. Find every gift at the [Gifting Apps Hub](https://playing-santa-hub.vercel.app/).

Try it: [Tag It](https://gift-05-tag-it.vercel.app/)

**Your names stay on your device.** They are saved in this browser's `localStorage` so the page is as you left it, and nothing is sent anywhere. There are no accounts, ads or tracking.

## How to use

1. Type the names, one per line (up to 100, 32 characters each).
2. Optionally add a "From" name and a short note (up to 70 characters). Both print on every tag.
3. Choose a style: Classic (double frame, centered), Ribbon (solid color strip) or Plain (clean line). Pick a border color (red, green, gold or blue) and an icon for the left of the tag: tree, star, holly, gift, snowflake, candy cane, bell or none.
4. Choose the paper, A4 or US Letter. The app picks one from your language and you can change it.
5. Check the preview, then press **Print or save as PDF**. In the print dialog use the same paper size, scale 100%, and turn headers and footers off. Choose "Save as PDF" to keep a file.
6. Cut along the outside edge of each border and punch the circle for string. Use **Clear and start over** on a shared computer.

## Stack

Plain HTML, CSS and ES modules. No dependencies, no build step, no backend, no third-party scripts, no API keys, system fonts only. Settings are in `localStorage` under `tagit.v1`.

## Run it

```
python3 -m http.server 9005   # then open http://localhost:9005 (ES modules need http, not file://)
npm test                      # layout arithmetic and text rules (node:test, Node 20+)
npm run lint
npm run build                 # repo check: LICENSE, README, disclaimer, no third-party scripts, key scan
node --experimental-websocket scripts/browser-check.mjs [outDir]   # optional: needs Google Chrome (and poppler for the PDF read-back)
```

## How it works

- Tags are 88 x 48 mm. With 10 mm margins and 4 mm gaps, both A4 (210 x 297 mm) and US Letter (215.9 x 279.4 mm) fit 2 columns x 5 rows, 10 tags a sheet. The grid is computed in `layout.js` from the paper size and checked by tests with hand-worked numbers.
- Long names step down through four font sizes and wrap; names over 32 characters are shortened and the app says so.
- Printing uses an `@page` rule set from the chosen paper (`size: A4` or `Letter`, margin 0). Chrome honors it. Safari and some printers use the paper size chosen in the print dialog, so pick the same one there.
- Borders, icons and the ribbon strip print in color. If a browser leaves the ribbon strip blank, turn on "Background graphics".
- Names are inserted as text, never as markup.

## Files

`layout.js` grid, limits, colors and text rules (pure, tested); `icons.js` the holiday icons; `app.js` UI; `styles.css`; `tests/`; `scripts/browser-check.mjs`.

## Open Graph

`og/og.png` is an original 1200 x 630 image (source `og/og.svg`, rendered with `rsvg-convert`). Its tags point at https://gift-05-tag-it.vercel.app/ ; check the preview on that URL.

## Attributions

All art (hero tag, tag designs, favicon, OG image) is original and drawn in code. System fonts only. No third-party assets or code.

## Responsive checklist

Built mobile-first on the template base. Checked in headless Chrome at 320, 375, 414 and 768 px (no horizontal scroll, tap targets at least 44 px, the sheet preview scales to the screen width). Not yet checked on a real phone (needs author test). Printing from a phone is not tested.

## License

MIT, see `LICENSE`. Hosting: Vercel (`*.vercel.app`).
