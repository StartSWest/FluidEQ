---
name: app-map
description: "Where each FluidEQ feature's code lives. Load before searching the code."
---

# Where things live in FluidEQ

An Electron app (official Electron 43, React renderer, TypeScript strict) that
drives two system audio engines on Windows: its own native FluidEQ Engine and
the bundled Equalizer APO. Main branch = the Windows app; `origin/macos` and
`origin/linux` merge it in. GPL-3.0. FluidWallpapers is a separate app with the
same Plus subscription; its code is not here.

`references/features.md` maps each feature to its folders and key files.

## The layers

| Folder | Files | What it holds |
|---|---|---|
| `src/main/` | ~630 | Electron main: windows, the engines (setup helper runs, config writing, health), IPC handlers in `src/main/ipc/*.ts` (one file per area, ~100), the Library's on-disk store and DSP host supervisor (`library/`, `dspHost/`), Studio chats (`studioChat/`, `studioAgent/`), Plus and account (`plus/`, `account/`, `memberScenes/`), lighting, forum, Shared Audio. Entry: `main.ts`. |
| `src/renderer/` | ~3,200 | The window: `App.tsx` (top of the tree), `shell/` (title bar, panes, dialogs, notices), `eq/` (the EQ page), `dsp/` (the rack's pages), `graph/` (the graph, looks, scenes on the graph, look picker), `studio/`, `plus/` (Scenes tab, gallery), `library/`, `karaoke/`, `player/` (the amp), `help/`, `components/` (shared controls, `featureTour/` = What's New), `styles/` (`_theme.scss`, `_constant.scss`), `utils/` (the `*Api.ts` request helpers). |
| `src/common/` | ~1,350 | Shared by both sides: `channels.ts` (every IPC channel name), `i18n/<locale>/` (12 languages, ~890 files), `dsp/` (presets, chain wire encoder, profiles), `helpChapters/`, scene contract and member-scene rules, engine status types. Main imports it with relative paths only. |
| `native/` | ~590 | CMake tree: `system-apo/` (the FluidEQ Engine DLL, its setup helper, their tests), `dsp-core/` (the DSP library both the engine and the host link), `dsp-host/` (the Library player's audio host), `remote-audio-*` (Shared Audio), `lighting-host/`, `*-watch/` and `process-meter/` helpers. Built by `.erb/scripts/build-native-dsp.ts` into `native/.build/`. |
| `.erb/` | | Build tooling: `configs/` (webpack, `public-env.ts`), `scripts/` (~80: native build, packaging, signing, receipts, checks, smoke tests, fixture generators), `mocks/` (Jest), `dll/` (generated preload and vendor bundles). |
| `devtoolbox/` | | This plugin: `skills/`, `hooks/` (the doorman and the guard). |
| `scripts/` | | Doc and still pipelines: `help-captures/`, `look-stills/`, `gallery-ground/`, `build-opra-database.ts`. |
| `src/__tests__/unit_tests/` | ~1,800 | Jest suites by side (`main/`, `renderer/`, `common/`, `dsp/`, top level). |
| `assets/` | | Shipped assets: `nsis/` (installer macros and strings), `room/heads/`, `studio/fluideq/skills/` (the in-app Studio agent's skills, not this plugin). |
| `docs/` | | `rules/` (the project rules by area; its README has the table), `dsp/` audit receipts, `help/` stills, the exported user guide, README pictures. |

## How the window talks to main

`src/main/preload.ts` exposes `src/main/api.ts` as `window.electron`
(contextBridge, frozen; typed by `src/renderer/preload.d.ts`). The renderer
calls through the helpers in `src/renderer/utils/` (`ipcRequest.ts` matches
replies by request id, `common/ipcRequestId.ts`; `equalizerApi.ts`,
`audioEngineApi.ts` and the other `*Api.ts`). Channel names are the
`ChannelEnum` in `src/common/channels.ts`; main registers handlers per area in
`src/main/ipc/`. Changing this path lands in phases (`edit-live`).

## How pnpm dev runs

`pnpm dev` (`.erb/scripts/dev.cjs`) starts three things: the renderer dev
server (webpack serve on :1212, hot reload), the preload webpack watch (writes
`.erb/dll/preload.js`), and main through electronmon + ts-node
(`dev-main.cjs`, transpile-only), restarted on saves to `src/main/**` and
`src/common/**` (the `electronmon.patterns` list in package.json). DevTools on
127.0.0.1:9222. Patched watchers (`patches/watchboy@0.4.3.patch`,
`patches/electronmon@2.0.4.patch`) keep main from running stale code after big
landings. Studio chats survive a main restart through a relay helper. Details
in `docs/rules/dev-runtime.md`. Never start it yourself; the user runs it.

## Where data lives

- Dev app data: `%APPDATA%\FluidEQ`. Installed app: `%APPDATA%\fluideq-app`
  (named after `release/app/package.json`'s `name`; the installer builds every
  path from it).
- The engine: DLL in `%ProgramFiles%\FluidEQ Engine\` (LOCAL SERVICE cannot read
  the user profile), configs and statuses under `%ProgramData%\FluidEQ\engine\`
  (`config\` is the one place users write; `engine.log`, `setup.log`,
  `status-{GUID}.json`).
- Equalizer APO's config folder when that engine is chosen.
- Studio projects: `Documents\FluidEQ Studio\FluidEQ - <scene>\`; never write
  there without reading and backing up first (`scenes-studio`).

## Package scripts worth knowing

`dev`; `build` (native + main + renderer); `build:native-dsp`;
`test:native-dsp`; `package` (fetches Equalizer APO, builds, electron-builder,
never publishes); `package:signed`, `package:bridge`; `typecheck`,
`typecheck:scripts`, `typecheck:styles`, `typecheck:encoding`; `lint`;
`docs:guide`, `docs:stills`, `docs:captures`, `stills:looks`;
`licenses:notices`; `fetch-apo`; `update-feed-key`. Run Jest by its entry
point, not `pnpm test` (`run-jest`). Never run `package`, `build` or the native
build in a checkout whose app is open (`installer`, `engine-build`).
