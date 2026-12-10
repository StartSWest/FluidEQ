---
name: help
description: "The in-app Help and the exported guide."
---

# Help

Chapters are data in `src/common/helpChapters/*.ts` (start, sound, listen, dsp,
engine, corrections, model, plus, visuals, captured); the window draws them with
`src/renderer/help/` (`HelpGuide.tsx`, `HelpFigure.tsx`, `HelpLiveFigure.tsx`).
Strings are in `src/common/i18n/<locale>/help*.ts` (`strings`).
`src/common/helpChapters` is under `src/common`: every save restarts a running
app's main. Tune targets in a harness copy and write them once.

## Figures

A figure is a capture `{image, width, height, controls[box]}` or live
`{live, width, height, frame?, margin?, controls[target], still}`. Since 2.6
every figure is live (`screenshots.ts` is empty); films and scene artwork stay
pictures. `live` names a no-props drawing in
`src/renderer/help/live/helpLiveFigures.tsx`; each control's target is a CSS
selector. Drawings never read the reader's data or act: made-up content, markup
copies where a part reads the account, injected sources where a part subscribes.

## Numbered callouts

Every control a figure explains gets a numbered circle in the margin with a
line to it, and a numbered list under the picture, in the app and in the
exported guide alike. No cropped icons: they came out as word
fragments and empty squares. The rules (`helpCallouts.ts`,
`helpCalloutGeometry.ts`), each a failure seen on screen:

- the circle goes to the margin the control's EDGE is nearest;
- no line crosses a control it is not numbering (the worst offender is barred
  from its side and everything re-lays);
- side columns take every circle and the frame grows vertically;
- numbers follow the figure's reading order, so the app at any width and the
  printed guide agree.

`helpCallouts.test.ts` checks every rule on every figure at 1100, 560, 440 and
340 px with positive controls. A capture's boxes must be remeasured when the
capture is retaken; tests cannot tell a stale box that still lands inside the
image.

## Traps live figures hit (none seen by the tests)

- A menu that opens with a scale was measured mid-animation: motion inside
  `.help-live` is cut to 1 ms, and the surface re-measures on
  `animationend`/`transitionend`.
- `.menu-preference` rows are `display: contents`: target their children.
- A target matching several elements puts the dot between them: aim at one.
- Rows scrolled out of a list still have rectangles: the measurement clips to
  clipping ancestors.
- Window media queries reach drawings: `DialogFrame`'s `max-width: $bp-md`
  stacked a 900px drawn dialog; its rules are `:where(:not(.help-live *))`.
- A long language widens a max-content panel past the figure (467px in Japanese
  against 420). After any figure or text change, run
  `<this skill's folder>/scripts/overflow-probe.cjs` in every language (as
  `shot.mjs`'s `js`, or `cdp-probe.mjs eval`); it lists every element crossing
  its drawing's edge and every clipped text.
- A page whose scroll clips its own content cuts cards mid-control unless the
  drawing is tall enough: split a tall page into framed figures.
- Made-up strings shaped `fluideq-…` or `fluideq.…` trip `settingsReset`'s
  stored-name scan.

## Looking at it

The tracked harness in `scripts/help-captures/` (read its `README.md`) builds
the app's real renderer for a browser with a fake Electron and a made-up
scenario (three outputs, the engine on all of them, no one signed in, music it
makes itself): it is what `pnpm docs:stills` and `pnpm docs:captures` drive,
and `serve.ts` serves it for a look. For the exported
guide: a static server on `docs/`, chapter pages cut out of `user-guide.html`,
headless screenshots (`look-at-ui`'s `shot.mjs`), and a ruler page (image +
grid) to remeasure boxes. After new boxes,
`helpCallouts.test.ts` and `helpFigureSizes` by path, then `pnpm docs:guide`.

## Captures from a minimized window

A minimized window draws no frames, so `Page.captureScreenshot` hangs. What
always works: `Page.captureSnapshot` (MHTML), unpack the text/html part into a
plain `.html`, open it in a separate headless Chrome with scripts disabled;
write `checked`/`value`/`selected` into attributes for the snapshot (they are
properties), add a stylesheet that zeroes animations; canvases come out blank,
take those regions live. For 2560×1392 at one pixel per CSS pixel on a zoomed
window, read `devicePixelRatio` (that is the zoom) and override
`{width: 2560*zoom, height: 1392*zoom, deviceScaleFactor: 1/zoom}`; clear every
override in a `finally` (`look-at-ui`).

## Owed after a Help change

The stills and the guide (`pictures`), and the user's look at the pictures.
