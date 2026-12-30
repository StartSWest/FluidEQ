# The rules of each area

What a change to one part of FluidEQ has to keep true. Read the area's file
before touching it; a new rule goes there, in the same commit as the code.

| Touching                                                      | Read in `docs/rules/`                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| `pnpm dev`, main, preload, the CSP, a script that edits files | `dev-runtime.md`, `scripted-edits.md`                              |
| anything on screen                                            | `ui-work.md`; fonts and text sizes: `typography.md`                |
| `native/`, the engine's formats                               | `engine-native.md`                                                 |
| engine setup, its helper, permissions, updates, quitting      | `engine-install.md`, `engine-slot-ladder.md`                       |
| what must go on with no window, the sound core                | `sound-core.md`                                                    |
| Equalizer APO, a device's own effects                         | `engine-effects-and-apo.md`                                        |
| `src/common/dsp`, presets, the rack                           | `dsp-wire-and-placement.md`, `dsp-stages.md`, `dsp-game-filter.md` |
| anything that sets a level, or switches while playing         | `dsp-leveling.md`, `dsp-fades.md`                                  |
| the sound chat                                                | `tune-with-ai.md`                                                  |
| the EQ; the graph                                             | `eq-layers.md`; `graph-drawing.md`                                 |
| the Room                                                      | `room-engine.md`, `room-presets-and-page.md`                       |
| scenes, worlds, looks                                         | `scene-engine.md`                                                  |
| builds, the installer, the bundled Equalizer APO, CI          | `build-and-package.md`                                             |
| bug reports                                                   | `bug-reports.md`                                                   |
