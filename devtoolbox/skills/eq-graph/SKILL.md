---
name: eq-graph
description: "The main EQ and the graph. Load before changing either."
---

# The main EQ and the graphs

The main EQ is a stack of layers written as Equalizer APO-style config files
(`src/main/flush.ts`, `src/main/deviceProfiles.ts`), read by whichever engine
is chosen, and drawn on the graph (`src/renderer/graph/`). The rules are in two
files:

| Topic | Reference |
|---|---|
| Your bands' Band Q, the Preset layer at its curve's model Q, Precise vs Classic treble (both engines and the graph), the Tone panel's cuts, the Tone as a layer of its own, headphone corrections as published, the preamp to -60 dB | `docs/rules/eq-layers.md` |
| Band labels above or below their dot, slider edits drawn in the same frame, the graph's two fixed scales, the compressed ends, the analyser's 80 dB and its windows, the frequency ranges | `docs/rules/graph-drawing.md` |

## What keeps biting

- **What plays and what is drawn are one rule, on both sides.** The engine's
  analog-matched design and the graph's `playsAnalogMatched` (`utils.ts`) change
  together; only the exact word `classic` selects Classic, on both sides. The
  graph draws a design only over an engine that plays it (read from the status
  the window already holds, never a new ask on mount).
- **Clear EQ clears the bands only**; Reset Tone clears the Tone tab (dials and
  cuts).
- **The cyan line is the bands and nothing else**; the Tone and the cuts are
  lines of their own.
- **±20 dB never stretches and never cuts** on the EQ's own drawing; the
  analyser, presence lines and every scene keep the plain ±20 scale, or every
  visualizer would shrink.
- **Slider edits are never inside `startTransition`**: React drops a transition
  when a newer update arrives, so the curve lagged the moving hand.
  (`bandSliderStepsShowAtOnce.test.tsx`).
- **A correction's range is the preamp's reach (60 dB)**, not a slider's ±20;
  a state file that fails validation is rebuilt by a recovery that drops the
  headphone layer, so a cut setting must never be what triggers it.
- **The shared `points` stay 20 Hz-20 kHz on the old mapping**: the Studio
  scenes stretch them across their texels; the graphs draw `graphPoints`.
  Change those only with the scenes' calibration (`scenes-studio`).
- Knobs, sliders and the power control are approved looks: pictures first
  (`house-style`).

## Checking a change

On screen with `look-at-ui` (the EQ page at its narrowest and fullscreen, every
band layout, the 31-band one included), and by ear for anything audible. A
change to what a layer writes is a change to what the engine parses: extend
`native/system-apo/tests/config_test.cpp` in the same commit (`engine-build`).
