---
name: whats-new
description: "The What's New tour, the CHANGELOG and release notes."
---

# What's New and the release notes

## Two parts: the Studio's, and everything else

The tour has a `sound` part and a `visuals` part (`TTourPart`); a slide names
its part. The visuals part holds only the Studio (making, publishing and
checking scenes), reached from the Scenes tab's rail row "What's new" (with its
NEW chip) and a one-time strip; it never auto-opens. Plus, window themes,
looks, scenes on the graph and lighting go in the What's New that opens after
an update (the maintainer, 2026-12-16: "only studio stuffs stay there").
`whatsNewParts.test.ts` lists the Studio's slides.

The order is the maintainer's: Plus first, Punch second. One Plus page per
person: Get Plus, with the free week, to somebody without Plus; the Plus tab's
page to a member. Plus is called Plus, never "the Store" (the maintainer
corrected it more than once).

## Where it lives

- Slides: `src/renderer/components/featureTour/` (`FeatureTour.tsx`,
  `release<NN>.tsx` for sound, `release<NN>Visuals.tsx` for scenes, live
  drawings under `live<NN>/`), the tour's entries in `src/common/featureTour.ts`.
- Text: `src/common/i18n/<locale>/tour<NN>.ts`, all 12 languages (`strings`).
- Slide ids are permanent (`gaming-share-27`, `tune-27`...); a slide shown as
  new in a later release references its id.
- Reuse Help's live drawings for pictures (`help`), with pictures that never
  show this computer's data (a picker's stars passed in, not read).
- **Import cycle trap**: importing `help/live/studioFigures` from a slide made
  a cycle with What's New and blanked the tour. Move the shared piece into its
  own module (`help/live/chatBoxFigures.tsx` was the fix) and check the tour
  still renders.

## The CHANGELOG

- `CHANGELOG.md`: the version at the top must equal the version being stamped;
  from 2.4 on each release has `### FluidEQ` then `### Scenes` (from 2.5.2;
  older sections keep `### Visualizers`), with `####` sections inside.
- `src/__tests__/unit_tests/renderer/whatsNewParts.test.ts` guards it: the
  parts, the top heading, earlier releases' text pinned by hash, and forbidden
  words; 3.0 on its own: nothing members cannot reach, no price, never "Store".
  Its release pattern once stopped at 2.x and let 3.0's notes through
  unchecked: a new major version must still be read by it.
- Written last, after every feature of the release is approved (the docs pass:
  scan every page against Help, then Help, What's New, notes).

## What goes in

Only what a listener can reach and that ships in this release. No prices or
payment setup in slides. No claim about a third-party AI that is not shipped.
A fix of something that never shipped (a piece new in this same release) is
not news. Before a release, read `git log` since the last release tag against
the version's CHANGELOG section, Help and the slides for missing and stale
claims; the maintainer approves the notes as a numbered list.

## Pictures of the window

The theme page's pictures (`assets/tour27/theme-*.jpg`, drawn by
`live27/ThemeShots.tsx`) are the real window in the Help harness wearing
packs. They go stale with every change to themes or the window (the first set
still read v2.7 in the title bar): retake them from main before a release.

- Put the packs, as one JSON array, in the built harness's folder as
  `looks/index.json` (git-ignored: a pack's recipe never enters the
  repository) and set `harness.looks` through the URL's `?settings=`; the
  harness reads them with main's own reader. With no theme chosen the window
  wears the bundled default theme, as a first launch does; `fluideq.windowTheme`
  chooses another.
- Wait on `document.fonts.ready` and some twenty painted frames, never
  `pageHelpers`' `settle()`: the whole window has animations that never end,
  and it hung. Software GL paints it at one or two frames a second. Scroll
  every scroller to its top before the shot.
- The slide's marks are shares of the picture's shown corner: measure the
  parts' boxes in the same window, and place a mark beside what it names, not
  on it.

## Look at it

The tour in the Help harness, through `?settings=` (`fluideq.locale`,
`fluideq.featureTourDismissed` empty; `scripts/help-captures/tour.ts` takes
the first slides), every changed slide in German, Russian, French and
Japanese, with `look-at-ui`.
