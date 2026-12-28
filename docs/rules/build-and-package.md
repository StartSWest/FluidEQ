# Builds, Jest, Equalizer APO, the installer and what GitHub checks

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Jest will not start without a build.** `setupFiles` runs
  `check-build-exists.ts`, which throws unless `dist` holds both bundles. Tests
  pass locally only because a build is always lying around, so any new CI job
  must run `pnpm build` before `pnpm test` — GitHub's first build
  from an empty checkout failed on this.

- **Everything in `vendor/equalizer-apo` ships unless filtered.** The
  `extraResources` entry names its files explicitly for a reason: the APO
  source archive lives in that directory and rode along once, adding 38MB to
  every user's installer. It belongs in the release, not in the app.

## Equalizer APO is bundled

`pnpm package` runs `pnpm fetch-apo` first, which downloads the pinned
installer into `vendor/` (gitignored) and verifies its SHA-256. A checksum
mismatch is fatal on purpose — an installer we cannot identify is not one to
run on somebody's machine. Bumping the version in
`.erb/scripts/fetch-equalizer-apo.ts` means the hash and the byte count move
with it, and so does the source archive published with the next release.

`assets/nsis/installer.nsh` holds the two macros electron-builder inserts:

- `customInstall` runs **after** the app files are extracted, so
  `$INSTDIR\resources\equalizer-apo\` already exists by then.
- `customUnInstall` runs **before** anything is deleted, and must stay wrapped
  in `${IfNot} ${isUpdated}` — an update runs the old uninstaller first, and
  asking whether to tear out the audio engine mid-update is both alarming and
  wrong.

APO's installer is run visibly and unmodified. Do not add silent flags: it
attaches to individual audio endpoints and its Device Selector is where the
user says which, so a silent install attaches to nothing and the equaliser
looks broken.

APO is now one of two engines, so setup asks first: an nsDialogs page declared
at file scope in `installer.nsh` — **not** through `customPageAfterChangeDir`,
which electron-builder only reaches from the assisted installer and this
one-click build never includes — offers the FluidEQ Audio Processing Engine or
Equalizer APO, and writes the answer to `audio-engine.json` in the installed
app's data folder for it to read at startup. It is skipped, leaving both engines
untouched, under `${Silent}`, under `${isUpdated}`, and whenever that file
already exists.

**The installed app's data folder is `%APPDATA%\fluideq-app`, not
`%APPDATA%\FluidEQ`** — that one is `pnpm dev`'s. Electron names it after
`release/app/package.json`, which has a `name` and no `productName`. Setup used
to write the choice into `FluidEQ`, so the installed app never saw it: pick the
FluidEQ Engine on a machine with Equalizer APO, and the engine got installed
while the app came up on APO. `installer.nsh` now builds every path from
`FLUIDEQ_DATA` (`$APPDATA\${APP_PACKAGE_NAME}`), and `installerPaths.test.ts`
fails if a path is spelled by hand or the package grows a `productName`. And
if the choice is ever missing while the engine is installed, the app picks the
FluidEQ Engine rather than APO (`migrateAudioEnginePreference`).
`customUnInstall` removes our engine first and without asking — it is ours, and
`FluidEQ-Engine-Setup.exe uninstall` puts every output's effect list back — and
only then asks the "Also uninstall Equalizer APO?" question, and only when APO
is actually installed.

Two things about that macro are easy to get wrong and were:

- **What says the engine is installed is the installed DLL, not the helper.**
  `FluidEQ-Engine-Setup.exe` ships in every build, so gating on it raised a
  consent prompt on every uninstall — Equalizer APO users included — and then
  told them to hand-run the removal of something they never had. The gate is
  `$PROGRAMFILES64\FluidEQ Engine\FluidEQ-Engine.dll` (where `install_dir()`
  puts it), and the helper is checked as well only because it is what does the
  removing.
- **A `MessageBox` in the uninstaller must not carry `/SD`.** electron-builder's
  `un.onInit` runs `SetSilent silent` right after its own "are you sure" box, so
  every ordinary one-click uninstall is silent by the time `customUnInstall`
  runs, and NSIS answers a `/SD` box with its default instead of showing it.
  `/SD IDNO` therefore meant the APO question was asked of nobody, always
  answered No. The cost of dropping it is that a real `/S` uninstall now stops
  on the box.

Both helper runs go through `${StdUtils.ExecShellWaitEx}` and
`${StdUtils.WaitForProcEx}` rather than `ExecShellWait`, which reports only
through the error flag and cannot tell a helper that ran and failed from one
that never started. The exit codes are the helper's own — 0 done, 1 bad command
line, 2 consent declined, 3 ran and failed — and every run writes
`FluidEQ Engine setup exited with code N` to the install log. `StdUtils.nsh` is
included by electron-builder's shared header ahead of `installer.nsh`, so it is
available in both the installer and the uninstaller pass; the plug-in hard-codes
`SW_SHOWNORMAL`, which needs the helper to be a windowed-subsystem executable —
one with no window ever shows nothing, rather than the console flash an
earlier build had.

The installer translations live in `assets/nsis/engine-strings.nsh`, pulled in with
`!include /CHARSET=UTF8`. That is load-bearing: electron-builder passes
`-INPUTCHARSET UTF8` for the main script only, so a BOM-less include is read
in the machine's ANSI code page and every non-ASCII character arrives mangled.
A BOM would also fix it and `pnpm typecheck:encoding` rejects one.

## What GitHub checks, and when

**The code is checked at each release and never on a schedule** (Ivan,
2026-12-28). A weekly build from an empty checkout ran from 2026-08-05 until
that day; they had it removed because the code changes all week and a red mark
in the middle of the work says nothing. Do not put it, or any other scheduled
check of the code, back.

`test.yml` starts in three ways, and an ordinary push to main is none of them:

- by hand: `gh workflow run test.yml --ref main`;
- when a version is marked: a tag that starts with `v`, as `v3.2.0`;
- on every pull request.

It publishes nothing, and no other workflow answers to a tag. So a release
starts its checks itself and reads them before anything is published:

1. Push the final code to main. Nothing starts.
2. `gh workflow run test.yml --ref main`, then
   `gh run list --workflow test.yml --event workflow_dispatch --limit 1 --json databaseId,headSha,status,conclusion`:
   `headSha` has to be the release's commit. It takes about an hour and a half
   (`gh run watch <databaseId> --exit-status`).
3. Green: the tag, and then the release. The tag starts the same checks once
   more on the same commit, and nobody waits for those. Red: mend it, push and
   go back to 2; no tag was spent on it.

Never read the tag's own run as the gate of a release made in the same step:
the 3.1.0 was published 42 seconds after its tag, and that run ended an hour
and three quarters later.

What has to be run on this PC before a release, because `test.yml` does not have
it: `pnpm lint`, `pnpm typecheck:e2e`, the whole of `pnpm test:native-dsp`
(`test.yml` runs `test:music` and two of the native tests) and the installer.

## The default theme in a build

- **A build has no default theme unless `assets/looks/` holds it.** The looks
  that come with the app (`src/main/plus/bundledLooks.ts`) are git-ignored,
  so a fresh checkout has none, and every new platform starts from one. The
  app then opens in the plain look and says nothing: Linux's 3.0 and then the
  Mac's were both about to be built that way (Ivan, 2026-12-20: "get it so it
  ships with the app I had to do same in linux"). Keep these:
  - **The file is the one pinned there**, by name, pack id and the SHA-256 of
    its exact bytes; anything else is refused when the app reads it. Never
    change or loosen a pin to make a file pass: a new version of a look is a
    new hash on main, for every platform at once.
  - **Where it comes from.** The checkout the Windows installer is built
    from has it. On a computer where a signed-in member wears the look, the
    app's own kept copy is the same file byte for byte (`look-store.json`,
    the pack's `text`; measured on Blued Steel, version 7): read it through
    the app's own safe storage, under the development app's name, and write
    it only when its hash is the pinned one.
  - **`extraResources` carries `./assets/**` on every platform**, so the file
    in place is all a package needs. The development window asks for these
    looks once, so it shows one placed while it runs only after a restart.
  - **A release script checks every pin before it builds**, as the Mac's
    does: present, and the pinned bytes, or nothing is built.
