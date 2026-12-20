---
name: room
description: "The Room: its engine stage, its rooms, its page."
---

# The Room

The Room folds every channel onto the front pair through a measured head (MIT
KEMAR at three sizes, `assets/room/heads/`) plus wall reflections, for
headphones. It is a stage of the rack (`native/dsp-core/src/room*.cpp`), its
rooms are in `src/common/dsp/roomPresets.ts`, and its page is in
`src/renderer/dsp/`. Its rules are in two files:

| Topic | Reference |
|---|---|
| The stage in the engine, heads as filters (equal loudness at every rate), rendering faster than the heads through a converter, the Library host's heads, setting an output to 7.1 | `docs/rules/room-engine.md` |
| Featured rooms measured through the shipped head, the page that hides nothing, never wetter by arithmetic, Fit's listening pairs | `docs/rules/room-presets-and-page.md` |

## Rules the maintainer's ears set

- **No room wetter than Live Venue** (walls -21, tail -26.5); a wetter one needs
  a denser tail in the engine first. Lifting four rooms to about -21/-22 was
  heard within minutes as "too much echo on all those and same sounding" and
  went back the same evening.
- **No room that measures as another one**: `no_two_rooms_are_one_room`
  (`room_profiles_test.cpp`) measures level, width at the ears, top against
  bottom, and on 7.1 the centre, a side and a rear.
- **The page keeps the standard picker in the header** and shows everything:
  no "Browse" library, no "Tune"/"Fit" tabs (taken out 2026-09-19). Compare and
  "My source is already spatial" are gone and held false.
- **The head, bass management and the crossover are the listener's**: no preset
  or saved room touches them.
- **Heads are built by the script, never edited by hand**
  (`.erb/scripts/build-room-heads.ts`, `pnpm build:room-heads`);
  `roomHeadsDiffuseField.test.ts` holds each flat on average.

## Changing a room or the wire

- Retune a featured room on both sides in one commit: `roomPresets.ts`,
  regenerate `room_profiles_fixture.h` with
  `.erb/scripts/generate-room-profiles-fixture.ts`, and the classic rooms are
  pinned in `dspRoomPresets.test.ts` and `room_presets_test.cpp`.
- `ROOM_PRESETS` order is the wire's: an index keeps its meaning forever; new
  rooms go after the featured ones, never between.
- A new room scalar moves `FEQ_CHAIN_PARAM_LEAD`: the chain wire rules apply
  (`dsp-rack`, `engine-build`).
- Saved rooms keep the shape, never the head; a save never replaces a room of
  the same name (it is numbered).

## Looking at it

Mount the Room's card in a harness (`look-at-ui`) with a simulated source and
engine report. Most outputs never offer 7.1, so that notice is usually tested,
not seen. Listening is the user's.
