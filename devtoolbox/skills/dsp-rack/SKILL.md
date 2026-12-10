---
name: dsp-rack
description: "The DSP rack, presets, the chain wire, levels, Tune with AI. Load before changing any of them."
---

# The DSP rack

The rack (EQ, dynamics, Maximizer, Bass Forge, Dimension, Room, Game, ...) runs
in the FluidEQ Engine inside Windows' audio service, or in the Library player's
host while the Library plays. Presets live in `src/common/dsp/presets.ts`; the
wire encoder and its layout in `src/common/dsp/chain.ts` and friends; the
stages in `native/dsp-core/`. Each topic's rules are in the repository;
read the one you are changing:

| Topic | Reference |
|---|---|
| The chain wire (`fluideq-dsp.txt`) and its trailers, the rack runs in exactly one place, each output keeps its own sound, the second output plays from the main output's engine, a preset's tone is a curve in the main EQ and rides the rack's line, surround channels | `docs/rules/dsp-wire-and-placement.md` |
| Each chain's own stage profiles, Bass Forge as a harmonic generator, the rack EQ's Treble choice, Dimension's Spread | `docs/rules/dsp-stages.md` |
| The Game filter (Footsteps on the wire): lift, environment, dialogue, heavy; presets by game | `docs/rules/dsp-game-filter.md` |
| Live leveling per song, Auto normalize's start and climb and per-output memory, the Maximizer's platform, predicted levels, edits that never wait | `docs/rules/dsp-leveling.md` |
| Fades and kept histories, preset switches that cross over, racks kept across edits, the curves stage, Linear groups sharing one delay | `docs/rules/dsp-fades.md` |
| Tune with AI: the sound chat on the Studio's chat core, its closed Claude Code, drafts as hidden presets, cards drawn from the tools' own answers | `docs/rules/tune-with-ai.md` |

## Before you change anything

- **Ears are the judge.** A change to how something sounds is listened to by
  the user; measurements support it, they do not replace it. Taste decisions
  recorded in the rules (the normalizer's 0.15 dB/s climb, rooms no wetter than
  Live Venue, the approved Pop and K-pop curves) are the maintainer's: do not
  re-tune them on a measurement alone.
- **The wire is pinned on both sides.** Any layout change: encoder and decoder
  in the same commit, the reference line in `dsp_chain_test.cpp` regenerated
  from the real encoder, older engines handled (strip what they would refuse,
  per its `ENGINE_*_SINCE`). See `engine-build`.
- **A preset's tone is never a rack stage again**: it is the Preset layer of
  the main EQ (`presetCurve.ts`), applied after the rack; it sounded "not
  noticeable at all" inside the rack.
- **One place for the rack**: the Library host while the Library plays on that
  output, the engine otherwise, nowhere while FluidEQ or the engine is off. The
  DSP store is the only sender of the engine's copy; anything else that sends a
  rack brings back the doubling.
- **Every output keeps its own sound** (EQ, preset curve, Tone, cuts, rack, Room,
  leveling): a switch of output restores that output's saved preset, "no
  preset" included.
- **Costly settings are off by default** (oversampling and anything slower):
  factory presets switch them off when picked; only the user turns them on.
- **Plus never locks sound**: no badge, lock or disabled dial on a preset, a
  chain, the EQ or the Room. The app is GPL; only the server can hold a gate,
  and only for scenes.

## After a change

- Any change under `src/common/dsp` or the native build files, a comment
  included, invalidates `docs/dsp/factory-rack-audit.json` and
  `docs/dsp/music-reference-audit.json`: their suite fails until they are
  re-rendered. The music one needs recordings that are not in the repository,
  so the maintainer re-renders both: finish every source edit first, then say
  in the hand-over that the receipts are owed. Never edit them by hand.
- Native stages: test targets under saferun (`engine-build`), each case beside
  its control (the same outputs spliced unsmoothed, a chain with the stage off).
- Listening checks: name the preset, the song type and what to listen
  for, in plain words.
