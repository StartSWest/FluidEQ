---
name: safe-delete
description: "Deleting a folder, worktree, copy or clone; cleaning up branches."
---

# Deleting without following links

On 2026-09-25 a `robocopy /MIR /XJ` purge of an old pnpm store followed the
store's link to the FluidEQ checkout and deleted its top-level files, all of
`.claude` (harnesses, worktrees) and, through a worktree's link, most of main's
`node_modules`. A pnpm store keeps links to every project that used it; a
worktree's `node_modules` is full of junctions. Any delete that follows one
deletes what is behind it, and `/XJ` did not stop robocopy.

## Never, on a worktree, store, export or clone

`git worktree remove` (fails half-way on long paths; archiving a desktop
session runs it with `--force` for you), `rm -rf`, `rd /s`,
`Remove-Item -Recurse`, `[IO.Directory]::Delete(path, $true)`,
`fs.rmSync(..., {recursive})`, `robocopy /MIR` or `/PURGE`. The plugin's guard
refuses most of these.

## The tool

```bash
S=<this skill's folder>/scripts
node $S/safe-delete.cjs <folder> --dry          # counts, and every link with where it points
node $S/safe-delete.cjs <folder> --links-only   # remove the links only (each as the link itself)
node $S/safe-delete.cjs <folder>                # remove links, walk again, refuse if one is left, delete
```

It accepts only a folder directly under a repository's `.claude/worktrees/`, or
one inside the scratch folder (`_claude-scratch` beside the main checkout, or
wherever `FLUIDEQ_SCRATCH` says). It refuses a drive root, any pnpm store and a
path that is itself a link (remove a lone junction with `cmd /c rmdir <link>`,
no `/s`). Read-only files are handled.

## Before deleting a copy: prove it holds nothing unique

```bash
node $S/copy-unique.cjs <copy> [--rev <sha>]                  # against the main checkout's HEAD
node $S/copy-unique.cjs <worktree> --against-dir <main checkout>   # also accepts the copied .claude
```

Exit 0 means nothing unique. Anything listed is somebody's work: land it, or
ask the user before deleting anything that is not yours or holds unique content.
A full checkout takes a minute or two to compare.

## Retiring a finished worktree

1. Its work has landed, and `copy-unique.cjs` shows nothing pending.
2. **Right before deleting it, look again at which conversations are open**,
   and leave the worktree alone if one works in it or is just starting.
   A clean, merged worktree with no session can be taken by a new one between
   the check and the delete: the desktop app reuses and creates worktree
   folders for new sessions. On 2026-12-20 that emptied two folders of
   sessions that had just started (one was restored from its own index).
   Check it per worktree, not once for a whole sweep.
3. `node $S/safe-delete.cjs <worktree> --dry`, then without `--dry`.
4. `git worktree prune` in the main checkout.
5. Delete the merged branch (`git branch -d`; `-D` only when `git cherry main <b>`
   marks every commit `-`, merged by patch). Never `macos`, `linux` or their
   side branches: those are the other platforms' apps.

A session the desktop app started in a worktree cannot delete its own folder
(its process sits in it): empty it, prune, and leave the empty folder to be
`rmdir`ed (no `/s`) once that session is closed. **Before archiving a session
that has a worktree, empty that worktree yourself first**: archiving runs
`git worktree remove --force` on it.

## Where copies go

Export copies, verification folders and their logs go in that one scratch
folder, on the same drive as the store so installs hard-link. Never the drive
root, never inside the repository. Delete each once its work has landed, and
say so. Never touch a pnpm store: other projects on the machine share it.

## If something was deleted anyway

Tracked files: `git checkout-index --prefix=<new temp folder>/` then rename into
place. The ignored `.claude` folder has no git copy: a harness dev server still
running serves its originals in inline source maps, and session transcripts
under `~/.claude/projects/` hold every file that was written, edited or read whole. An untracked
`.env` has no source at all. Tell the user at once.
