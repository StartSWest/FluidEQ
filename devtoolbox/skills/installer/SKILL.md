---
name: installer
description: "Building a FluidEQ installer to test."
---

# Building an installer

Never in the checkout somebody runs `pnpm dev` from: `pnpm package` wipes
`release/app/dist` (every session's Jest needs it), rebuilds `native/.build`
while the dev app holds those executables open, and would ship whatever is
half-edited.

## A clean clone beside the checkout

```bash
MAIN=$(git worktree list --porcelain | sed -n '1s/^worktree //p'); P="$MAIN-build"
[ -e "$P" ] || git clone --no-hardlinks "$MAIN" "$P"
git -C "$P" fetch && git -C "$P" checkout --detach <sha>
[ -f "$MAIN/.env" ] && cp "$MAIN/.env" "$P/.env"       # without it the build has no accounts
mkdir -p "$P/vendor/equalizer-apo" && cp "$MAIN"/vendor/equalizer-apo/{equalizer-apo-setup.exe,version.txt} "$P/vendor/equalizer-apo/"
pnpm --dir "$P" install --frozen-lockfile --ignore-scripts --store-dir "$MAIN/.pnpm-store"
```

Use an existing clean clone if the machine has one. Then, from a shell that
first sets its own priority below normal (children inherit it, so audio stays
smooth), `pnpm package` in the clone (about 4 minutes cold). The installer lands
in `release\build\FluidEQ-Setup-<version>.exe`.

- **One packaging in a clone at a time, across all sessions.** Two at once
  spoiled both builds (one assembled the asar while the other rebuilt
  `release/app/dist`); the loud failure is the lucky case. Recovery: delete
  `release/app/dist` and `release/build`, repackage; leave `.env`,
  `vendor/equalizer-apo`, `node_modules` and `.erb/dll` alone.
- **Judge by the log and the artefacts**, not the exit code of
  `pnpm --dir … <script>` (it reported failure with no errors once). The log
  ends in "building block map"; type-check with
  `node node_modules/typescript/bin/tsc`.
- `pnpm package` runs `pnpm fetch-apo` first (downloads the pinned installer
  and checks its SHA-256; a mismatch is fatal on purpose) and builds with
  `--publish never`. Everything in `vendor/equalizer-apo` ships unless the
  `extraResources` entry filters it (`docs/rules/build-and-package.md`).
- A private `GIT_INDEX_FILE` set in one command must not leak into a later
  `git reset` in the same shell line.
- Never `Read` anything in `release/build/` or any `.exe`, `.dll`, `.asar`:
  `ls -la` for size and time, `(Get-Item <path>).VersionInfo` for the version.

## What it must and must not sign

A build without a certificate is unsigned and that is fine for testing.
Official releases are signed and published by the maintainer. The gates to
leave standing: every FluidEQ program and the engine DLL signed, the setup
helper's DLL digests taken from the SIGNED DLL, and never anything under
`equalizer-apo\` (somebody else's installer) nor the Microsoft runtimes. A new
production dependency is added to the licence list
(`pnpm licenses:notices --check`).

## Before calling it good

Walk the path a user takes on a real installed build: a fresh install, and an
update over the previous version with its engine update prompt. On somebody's
own PC that is theirs to run: hand them the installer.
