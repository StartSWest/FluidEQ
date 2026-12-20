---
name: look-at-ui
description: "Seeing a UI change for real. Load after any visible change, before calling it done."
---

# Looking at a UI change

Every UI defect that shipped in this project passed the whole suite: an
unsized SVG that filled the tab, three waveforms crushed into a 27px strip, a
fifth pill that squeezed four others into stubs. Tests query by role; they
cannot see size, colour, placement or taste. "Compiles and tests pass" is not a
UI verdict. If something cannot be looked at, say so; never report it done.

## 1. A harness first

The app's renderer runs in a browser with a fake Electron and made-up data:

- `scripts/help-captures/` (tracked; read its `README.md`): the real renderer,
  three outputs, the engine on all of them, music it makes itself. Build it
  with `node node_modules/webpack-cli/bin/cli.js --config scripts/help-captures/webpack.config.ts`
  and `serve.ts` serves it.
- A checkout may hold more in its git-ignored `.claude/` (`harness-*`, started
  by its name in `.claude/launch.json`).

Start one, stop it when you are done, and open a new tab rather than taking one
the user left open. The harness is also where look ideas are tried: never edit
a file the running app loads to try a colour. A harness must live inside the
repository (ts-loader's rootDir); point it at your worktree by its `root`.

## 2. Then the user's window, read-only

When they have the app open (never start one yourself):

```bash
P=<this skill's folder>/scripts/cdp-probe.mjs
node $P bundle "<a string only your change adds>"   # is this window running your code at all?
node $P size                                        # page vs window width (docked DevTools resize the page)
node $P eval "document.querySelector('.x')?.getBoundingClientRect().toJSON()"
node $P targets
```

- Whichever `pnpm dev` started last owns 127.0.0.1:9222 and :1212; it can be
  another checkout. `bundle` first, always.
- Read, never write: no emulation, no navigation, no clicks in their window. An
  emulation set over CDP survives the socket and leaves the window laid out at
  the wrong size; if a killed script left one, `node $P reset-emulation`
  (zero-then-clear) is the only fix, and `size` confirms.
- `window.electron` is frozen by contextBridge; patching it from the page does
  nothing. To count calls or reach module internals without pausing anything,
  `references/cdp-techniques.md`; keep a positive control.
- `getComputedStyle` in the live window settles a style question; reasoning
  about the cascade does not.

## 3. Pictures: headless, software GL

```bash
node <this skill's folder>/scripts/shot.mjs plan.json
```

A plan lists shots (url, out, size, frames, an `until` condition, a `js`
measurement, a clip); it waits on the page's load and painted frames, never a
clock. Software GL only while the user works (`heavy-jobs`); SwiftShader cannot
play scenes, so a scene stage needs the GPU briefly or a still. The browser
pane, when hidden, runs no `requestAnimationFrame` and returns stale or cropped
screenshots: use it for DOM measurements, `shot.mjs` for pictures.
Headless Chrome's `--window-size` under about 500 px lays the page out wider
than the shot and crops it, so a phone width looks broken when it is not: set
the width with the DevTools device metrics (as `shot.mjs` does) and check
`scrollWidth` equals `clientWidth`.

## 4. Measure the extremes, not just the normal size

For every change, however small (one line of markup broke a row of pills):

- normal size, fullscreen, and the narrowest panel or window it can reach;
  no horizontal scrollbar, nothing clipped, rows wrap or scroll;
- the longest translation: run the page in each of the 12 languages (German,
  Russian, French and Japanese are usually the widest) and probe for spills
  with the `help` skill's `overflow-probe.cjs` (works on any container);
- the FIRST frame and the loading states: measure every element's rect before
  and after data arrives; nothing may move (`house-style`: never shift);
- Black, Ocean and Light themes, and the white window, when colour is involved;
- reduced motion when motion is involved.

Then look at it as the harshest critic in the room before showing it
(`house-style`, "impressive"), and send the user the picture.

Help pictures and look stills have their own pipelines (`help`, `pictures`).
