---
name: worktree
description: "Starting work in an isolated worktree, installs included."
---

# Starting work in a worktree

Whoever owns this checkout is usually running `pnpm dev` from it. A renderer
save there hot-reloads their window; a save under `src/main` or `src/common`
restarts main and cuts their audio for seconds; a half-made change is their
window going white. So every change is made in a worktree and arrives in one
piece.

## Make it

```bash
MAIN=$(git worktree list --porcelain | sed -n '1s/^worktree //p')   # the main checkout
git worktree list                         # never reuse a name; a new one per task
W="$MAIN/.claude/worktrees/<short-task-name>"
if [ -e "$W" ]; then echo "exists"; exit 1; fi
git -C "$MAIN" worktree add --detach "$W" HEAD     # or -b <branch> for a pull request
git -C "$W" rev-parse --show-toplevel HEAD         # confirm where you are before anything else
```

A session the desktop app started in a worktree already has one: check
`git rev-parse --show-toplevel` and use it.

## Decide whether it needs an install

Most work does not. A worktree under `.claude/worktrees/` resolves packages by
walking up to the main checkout's `node_modules`, so these work with no install
of its own:

- type-check: `node "$MAIN/node_modules/typescript/bin/tsc" --noEmit -p . --pretty false` from the worktree;
- Jest: the `run-jest` skill's `jest-config-for.cjs` writes a config that maps
  main's modules and drops the build check;
- ESLint: the `quick-checks` skill's `eslint-fast.cjs`, after copying
  `.erb/dll` (below).

Without an install the commit hook cannot run here: hand over a patch
(`git diff --binary`), or commit from a checkout that has one.

## When it does need one

Give it its OWN install that hard-links from main's store. Never a junction or
symlink to main's `node_modules`, in any folder (worktree, export, clone):

```bash
cd "$W"
pnpm install --frozen-lockfile --ignore-scripts --store-dir "$MAIN/.pnpm-store"
cp -r "$MAIN/.erb/dll" .erb/dll                 # ESLint's resolver runs postinstall without it
mkdir -p release/app && cp -r "$MAIN/release/app/dist" release/app/dist   # Jest's build check
```

`--ignore-scripts` because postinstall stamps Electron's own program, a hard
link into the store the running dev app also uses.

## Traps that cost a day each

- **Never `pnpm` anything inside a folder whose `node_modules` is a link into
  main's.** pnpm sees a different store (`storeDir: .pnpm-store` is relative,
  `confirmModulesPurge: false`), silently purges main's `node_modules` and
  relinks it through the folder. Happened from `pnpm build:native-dsp`, from
  ESLint, and from another assistant's worktree. If main is ever relinked:
  remove the junction with `cmd /c rmdir` (never Remove-Item), delete
  `node_modules/.modules.yaml` and `.pnpm-workspace-state-v1.json` in main, then
  `pnpm install --frozen-lockfile` in main once the app is closed.
- **`pnpm exec` in a worktree or export installed with `--store-dir` reinstalls
  it first** (1.3 GB, every postinstall, Electron included) and pulls modules
  out from under anything running there. Run tools by their own entry points
  (`node node_modules/<tool>/bin/...`) or these skills' scripts.
- **Never an install that purges while the app runs** (a hoist pattern,
  node-linker or store change): Windows cannot delete the running electron.exe
  and the purge stalls half-done. Check `tasklist /FI "IMAGENAME eq electron.exe"`
  (an elevated dev app is invisible to normal process listings).
- **Chain destructive git steps with `&&`, never `;` or a new line, and confirm
  `git rev-parse --show-toplevel` in the same chain.** A worktree removed under
  you turns `cd <gone> ; git reset --hard` into a reset of main. A heredoc
  breaks an `&&` chain exactly like `;`.
- The desktop app copies main's ignored `.claude` folder into every worktree it
  makes: Jest from a worktree also finds stale suites under that copy (ignore
  them), and a cleanup must prove it is only a copy (`safe-delete`,
  `copy-unique.cjs --against-dir`).

## When you are done

Hand the work over the way this checkout's owner lands things: their own
instructions first, otherwise a branch and a pull request (`CONTRIBUTING.md`).
Delete the worktree only with the `safe-delete` skill, after its work has
landed. Never `git worktree remove`: it fails half-way on long paths and
follows links.
