---
name: pictures
description: "Regenerating look stills, Help stills and the gallery ground."
---

# Generated pictures

All of these are heavy jobs (headless Chrome, minutes to hours): check
`heavy-jobs` first, one at a time, below normal priority, software GL while
the user works. Never two headless Chromes at once: the look stills and the Help
captures share a profile folder and fail with EPERM.

## Standard look stills

The look picker and the graph's look reel show stills made ahead of time:
`src/renderer/graph/lookStills/stills/<style>-auto-<dark|light>-<one|many>.png`,
listed in the generated `shippedStillFiles.ts`, laid as masked layers per window
colour so they follow accent, Tint and the white window (`stillRoles.ts`).

```bash
pnpm stills:looks                 # redraws ONLY stale looks (each on a fresh page)
pnpm stills:looks --only <style>
pnpm stills:looks --all
```

(from a checkout with its own install; in a worktree without one, run
`node <main>/node_modules/ts-node/dist/bin.js scripts/look-stills/generate.ts`
with `TS_NODE_TRANSPILE_ONLY=true`). About 70 s a look.

- `lookStillsFresh.test.ts` names the stale looks and the code pieces that
  changed: `sources.json` holds, per look, the code that actually RAN while its
  stills were drawn (V8 coverage), hashed by tokens. Translations, stylesheets
  and packages are not counted.
- Anything on the wall clock in a drawing (a CSS animation, `document.timeline`)
  makes stills nondeterministic: the harness pauses CSS animations at the song's
  instant and overrides `performance.now`; never key a drawing on time there.
- A drawing that derives a colour of its own (an OKLab lift, a hue turn) needs a
  role in `stillRoles.ts`, or the generator's check fails (p99 over 24 of 255)
  and names it.
- The generator refuses a look that starts a worker. A change to code every
  drawing runs (`styles/cascade.ts`) makes all ~101 looks stale.

## Help's plain stills and the exported guide

Every Help figure is live in the app; the exported guide and README use stills
made from the same drawings:

```bash
node node_modules/webpack-cli/bin/cli.js --config scripts/help-captures/webpack.config.ts   # build the harness, never via pnpm exec
pnpm docs:stills --skip-build [--only <figure id> ...]       # docs/help/<id>.png, plain copies in docs/help/plain/
pnpm docs:guide                                              # the exported user guide
```

A re-run that only moves meters is noise: revert it, never commit eighty
re-encodes. The `help` skill covers the figures themselves, and `whats-new`
the window pictures What's New shows (the harness wearing a theme).

## Gallery ground

`pnpm docs:gallery-ground` (`scripts/gallery-ground/capture.ts`).

## The README's pictures

`docs/readme/*` and `docs/graph-looks.jpg`: the EQ page with a scene, the
Analyzer graph, four looks. Scroll the side panel to the top before a
whole-window shot. Git Bash turns a `/` argument into a Windows path:
`MSYS_NO_PATHCONV=1` for URL paths.
