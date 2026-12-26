---
name: platform-branch
description: "Bringing main into a platform branch (macos, linux): the merge, what to adapt, the checks after."
---

# Bringing main into a platform branch

`macos` and `linux` only ever take from main. Where main changed a line the
platform had touched, main's line stands and the platform's seam is placed in
it again; nothing of main's is bent to the platform.

## The merge

- The branch is published: merge, never rebase.
- Note main's commit and look again before concluding (`git rev-parse
  origin/main`): it moved three times in one afternoon. Late commits that
  apply clean come as `git diff --binary <old> <new> | git apply --index`.
- Uncommitted platform work in the tree is copied under a ref of its own
  first (`refs/backup/<branch>-<date>`), never a stash.
- Where the maintainer commits and the session may not: `git merge-tree
  --write-tree <backup> origin/main` gives the merged tree and its conflicts;
  move the working tree to it as a binary patch, resolve, stage, and write
  `.git/MERGE_HEAD` (main's full hash) and `MERGE_MSG`, so their commit
  records a merge. Say plainly that nothing is committed.
- A file main split: rebuild it from main's version plus the seam.

## What main brings that the platform must answer

- **A part the platform has not got** (the Mic tab, an output's own effects,
  Equalizer APO): asked of `src/common/platformCapabilities.ts`, never of the
  platform's name. Go through what the release added: the Features switches,
  the What's New slides and their "also" lines, Help's chapters, figures and
  callouts.
- **Lines main reworded** under a platform wording (`i18n/<locale>/mac.ts`):
  merge main's new text with the platform's words, all 12 languages
  (`strings`). The wording is laid over each language's dictionary
  (`withMacWording`); `i18n/index.ts` stays main's file to the byte, or
  every look's still reads as stale (`lookStillsFresh.test.ts`).
- **A window that shows over fullscreen apps is a panel on a Mac**
  (`type: 'panel'`, `skipTransformProcessType`): asked of an ordinary
  window, macOS takes the app's Dock icon away for good.
- **Files no checkout has until somebody puts them there**: the looks that
  come with the app (`docs/rules/build-and-package.md`) and `.env`. A build
  without the first opens in the plain look and says nothing.

## Native

`docs/rules/engine-native.md`, and `engine-build` to build.

- A Microsoft-only name in a shared source: a header put in front of that
  source from `platform/posix`, never a platform branch in the shared file.
- main's new tests that compile the effect's Windows files stay under
  `if(WIN32)`; the Mac engine builds the same tests against its own log.
- The Mac engine compiles some of the effect's files unchanged beside Mac
  headers (`native/mac-engine/CMakeLists.txt`). A member main starts to use
  stops the build at that line: add it to the Mac header, never edit main's
  file.

## The checks, in this order

1. `pnpm install --frozen-lockfile` when the lock changed. Where commands run
   boxed in, Electron's own download fails and an install left unfinished
   makes every later `pnpm run` install again and take Electron's `dist`
   away: finish the install where the network is whole, then `node
   install.js` in `node_modules/electron`.
2. `quick-checks`: the three type-checks, styles, encoding, and
   `typecheck:platform`, which reads tracked files only: stage first, and
   name each new single-platform native folder in its list.
3. `pnpm build:native-dsp`, then the native tests. Then the branch's own
   record of its racks, which the three receipt tests read
   (`dspMusicReferenceAudit`, `dspFactoryRackAudit`, `dspPopDeEsser`): the
   receipts are main's and name main's sources, and this tree has the
   platform's files beside them, so they fail at every refresh until
   `node node_modules/ts-node/dist/bin.js .erb/scripts/record-platform-processing.ts`
   has run the racks on this build (ten minutes) and written
   `docs/dsp/platform-processing.json`. It writes nothing unless they pass;
   never write that file by hand, and never render the receipts here.
4. The guards and the platform's suites by path (`run-jest`). A test of
   main's that reads the host's platform gets its platform named in it.
5. The app started and looked at (`look-at-ui`). A file main reads once at
   start (the looks that come with the app) needs a restart to show.

Write what came, what was adapted and what is open at the end of the
platform's status document (`docs/macos-status.md`).
