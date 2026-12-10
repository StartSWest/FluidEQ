---
name: whats-new
description: "The What's New tour, the CHANGELOG and release notes."
---

# What's New and the release notes

## Two parts, never mixed

News about sound and news about scenes never meet. The tour has a `sound` part and a `visuals` part (`TTourPart`); a slide names
its part. Scenes, the Studio and lighting news go only in the visuals part,
reached from the Scenes tab's rail row "What's new" (with its NEW chip) and a
one-time strip; it never auto-opens. A listener never meets scene news.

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
  from 2.4 on each release has `### Sound` then `### Scenes` (from 2.5.2; older
  sections keep `### Visualizers`), with `####` sections inside; an edition
  heading may stand before Sound.
- `src/__tests__/unit_tests/renderer/whatsNewParts.test.ts` guards it: the
  parts, the top heading, earlier releases' text pinned by hash, and forbidden
  words.
- Written last, after every feature of the release is approved (the docs pass:
  scan every page against Help, then Help, What's New, notes).

## What goes in

Only what a listener can reach and that ships in this release. No prices or
payment setup in slides. No claim about a third-party AI that is not shipped.
Before a release, re-read the version's CHANGELOG section and the slides for
stale claims; the maintainer approves the text as a numbered list.

## Look at it

The tour in a harness copy (`?part=visuals` for the scenes part, `?lang=` for a
language), every slide in the widest languages, with `look-at-ui`.
