# Each feature: where to start reading

Paths checked on 2026-12-10. A missing one moved: `git log
--follow -- <old path>` finds where. Search narrowly from these starting points
instead of sweeping the tree.

| Feature | Window (src/renderer) | Main (src/main) | Shared (src/common) | Native |
|---|---|---|---|---|
| EQ page, bands, layers, Tone, cuts | `eq/` (`EqPageView.tsx`, `useTone.ts`, `toneCuts.ts`) | `flush.ts` (writes every layer), `deviceProfiles.ts`, `ipc/layers.ts`, `ipc/preamp.ts`, `ipc/trebleDesign.ts` | `eqMode.ts`, `eqCuts.ts`, `tone.ts`, `filterDesign.ts`, `correctionRange.ts` | `system-apo/` (the engine reads the files) |
| Graph, analyser, curves | `graph/` (`FrequencyResponseChart.tsx`, `LiveOutputCurve.tsx`, `EqCurveChart.tsx`) | | `graphAnalysis.ts`, `graphStyles.ts` | |
| DSP rack and presets | `dsp/` (`DspPanel.tsx`) | `ipc/dspHost.ts`, `outputSplit.ts` | `dsp/` (`presets.ts`, `chain.ts`, `presetCurve.ts`, `footstepsWire.ts`, `roomPresets.ts`) | `dsp-core/` (stages), `system-apo/` (engine side) |
| Room | `dsp/` (Room card and bar) | `ipc/dspHost.ts` (head files) | `dsp/roomPresets.ts` | `dsp-core/src/room*.cpp` |
| Game filter, gaming | `games/` | `gameWatch.ts`, `gameSound.ts`, `ipc/games.ts` | `gaming.ts`, `games.ts`, `gamingShare/` | `dsp-core/src/footsteps*.cpp` |
| Engine setup, health, updates | `components/` engine notices | `engineSetup.ts`, `engineHealth.ts`, `engineUpdate.ts`, `automaticSetup.ts`, `engineOwnerPipe.ts`, `engineQuitReset.ts` | `engineHealth.ts`, `engineReport.ts`, `outputConfigFiles.ts` | `system-apo/` (DLL, `setup/` helper) |
| Equalizer APO | | `equalizerApoSetup.ts`, `apo*.ts`, `apoSwitchOff.ts` | `apoConfig.ts`, `apoText.ts` | |
| Outputs, mic | `mic/`, `components/` output card | `micFacts.ts`, `ipc/micSound.ts`, `ipc/windowsAudio.ts` | `micFacts.ts`, `mic/` | `output-watch/`, `volume-watch/` |
| Library, player (amp), Up Next | `library/` (`LibraryWorkspace.tsx`), `player/`, `audio/` | `library/`, `dspHost/` (Library host supervisor), `ipc/library*.ts` | `library/` | `dsp-host/` |
| Karaoke | `karaoke/` (`KaraokeWorkspace.tsx`) | `karaoke*.ts`, `ipc/karaoke.ts` | `karaoke/` | |
| Smart EQ, Auto EQ | `SmartEqEngine.tsx`, `eq/autoEq/` | `ipc/smartEqStep.ts` | | |
| Tune with AI (sound chat) | `soundChat/` | `soundChat/` | `soundChat/` | |
| Standard looks, look picker | `graph/LookPicker*.tsx`, `graph/lookStills/` | | `graphStyles.ts`, `lookSettings.ts`, `customLooks.ts` | |
| Scenes on the graph, 3D worlds | `graph/GraphScene.tsx`, `graph/world/` | `ipc/sceneStore.ts`, `ipc/scenePacks.ts`, `ipc/sceneBuilds.ts` | `sceneWorld.ts`, `memberSceneRules.ts`, `graphScenes.ts`, `sceneVersionNote.ts` | |
| Scenes tab, gallery, Plus | `plus/` | `plus/`, `ipc/plus*.ts` | | |
| Studio, its chat | `studio/` | `studioChat/`, `studioAgent/`, `ipc/studio*.ts` | | |
| Account, sign-in | `account/` | `account/`, `ipc/account.ts` | `accountRules.ts` | |
| Lighting | `lighting/` | `lighting/`, `ipc/lighting.ts` | `lighting/` | `lighting-host/` |
| Shared Audio | `remoteAudio/` | `shareAudio/`, `ipc/remoteAudio*.ts` | | `remote-audio-capture/`, `remote-audio-playback/` |
| Forum | `forum/` | `forum/`, `ipc/forum.ts` | `forum/` | |
| Help | `help/` (`HelpGuide.tsx`, `live/helpLiveFigures.tsx`) | | `helpChapters/`, `helpCallouts.ts`, `helpCalloutGeometry.ts` | |
| What's New | `components/featureTour/` (`FeatureTour.tsx`, `release*.tsx`) | | `featureTour.ts`, `i18n/<locale>/tour*.ts` | |
| Bug reports | `components/` bug report dialog | `bugReportFacts.ts`, `bugReportMark.ts` | `bugReport.ts`, `engineReport.ts` | |
| FluidWallpapers pointers | `fluidWallpapers/` | `fluidWallpapers/` | `fluidWallpapers.ts` | |
| Window, title bar, panes | `shell/`, `App.tsx` | `mainWindow.ts`, `ipc/window.ts` | | |
| Processes viewer | | `ipc/processes.ts` | | `process-meter/` |
