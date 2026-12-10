---
name: edit-live
description: "Editing source while the dev app runs. Load before editing src/ or package.json in the main checkout."
---

# Editing while the app runs

Even from a worktree, everything you write eventually lands in the checkout a
window runs from. A broken intermediate state is not private: it is that window
going white or red. `docs/rules/dev-runtime.md` is how `pnpm dev` runs and what
reaches the window; `docs/rules/scripted-edits.md` is the in-place-write and
shell traps.

## What a save does

- `src/renderer/**`: hot-reloads the window.
- `src/main/**`, `src/common/**`: restarts main through electronmon. While main
  restarts the engine's owner pipe closes and the engine passes sound through
  untouched (no EQ, no DSP, no Room) for 3-8 s. Seven restarts in seven minutes
  were heard as micro-stutter. Batch these edits and land them together; never
  iterate on data in `src/common` (tune it in a harness copy, write it once).
- Preload (`src/main/preload.ts`, `src/main/api.ts` bridge): a separate webpack
  watch; a window can load before it rebuilds (below).
- A key added to `.erb/configs/public-env.ts`, a CSP change, the renderer
  webpack config, the electronmon patterns: only take effect after `pnpm dev`
  restarts (the user's to do). A renderer referencing a new build-time variable
  before that restart blanks the window with no message.

## Changes that cross the window and main

A change to how the window and main talk (the preload bridge in `src/main/api.ts`,
main's handlers, the renderer's transport) lands in compatible phases: 1) the
bridge change harmless to the old renderer, wait until `.erb/dll/preload.js`
contains it; 2) main, still compatible, and confirm a fresh window loaded after
both (CDP `performance.timeOrigin`); 3) the renderer, and removal of the old.

## Order of edits

- **Declaration or import first, the use second**, as separate edits, each
  type-checked. This broke the window four times in one week: a call added
  before its import, a rename of call sites before the new import, an import
  inserted by a script whose regex silently matched nothing.
- **Imports go in with the Edit tool**, anchored on a line you have read; check
  for the import LINE afterwards (`grep "^import .*name"`), never just the
  identifier.
- Before importing across modules, check the import does not close a cycle; for
  anything the player or the shell already imports, prefer driving it from
  `App.tsx`. An import cycle blanked the What's New tour once.
- **A data shape changes in the same save as every consumer**, or add the new
  field beside the old and remove the old last. A shape changed in common before
  its renderer consumer crashed the window three times until "recovery budget
  exhausted".
- **Main and common import with relative paths only.** Dev main runs through
  ts-node and cannot resolve the renderer's `common/...` alias at run time; tsc
  and Jest both resolve it, so only a launch fails. Never import a runtime
  value from `src/renderer` into main. `mainLoadsWithoutAliases.test.ts` guards it.

## Writing files

- **Write and Edit tools for anything containing `$`, a backslash or a
  backtick.** Through `node -e` or an unquoted heredoc, `$x` and template
  literals come out empty, `\r` and Windows paths lose their backslashes, and
  backticks become command substitution, silently.
- **A script that rewrites source writes a temp file beside it and renames.**
  A truncate-then-fill write left 34 KB of NUL bytes that main loaded mid-write;
  TypeScript then died on `Invalid string length` naming no file. If the window
  dies with a TypeScript error that makes no sense, look for a file of NUL bytes
  first. `prettier --write` and `eslint --fix` write in place too: `--check`
  first and format a temp copy, or use `quick-checks`' `eslint-fast.cjs --fix`.
- **Compile a stylesheet the moment you change it** (a spliced block using
  `$spacing-s` without `@use 'spacing'` failed every page's CSS until fixed).
- A unicode escape (backslash, u, four digits) typed in Edit lands as two
  backslashes; build escapes with
  `String.fromCharCode(92)` in a script file and check the bytes (`od -c`).
- Never `git mv` in a checkout other sessions share (it rewrote a freshly edited
  file from the index); write the new file, delete the old.

## Dependencies

- `pnpm add -w` at the workspace root.
- After any update, compare each moved package's `sideEffects`, `module`, `main`,
  `type` and `exports` between versions and grep the dev bundle
  (`curl localhost:1212/renderer.dev.js`) for what a side-effect import adds: d3
  7.9.2 declared `sideEffects: false`, webpack dropped `d3-transition`, and the
  window exploded on the first graph redraw while every test passed.
- Never stream a download through `pipeline` (Node's HTTP parser asserts when
  the disk is slower than the socket): `await response.arrayBuffer()` and write.
- The official Electron only, and no Python. A request that needs a different
  runtime, toolchain or fork is the user's decision before building.

## Before deleting or renaming anything in src

Grep the whole tree, tests and `.erb/scripts` included, and the Studio's
in-app skills under `assets/studio/fluideq/skills` when it is a scene or Studio
name.
