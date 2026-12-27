/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { ErrorCode, ErrorDescription } from 'common/errors';
import { useKaraokeBackgroundChoice } from './karaoke/karaokeWorkspacePrefs';
import usePerformanceContext from './utils/performanceContext';
import KaraokeSceneAppearanceControls from './karaoke/KaraokeSceneAppearanceControls';
import useMediaQuery from './utils/useMediaQuery';
import {
  slideSoundPane,
  subscribeSoundPaneRequests,
  useSoundPaneFolded,
  useSoundPaneSlide,
} from './utils/soundPane';
import GameSound from './games/GameSound';
import SceneDownloadsPausedNotice from './plus/SceneDownloadsPausedNotice';
import RackFollowsEngine from './dsp/RackFollowsEngine';
// The Store's rack skin worn from the first frame, for an account that has it.
import './store/wornLooks';
// And the drawings its sliders, its wave and its left column come with.
import './store/wornDrawings';
// The theme FluidEQ opens wearing, put on once (`defaultTheme.ts`).
import './store/defaultTheme';
import SoundChatResponder from './soundChat/SoundChatResponder';
import RecordPresetsFollow from './dsp/RecordPresetsFollow';
import SmartEqRunner from './soundChat/SmartEqRunner';
import useMainEditorWhile from './utils/useMainEditorWhile';
import PresetToneFeed from './dsp/PresetToneFeed';
import PresetEditLive from './eq/ownPresets/PresetEditLive';
import PresetDraftKeeper from './eq/ownPresets/PresetDraftKeeper';
import GamingProfileEditGuard from './games/GamingProfileEditGuard';
import './styles/App.scss';
import './styles/DevicePlate.scss';
// After the shell's own sheets and the plate: a worn theme's side columns win their ties.
import './styles/ThemeSides.scss';
// The frame a worn theme gives the window: three panes between two rails.
import './styles/ThemeFrame.scss';
import './styles/ThemeScrollCorners.scss';
// What floats wears the frame too (`ThemeFloats.scss`); listed in
// `cascade.ts` with the theme sheets.
import './styles/ThemeFloats.scss';
import './styles/ThemeSurfaceInk.scss';
// After App.scss: these are the accents in their rainbow form, and they have to
// win against the cyan ones they replace without reaching for `!important`.
import './styles/Rainbow.scss';
// Last of all: the finish of the window with no theme on, over the rest.
import './styles/PlainFinish.scss';
import SmartEqEngine from './SmartEqEngine';
import SmartHeadroomEngine from './SmartHeadroomEngine';
import showGalleryGraph from './plus/showGalleryGraph';
import { subscribeGraphShowRequests } from './plus/graphShowRequest';
import usePlusTabOpensApp from './player/usePlusTabOpensApp';
import useStudioAgent from './studio/useStudioAgent';
import { ChatPanesReport } from './studio/chat/chatPanes';
import { watchStudioChat } from './studio/chat/studioChatStore';
import { watchStudioMakers } from './studio/chat/studioMakersStore';
import DynamicLightingLoop from './lighting/DynamicLightingLoop';
import HeardSongNames from './graph/HeardSongNames';
import { GenreNotesHost } from './dsp/GenreNotesDialog';
import CoinCelebration from './plus/CoinCelebration';
import { FluidEqProvider, useFluidEqShell } from './utils/FluidEqContext';
import SideBar from './SideBar';
import {
  exitGraphFullScreen,
  useGraphFullScreen,
  useGraphView,
} from './utils/graphStyle';
import { useSystemMediaSource } from './audio/useSystemMediaSource';
import SongEqSessionHost from './audio/SongEqSessionHost';
import useCaptureBridge from './audio/useCaptureBridge';
import usePageMark from './utils/usePageMark';
import { useNoticeClaim } from './utils/noticeTurn';
import { shortWindowPaneKey, belowGraphPaneKey } from './utils/paneSizes';
import useWorkspaceAxis from './utils/workspaceAxis';
import FrequencyResponseChart from './graph/FrequencyResponseChart';
import GraphCard from './graph/GraphCard';
import { showOnGraphCard } from './graph/graphCardTab';
import eqReachesSound from './utils/eqReachesSound';
import useWindowFloor from './utils/windowFloor';
import useWindowSizing from './shell/windowSizing';
import { type TEngineState } from './components/ActionsMenu';
import type { IHelpHandlers } from './help/helpMenuActions';
import MiniPlayer from './player/MiniPlayer';
import { useWindowMode } from './player/windowModeStore';
import PresetLinkReceiver from './eq/ownPresets/share/PresetLinkReceiver';
import GamingLinkReceiver from './games/people/GamingLinkReceiver';
import { applyThemeScope } from './utils/theme';
import {
  applyBackdropVeilScope,
  useBackdropVeilOnRoot,
} from './utils/backdropVeil';
import { applySceneDaylightScope } from './utils/sceneDaylightSetting';
import { useScenePanelsOnRoot } from './utils/scenePanels';
import useReportWornLooks from './store/wornLooksReport';
import { applyKnobDesignScope } from './utils/knobDesign';
import { applySliderHandleScope } from './utils/sliderHandle';
import { applySliderSizeScope } from './utils/sliderSize';
import { I18nProvider, useTranslation } from './utils/I18nContext';
import {
  LiveAudioProvider,
  useLiveAudioControl,
} from './audio/LiveAudioContext';
import RemoteAudioProvider from './remoteAudio/RemoteAudioContext';
import EuphoriaGlow from './components/EuphoriaGlow';
import SceneAmbient from './ambient/SceneAmbient';
import SceneColumnLayer from './graph/SceneColumnLayer';
import GraphScene from './graph/GraphScene';
import SceneTint from './components/SceneTint';
import RainbowSource from './components/RainbowSource';
import TaskbarIconSource from './components/TaskbarIconSource';
import { importConvolutionFile, importEqFile } from './utils/equalizerApi';
import { AudioEngineContext } from './utils/audioEngineContext';
import { startScenePrebuild } from './graph/scenePrebuild';
import { engineDisplayName } from './utils/audioEngineApi';
import {
  SHORT_WINDOW_QUERY,
  SOUND_PANE_DRAWER_QUERY,
} from './shell/workspaceGroups';
import {
  GraphPaneSplitter,
  MiddleContent,
  useGraphPaneResize,
} from './shell/ShellPanes';
import useWorkspaceNavigation from './shell/useWorkspaceNavigation';
import useShellEngine from './shell/useShellEngine';
import useShellFullScreen from './shell/useShellFullScreen';
import usePlayerMounts from './shell/usePlayerMounts';
import useTabGraph from './shell/useTabGraph';
import TrayMenuLink from './shell/TrayMenuLink';
import WindowHolds from './shell/WindowHolds';
import OutOfSightRule from './shell/OutOfSightRule';
import useSectionRuleFade from './shell/useSectionRuleFade';
import useShellDialogs from './shell/useShellDialogs';
import useShellPageRequests from './shell/useShellPageRequests';
import AppTitlebar from './shell/AppTitlebar';
import SoundPanel from './shell/SoundPanel';
import WindowDrawing from './shell/WindowDrawing';
import WorkspacePages, { EqGroupPills } from './shell/WorkspacePages';
import WorkspacePlayers from './shell/WorkspacePlayers';
import ShellDialogs from './shell/ShellDialogs';
import { NoticeDock, NoticeDockProvider } from './components/NoticeDock';
import {
  CaptureFailedNotice,
  RestartRecommendedNotice,
} from './shell/ShellNotices';

const AppContent = () => {
  const {
    isLoading,
    globalError,
    isBlockingError,
    isEngineUsable,
    isGraphViewOn,
    refreshState,
    setGlobalError,
  } = useFluidEqShell();
  const { t } = useTranslation();

  // The sound panel drawer, meaningful only under the three-column breakpoint
  // and over a full-screen picture, where the panel opens over the page.
  const [rightPaneOpen, setRightPaneOpen] = useState(false);
  // Docked beside the page, folded to its rail or not: the member's choice,
  // and the Studio's while its bench is on screen (`soundPane.ts`).
  const isSoundPaneFolded = useSoundPaneFolded();
  const isSoundPaneDrawer = useMediaQuery(SOUND_PANE_DRAWER_QUERY);
  // The same, for the panel that becomes a drawer at the top of the window.
  const [topPaneOpen, setTopPaneOpen] = useState(false);
  const {
    activeWorkspaceTab,
    selectTopWorkspaceTab,
    preloadTabOnApproach,
    preloadEqPillOnApproach,
    lastEqTab,
  } = useWorkspaceNavigation();
  // Set from inside the graph pane; changing workspace pages leaves either
  // large graph mode first. The backdrop now follows playback rather than the
  // selected tab, so carrying expanded/fullscreen through a navigation makes
  // the tab press appear to do nothing.
  const isGraphFullScreen = useGraphFullScreen();
  const graphView = useGraphView();
  // The window as the compact player (`MiniPlayer`), and the way back from
  // it onto one of the pages: the page is chosen while the app is still put
  // away, so it comes back already showing it.
  const { mode: windowMode } = useWindowMode();

  const { showsGraph, setActiveTabGraphVisibility, showGraphOn } = useTabGraph({
    activeWorkspaceTab,
    graphView,
    isGraphViewOn,
  });

  // Every page the rest of the window asks for, and the amp's way back onto
  // one: from the amp, the page loaded, chosen, and the app back on it.
  const openPageFromPlayer = useShellPageRequests({
    windowMode,
    selectTopWorkspaceTab,
    lastEqTab,
    showGraphOn,
    activeWorkspaceTab,
  });
  usePerformanceContext(activeWorkspaceTab, windowMode);
  /**
   * THE AMP'S QUEUE DECK NEEDS THE LIBRARY'S PLAYER, whether or not anything
   * is playing (Ivan, 2026-09-22: "drag and drop into the up next doesn't
   * work, the app needs to enable that feature"). The deck lists that player's
   * queue and hands it the music dropped on it, and with the providers put
   * away — as they are off-tab once silent and no longer the last thing
   * played, and as they
   * have never been on a fresh launch — the deck had nothing to list and a
   * drop went nowhere, silently. So while the window is the amp, the Library
   * counts as opened and as active below: its queue is the amp's Up next
   * (`PlayerQueue`), and its count names that tab.
   */
  const playerWantsLibrary = windowMode === 'player';
  /**
   * THE AMP KEEPS ITS OWN THEME (Ivan, 2026-09-22). The full app can be Dark
   * while the amp is Light: the two are never on screen at once, so there is
   * one theme on the window at a time and a choice remembered for each mode.
   * Transparency, the EQ sliders' handle, the dials' look and a scene's own
   * time of day are kept the same way: one control remembered twice
   * (`backdropVeil.ts`, `sliderHandle.ts`, `knobDesign.ts`,
   * `sceneDaylightSetting.ts`).
   *
   * Applied from here rather than from the mode store itself, which is where
   * it belongs by subject and cannot go by construction: that module is
   * imported by half the player, and importing the theme from it closed a
   * cycle that took the window down with a TDZ error on `useWindowMode`. App
   * is the top of the tree and imports both already.
   */
  useEffect(() => {
    const scope = windowMode === 'player' ? 'player' : 'app';
    applyThemeScope(scope);
    applyBackdropVeilScope(scope);
    applySliderHandleScope(scope);
    applySliderSizeScope(scope);
    applyKnobDesignScope(scope);
    applySceneDaylightScope(scope);
  }, [windowMode]);
  // The amp's Transparency on the root, for its glass (`_miniPlayerShell`).
  useBackdropVeilOnRoot();
  // How much of a Plus scene comes through the EQ page's panels.
  useScenePanelsOnRoot();
  // What the window wears, for the signed-in member's record on the server.
  useReportWornLooks();
  /**
   * What is taken down, and what only sleeps, while the window is the amp.
   *
   * The app behind the amp was only `display: none` (`_miniPlayerShell.scss`),
   * so every page, the graph and the panels kept their effects, their frame
   * loops and their store subscriptions running for a window nobody could
   * see. Then all of it slept under `<Activity mode="hidden">`: effects off,
   * but every node, every canvas, every theme device and every piece of
   * state kept for as long as the amp was up, so the compact player weighed
   * what the whole app does.
   *
   * Taken down, and built again on the way back: the pages and the graph.
   * A tab switch already takes each of them down and builds it again, so
   * each shows everything it has in the frame it is built in, and nothing
   * is lost with one that changing tab would not lose. They are built while
   * the window is still out of sight for the switch: main's answer is
   * published, the page renders the full app at once, and the window is
   * shown only once that has been drawn at its new size (`setWindowMode`).
   *
   * Still asleep, with what they hold: the side panel's cards (`behindAmp`).
   * They are built once, when the app opens, and each reads what it shows
   * from main AFTER it is built (the outputs, their profiles, the preset
   * list), so built again they would come back empty and fill a moment
   * later, in sight. They are a few rows of text: nothing worth that.
   *
   * What has to keep going for the amp stays awake: see the markup below
   * for each one and why.
   */
  const isAmp = windowMode === 'player';
  const behindAmp = isAmp ? 'hidden' : 'visible';
  // The amp's faders, game mode and preset pick edit whatever output is
  // being edited, and the notice that says which is not there behind it:
  // entering the amp ends a second output's edit (`useMainEditorWhile`).
  useMainEditorWhile(isAmp);
  // Entering the amp and leaving it move the live capture's owners in one
  // commit: the pages go and let go and the amp takes hold, or the other
  // way round. Without a bridge the capture closed and reopened in between.
  useCaptureBridge(windowMode);

  const engine = useShellEngine();
  const { engineStatus, engineTrouble, isEngineOnOutput } = engine;
  // The EQ pages lock on all three ways a band cannot be heard, not only the
  // two the context knows about. See `eqReachesSound.ts`.
  const isEqReachingSound = eqReachesSound(isEngineUsable, isEngineOnOutput);

  const karaokeBackground = useKaraokeBackgroundChoice();

  // Where something just put on the graph is seen: the graph's card, where it
  // is open under this page (Ivan, 2026-12-25: "if graph is open it shows,
  // otherwise it jumps to main"), and the EQ page's graph where it is not.
  const showGraph = useCallback(
    () =>
      showGalleryGraph(() => {
        if (!showOnGraphCard('graph')) {
          showGraphOn('eq');
          selectTopWorkspaceTab('eq');
        }
      }),
    [showGraphOn, selectTopWorkspaceTab],
  );
  // The announcement of new scenes plays its first one there
  // (`SceneAnnouncementDialog`), as the gallery's own button does.
  useEffect(() => subscribeGraphShowRequests(showGraph), [showGraph]);

  usePlusTabOpensApp(isAmp, openPageFromPlayer);

  /**
   * The EQ page puts its graph ABOVE the page (layout A, the open floor,
   * Ivan 2026-09-25): the section pills and the Bands title row on top, the
   * graph under them, then the bands across the page (`bandPlacement.ts`).
   * Only while there is a graph beside the page to put there; off, or
   * filling the column, the page keeps its pills and its title as it always
   * has.
   *
   * Every other page keeps its graph underneath, the EQ group's other pills
   * included (Ivan, 2026-09-29: "only the one on the EQ page goes on top, the
   * rest always opens at the bottom"): there the graph is a monitor of what
   * the page is doing, not the instrument the page is edited on.
   */
  /**
   * Expanded, on a page with no picture of its own, is the same column with
   * the page folded away: the head stays, the graph keeps its card — rounded,
   * and floating under the Backdrop — and takes the height the page gave up
   * (Ivan, 2026-10-18: "they need to be just expanding the graph and hiding
   * the eq ... on backdrop mode ... keeping the floating look"). It used to be
   * the overlay everywhere: a square sheet lifted over the whole column, head
   * included. The overlay stays for full screen and for the picture-led pages
   * — Media, Library, Karaoke — where the graph is drawn over the video, the
   * record or the lyrics, and seeing them through it is the point.
   */
  const isGraphOverlay = isGraphFullScreen;
  const isGraphFirst =
    activeWorkspaceTab === 'eq' && showsGraph && !isGraphOverlay;
  const { isRuleLeaving, isRuleArriving } = useSectionRuleFade(
    activeWorkspaceTab,
    isGraphFirst,
  );
  const eqGroupPills = (
    <EqGroupPills
      activeTab={activeWorkspaceTab}
      onSelect={selectTopWorkspaceTab}
      isEngineOnOutput={isEngineOnOutput}
      isPartlyOff={engineTrouble?.kind === 'problems'}
    />
  );
  // The player bar's deck stands under this column's middle.
  const [centerColumn, setCenterColumn] = useState<HTMLDivElement | null>(null);
  useWorkspaceAxis(centerColumn);

  /**
   * FULL SCREEN IS FULL SCREEN, ON EVERY TAB INCLUDING THE MAKER.
   *
   * This briefly refused to go full screen at all while the editor was open,
   * which is the wrong half of the choice: the graph stayed docked under the
   * Maker as a half-empty pane taking a third of the window, which is worse
   * than either answer. What is special about the editor is not whether the
   * graph may fill the screen — it is whether the graph is drawn *through*,
   * with the surface behind it left visible.
   *
   * That overlay belongs to the two picture-led tabs, the Karaoke player and
   * Media, where a translucent graph over a video or a lyric stage is a second
   * view of the same thing. Over an editor it is two interfaces fighting for
   * the same pixels. So the overlay is scoped in GraphTheme.scss to exclude a
   * Maker, and full screen here stays exactly what it is everywhere else.
   */
  // The picture behind an expanded graph follows the thing making the sound,
  // never the tab selected above it. This lets a Karaoke song stay a Karaoke
  // stage while Library or Media is selected, and lets a web player stay live
  // under the graph while EQ is open. `system` never claims this store, so an
  // external browser, Spotify or another application deliberately gets the
  // quiet graph-only surface.
  const isGraphBackdropMode = isGraphOverlay && showsGraph;
  const mounts = usePlayerMounts({
    activeWorkspaceTab,
    isGraphBackdropMode,
    playerWantsLibrary,
    selectTopWorkspaceTab,
  });

  const dialogs = useShellDialogs(selectTopWorkspaceTab);
  // The member's own AI asking to see the scene it is writing: answered for
  // the life of the window, whatever page is showing.
  useStudioAgent();
  // Every scene's chat heard from the start too: a reply ending, a card
  // waiting or an artwork to pack on a scene the member has not opened yet.
  useEffect(watchStudioChat, []);
  // And Higgsfield as each chat's turn reports it, so Accounts is never behind.
  useEffect(watchStudioMakers, []);
  useEffect(() => {
    // A scene has to be compiled on the machine that plays it, so it is
    // compiled the moment it arrives rather than the first time somebody
    // watches it: measured at eleven seconds for one of the big ones, which
    // was eleven seconds of a still picture in the window.
    return startScenePrebuild();
  }, []);
  // What the rest of the machine is playing, on the bar when this app has
  // nothing of its own there. Mounted at the root because it is nobody's tab:
  // the sound is Spotify's or a browser's, and the curve on screen is shaping
  // it just the same.
  useSystemMediaSource();

  // What Help's entries open: its own menu's, and the actions menu's while
  // the titlebar has no room for Help's button.
  const helpHandlers: IHelpHandlers = {
    onTour: () => dialogs.openFeatureTour('sound'),
    onReleaseNotes: () => dialogs.setWhatsNewScope('all'),
    onTroubleshoot: () => dialogs.setShowTroubleshooter(true),
    onReport: () => dialogs.setShowBugReport(true),
    onForum: () => selectTopWorkspaceTab('forum'),
    onSupport: () => dialogs.setShowSupportDialog(true),
    onAbout: () => dialogs.setShowAbout(true),
  };

  const fullScreen = useShellFullScreen({
    activeWorkspaceTab,
    showsGraph,
    graphView,
    setActiveTabGraphVisibility,
    isFilmBehindGraph:
      mounts.showsMediaGraphBackdrop || mounts.showsLibraryGraphBackdrop,
  });
  const {
    mediaFullScreenOwner,
    isMediaFullScreen,
    isGraphAppFullScreen,
    isAppFullScreen,
    hasFullScreenTopBar,
  } = fullScreen;
  usePageMark(activeWorkspaceTab);

  // Karaoke has one fullscreen layout. Entering it from the graph changes only
  // whether the graph is drawn over that layout; it does not create a second
  // set of stage offsets, playlist sizing or chord positions.
  const isKaraokeGraphFullScreen =
    mounts.showsKaraokeGraphBackdrop && graphView === 'fullscreen';
  // Owner-scoped, not merely "some surface is full screen": between the tab
  // changing and the effect releasing the window there is one render in which
  // the outgoing owner is still recorded, and these classes must not dress
  // the incoming tab in the outgoing tab's full-screen layout.
  const isMediaSurfaceFullScreen =
    mediaFullScreenOwner === activeWorkspaceTab || isKaraokeGraphFullScreen;
  const isKaraokeSurfaceFullScreen =
    (activeWorkspaceTab === 'karaoke' && mediaFullScreenOwner === 'karaoke') ||
    isKaraokeGraphFullScreen;

  // Where the sound panel opens over the page rather than standing beside it,
  // its button opens the drawer; beside the page it folds the column.
  const isSoundPaneOverPage =
    isSoundPaneDrawer || isGraphAppFullScreen || isMediaFullScreen;
  const isSoundDrawerOpen = isSoundPaneOverPage && rightPaneOpen;
  // NO SIDE PANELS OVER A FULL-SCREEN PICTURE (Ivan, 2026-11-16: "remove
  // the side panels coming out in full screen"): only the header, from the
  // top edge, and the transport, from the bottom (`idleChrome`). Whatever was
  // open as a drawer is put away on the way in and on the way out, or it came
  // back as the narrow layout's drawer with its backdrop over the page.
  const isAnyFullScreen = isGraphAppFullScreen || isMediaFullScreen;
  const [wasAnyFullScreen, setWasAnyFullScreen] = useState(isAnyFullScreen);
  if (wasAnyFullScreen !== isAnyFullScreen) {
    setWasAnyFullScreen(isAnyFullScreen);
    setTopPaneOpen(false);
    setRightPaneOpen(false);
  } else if (isAnyFullScreen && (topPaneOpen || rightPaneOpen)) {
    // Nor opened while there, by a key on a hidden opener or a panel left
    // open from before this rule.
    setTopPaneOpen(false);
    setRightPaneOpen(false);
  }
  const isSoundPaneShown = isSoundPaneOverPage
    ? rightPaneOpen
    : !isSoundPaneFolded;
  // Put on screen for what stands in it (`requestSoundPane`): the EQ mode
  // card pinned into it, revealed with the panel folded or shut.
  const showSoundPane = useEffectEvent(() => {
    if (isSoundPaneOverPage) {
      setRightPaneOpen(true);
    } else {
      slideSoundPane(false);
    }
  });
  useEffect(() => subscribeSoundPaneRequests(() => showSoundPane()), []);
  // The panel slides on the compositor; the page is laid out once per fold
  // (`useSoundPaneSlide`). Beside the page the column is its rail from the
  // start of a fold, and until an unfold's slide has finished — the panel
  // covers the difference either way.
  const soundPanelRef = useRef<HTMLDivElement>(null);
  const isSoundPaneSliding = useSoundPaneSlide(
    soundPanelRef,
    isSoundPaneShown,
    isSoundPaneOverPage,
  );
  const isSoundColumnNarrow =
    isSoundPaneFolded || (isSoundPaneSliding && !isSoundPaneOverPage);
  // Which split the divider moves: the tab's own; on a short window and a
  // page other than the EQ's, that window's (`shortWindowPaneKey`); and on an
  // EQ page with its graph above it, the one below the graph
  // (`belowGraphPaneKey`), which is a different pane from the one the tab's
  // own share was chosen for.
  const isShortWindow = useMediaQuery(SHORT_WINDOW_QUERY);
  let paneKey: string = activeWorkspaceTab;
  if (isGraphFirst) {
    paneKey = belowGraphPaneKey(activeWorkspaceTab);
  } else if (isShortWindow && activeWorkspaceTab !== 'eq') {
    paneKey = shortWindowPaneKey(activeWorkspaceTab);
  }
  // A graph under its page dragged to the column's foot is put away, as its
  // switch puts it away (`useGraphPaneResize`).
  const foldGraph = useCallback(
    () => setActiveTabGraphVisibility(false),
    [setActiveTabGraphVisibility],
  );
  const resize = useGraphPaneResize(paneKey, isGraphFirst, foldGraph);

  // The live capture's own failure, read once and reported once.
  //
  // It used to be printed inline in two places at the same time — a bare
  // sentence in the graph legend AND another in the waveform meter — so the
  // same fault appeared twice, in the two panes it had just emptied, in a
  // typeface meant for labels. It is a fault, so it now reads like the other
  // faults do.
  const { error: captureError, retry: retryCapture } = useLiveAudioControl();
  const [isCaptureNoticeHidden, setIsCaptureNoticeHidden] = useState(false);
  // A new failure is worth showing again even if the last one was dismissed.
  useEffect(() => setIsCaptureNoticeHidden(false), [captureError]);

  /**
   * Import an EQ or an impulse response the user already has.
   *
   * The file picker lives in the main process, so this is one call that either
   * comes back with a description of what was applied, an empty string because
   * the dialog was cancelled, or an error naming what was wrong with the file.
   * Nothing is applied halfway: the state only changes if the parse succeeded.
   */
  const runImport = async (importer: () => Promise<string>) => {
    try {
      const summary = await importer();
      if (!summary) {
        return;
      }
      dialogs.setImportNotice(summary);
      await refreshState();
    } catch (e) {
      setGlobalError(e as ErrorDescription);
    }
  };

  // The restart and capture notices below hold the corner notices back
  // while they are up (`noticeTurn.ts`).
  useNoticeClaim(
    'audioRestart',
    !engine.suppressAudioNotices &&
      (engine.showAudioRestartRecommendation ||
        (Boolean(captureError) && !isCaptureNoticeHidden)),
  );
  // What the window shows before the page has painted and inside the strip a
  // resize opens — the app's own floor rather than a pane of bare glass.
  useWindowFloor();
  // And while a hand sizes the window, the page scaled to it at every step.
  useWindowSizing();

  // No engine chosen yet. Its own name because it is answered by a dialog
  // rather than by the red banner every other blocking failure raises.
  const isEngineUnchosen =
    isBlockingError && globalError?.code === ErrorCode.AUDIO_ENGINE_NOT_CHOSEN;

  // The light the titlebar carries, and the one on the engine card the menu
  // opens onto. It used to go red only on a blocking failure — an engine that
  // is missing or a config that cannot be read — so an output Windows has
  // never once loaded the engine on left it green, beside a title saying the
  // audio engine was connected, while nothing at all was being processed.
  // Whatever the window knows is wrong on the output being listened to turns
  // it red now, which is the same answer the side bar's switch gives.
  let engineState: TEngineState = 'ready';
  if (
    isBlockingError ||
    engineTrouble !== undefined ||
    isEngineOnOutput === false
  ) {
    engineState = 'failing';
  } else if (isLoading) {
    engineState = 'checking';
  }

  return (
    <AudioEngineContext.Provider value={engineStatus?.engine ?? null}>
      {/* What a worn theme draws behind the whole window; nothing without one,
          and nothing behind the compact player, which draws its own. */}
      {!isAmp && <WindowDrawing />}
      <AppTitlebar
        tabs={{
          activeTab: activeWorkspaceTab,
          lastEqTab,
          onSelect: selectTopWorkspaceTab,
          onApproach: preloadTabOnApproach,
        }}
        isChromeHidden={fullScreen.isChromeHidden}
        hasContributed={dialogs.hasContributed}
        onOpenSupport={() => dialogs.setShowSupportDialog(true)}
        actions={{
          engineState,
          // Undefined until main answers, and while no engine has been
          // chosen — the menu then shows the status alone rather than
          // guessing at an engine.
          engineName: engineStatus?.engine
            ? engineDisplayName(engineStatus.engine, t)
            : undefined,
          engineVersion:
            engine.runningEngine === 'fluid'
              ? engineStatus?.fluid.dllVersion
              : undefined,
          onFix: () => {
            // The pill is the only thing left on screen saying something is
            // wrong once its card has been put away with "Not now", so it
            // has to be the way back to the card that says why and offers
            // the repair. It used to re-check the prerequisites only, which
            // on the commonest trouble — part of the engine failing to
            // start — did nothing anybody could see.
            engine.handleAskAboutEngine();
            dialogs.bumpPrereqNonce();
          },
          onOpenEngine: engine.handleOpenEngineDialog,
          onTroubleshoot: () => dialogs.setShowTroubleshooter(true),
          onRestartAudio: engine.handleRestartWindowsAudio,
          onImportEq: () => runImport(importEqFile),
          onImportImpulse: () => runImport(importConvolutionFile),
          onProcesses: () => dialogs.setShowProcessesDialog(true),
          onSupport: () => dialogs.setShowSupportDialog(true),
        }}
        help={helpHandlers}
        isForumOpen={activeWorkspaceTab === 'forum'}
        showsGraph={showsGraph}
        isWindowFilled={fullScreen.isWindowFilled}
        isAppFullScreen={isAppFullScreen}
        onLeaveFullScreen={fullScreen.leaveFullScreen}
        onToggleMaximize={fullScreen.toggleMaximizeWindow}
      />
      <main
        className={`app-workspace${
          isGraphAppFullScreen || isMediaFullScreen ? ' is-app-full' : ''
        }${
          (isGraphAppFullScreen || isMediaFullScreen) && hasFullScreenTopBar
            ? ' has-top-bar'
            : ''
        }${isMediaSurfaceFullScreen ? ' is-media-full' : ''}${
          isKaraokeSurfaceFullScreen ? ' is-karaoke-full' : ''
        }${isKaraokeGraphFullScreen ? ' has-karaoke-graph' : ''}${
          isSoundPaneFolded ? ' is-sound-pane-folded' : ''
        }${isSoundColumnNarrow ? ' is-sound-pane-narrow' : ''}`}
      >
        {engine.showAudioRestartRecommendation &&
          !engine.suppressAudioNotices && (
            <RestartRecommendedNotice
              onDismiss={engine.dismissAudioRestartRecommendation}
              onRestart={engine.handleRestartWindowsAudio}
            />
          )}
        {captureError &&
          !isCaptureNoticeHidden &&
          !engine.suppressAudioNotices && (
            <CaptureFailedNotice
              onHide={() => setIsCaptureNoticeHidden(true)}
              onRetry={retryCapture}
            />
          )}
        {/* Below the two-column breakpoint this panel is a drawer that slides
            in from the left edge, summoned by the tab below and dismissed by
            its own backdrop. (The sound panel on the other edge keeps a rail
            instead, its button at the top.) Above that width the tab and the
            backdrop are display:none and the class does nothing. */}
        <button
          type="button"
          className={`side-bar-toggle${topPaneOpen ? ' is-open' : ''}`}
          aria-expanded={topPaneOpen}
          aria-label={t('app.soundPanel')}
          title={t('app.soundPanel')}
          onClick={() => setTopPaneOpen((open) => !open)}
        >
          {/* The sound panel's own drawing turned round (`SoundPanel`):
              one control on either side, its arrow turning with the panel. */}
          <svg
            className="drawer-tab__glyph"
            viewBox="0 0 16 16"
            aria-hidden="true"
            focusable="false"
          >
            <rect x="2" y="2.5" width="12" height="11" rx="1.6" />
            <path d="M6 2.5v11" />
            <path className="drawer-tab__arrow" d="M8.6 6.2 10.4 8l-1.8 1.8" />
          </svg>
        </button>
        <SideBar
          showGraphToggle
          isGraphVisible={showsGraph}
          isOpen={topPaneOpen}
          isEngineOnOutput={isEngineOnOutput}
          onAskAboutEngine={engine.handleAskAboutEngine}
          onGraphVisibilityChange={setActiveTabGraphVisibility}
        />

        <div
          ref={setCenterColumn}
          className={`center-workspace${
            isGraphOverlay && showsGraph && !isMediaFullScreen
              ? ' is-graph-full'
              : ''
          }${
            resize.isResizingPanes ? ' is-resizing' : ''
          }${resize.isFoldingGraph ? ' is-graph-folding' : ''}${
            isGraphFirst ? ' is-graph-first' : ''
          }`}
          onDoubleClickCapture={(event) => {
            if (!isGraphAppFullScreen) {
              return;
            }
            const target = event.target as Element;
            if (
              target.closest(
                'button, input, select, textarea, a, [role="dialog"], [role="menu"], .graph-edit-point, .graph-width',
              )
            ) {
              return;
            }
            // Anywhere on the screen, not only on the drawing. Full screen is
            // watched like a video, and a double-click anywhere on a video
            // comes back from it — the plot's margins and the strip above it
            // too, where the plot's own double-click does not reach. Caught
            // here on the way down and stopped, so the plot's handler cannot
            // toggle the mode a second time.
            event.preventDefault();
            event.stopPropagation();
            exitGraphFullScreen();
          }}
        >
          {/* The EQ page's head, above its graph (`isGraphFirst`): the
              section pills; the page's own tools are in its tab row under
              the graph (`EqLayerTabs`). First in the column's DOM as well as on screen,
              so the keyboard reaches it before the page. The graph and the
              page are put in order by the stylesheet rather than by moving
              them here — reordering the page's element moves every panel kept
              alive in it, and a moved web view reloads. */}
          {/* Behind the head and the graph, for a Plus visualizer to run up
              to the top of the column (`SceneColumnLayer`). */}
          {isGraphFirst && showsGraph && <SceneColumnLayer />}
          {isGraphFirst && (
            // Dimmed with its page when the engine cannot hear it
            // (`GraphTheme.scss`), as the pills and the title were while
            // they stood inside the page.
            <div
              className={`center-head center-head--${activeWorkspaceTab}${
                !isEqReachingSound ? ' is-engine-disabled' : ''
              }${isRuleLeaving ? ' is-rule-leaving' : ''}`}
            >
              {eqGroupPills}
            </div>
          )}
          <MiddleContent
            paneKey={paneKey}
            isSized={showsGraph && !isGraphFullScreen}
          >
            {/* The six places are in the titlebar now, beside the meter —
                see `AppTitlebar`. */}
            <WorkspacePages
              activeTab={activeWorkspaceTab}
              isBehindAmp={isAmp}
              isEqReachingSound={isEqReachingSound}
              isGraphFirst={isGraphFirst}
              isRuleArriving={isRuleArriving}
              eqGroupPills={eqGroupPills}
              onEqPillApproach={preloadEqPillOnApproach}
              onOpenEngineDialog={engine.handleOpenEngineDialog}
              onSignIn={() => dialogs.setAccountDialogPage('home')}
              onShowGalleryGraph={showGraph}
            />
            <WorkspacePlayers
              activeTab={activeWorkspaceTab}
              isAmp={isAmp}
              isGraphBackdropMode={isGraphBackdropMode}
              mounts={mounts}
              fullScreen={fullScreen}
              isKaraokeSurfaceFullScreen={isKaraokeSurfaceFullScreen}
              isKaraokeGraphFullScreen={isKaraokeGraphFullScreen}
              onGoToTab={selectTopWorkspaceTab}
            />
            {/* Outside the tab switch for the same class of reason, and more
                strictly: this one renders nothing at all. It hosts both Smart
                EQ measurements, which used to live in the EQ panel above and so
                were torn down mid-capture whenever anybody looked at another
                tab. Mounted once and never unmounted, a continuous measurement
                keeps its evidence for as long as the window is open. */}
            <SmartEqEngine />
            {/* Headless, and mounted beside its sibling for the same reason:
                the measurement has to run wherever the user happens to be, not
                only where the response graph is. */}
            <SmartHeadroomEngine />
            {/* And the third, for the same reason spelled out again because it
                is the one that surprises: a game profile switches the sound
                while FluidEQ is BEHIND the game. On the Games page it would
                only ever work with the page open, which is the one moment
                nobody is playing. */}
            <GameSound />
            {/* A preset's rack across an engine switch, which is made in a
                dialog over whichever page is open. */}
            <RackFollowsEngine />
            {/* The window's half of Tune with AI's tools: a reply goes on
                  while the member is on another page. */}
            <SoundChatResponder />
            {/* A song's own preset arriving with its files
                  (`RecordPresetsFollow`). */}
            <RecordPresetsFollow />
            <SmartEqRunner />
            {/* And its curve, told to the rack's Maximizer from wherever the
                curve changes: a preset, its chip, the EQ mode menu. */}
            <PresetToneFeed />
            {/* A preset of the listener's own being edited, heard as it
                  is shaped, whichever page it is shaped on. */}
            <PresetEditLive />
            {/* And kept across closing the app, to come back as it was. */}
            <PresetDraftKeeper />
            {/* A Gaming profile's copy closed once its game is no longer
                  the sound on. */}
            <GamingProfileEditGuard />
            {/* A shared preset opened from fluideq.com, asked about over
                  whichever page is open. */}
            <PresetLinkReceiver />
            <GamingLinkReceiver />
          </MiddleContent>
          {/* One divider on every page, always at the seam between the graph
              and its page, above or below it. In full screen there is
              nothing beside the graph, so there is nothing to divide. */}
          {/* Taken down behind the amp, like the pages: hiding the graph on a
              tab already unmounts it, so its loops and its claim on the
              capture are known to stop and start cleanly. */}
          {!isAmp && (
            <>
              {showsGraph && !isGraphFullScreen && (
                <GraphPaneSplitter
                  paneKey={paneKey}
                  ariaLabel={t('graph.resize')}
                  foldHint={
                    resize.isFoldingGraph ? t('graph.foldHint') : undefined
                  }
                  onStart={resize.handleGraphResizeStart}
                  onDrag={resize.handleGraphResizeDrag}
                  onEnd={resize.handleGraphResizeEnd}
                />
              )}
              {/* Under a page the card has its tabs along its top, the graph
                first and then the EQ page's three (`GraphCard`; Ivan,
                2026-12-09); above the EQ page and in full screen it is the
                graph alone. */}
              {showsGraph && (
                <GraphCard
                  underPage={
                    isGraphFirst || isGraphOverlay
                      ? undefined
                      : activeWorkspaceTab
                  }
                  renderChart={(head) => (
                    <FrequencyResponseChart
                      head={head}
                      isVisible
                      // The Library's picture as well as the Karaoke's: both stay under
                      // a scene, so both get the see-through and blur controls.
                      hasPlaybackBackdrop={
                        mounts.showsKaraokeGraphBackdrop ||
                        mounts.showsLibraryGraphBackdrop
                      }
                      backdropControls={
                        activeWorkspaceTab === 'karaoke' &&
                        karaokeBackground === 'graph' ? (
                          <KaraokeSceneAppearanceControls />
                        ) : undefined
                      }
                    />
                  )}
                />
              )}
              {/* The graph's Plus visualizer, beside the graph and not in it:
                on the plot, the EQ column or the Backdrop behind every page
                (`GraphScene`). Renders only its canvas, wherever that is. */}
              <GraphScene />
            </>
          )}
        </div>
        {/* One backdrop for both drawers, and pressing it shuts both. Two of
            them stacked, each closing only its own, meant a press outside
            with both open closed whichever happened to be on top and left
            the other standing. */}
        {/* None over a full-screen picture (Ivan, 2026-11-16: "when the
            side panes come out don't block the UI or put a dark shutter"). */}
        {(isSoundDrawerOpen || topPaneOpen) && !isAnyFullScreen && (
          <button
            type="button"
            className="drawer-backdrop"
            aria-label={t('app.dismiss')}
            onClick={() => {
              setRightPaneOpen(false);
              setTopPaneOpen(false);
            }}
          />
        )}
        <SoundPanel
          panelRef={soundPanelRef}
          isDrawerOpen={isSoundDrawerOpen}
          isShown={isSoundPaneShown}
          isSliding={isSoundPaneSliding}
          onToggle={() =>
            isSoundPaneOverPage
              ? setRightPaneOpen((open) => !open)
              : slideSoundPane(!isSoundPaneFolded)
          }
          behindAmp={behindAmp}
          engine={engineStatus?.engine ?? null}
          isNoticeHidden={engine.suppressAudioNotices}
          onConfigureApo={engine.handleConfigureEqualizerApo}
          onAttachFluidEngine={engine.handleAttachFluidEngine}
        />
        <ShellDialogs
          dialogs={dialogs}
          engine={engine}
          isNewsObscured={isSoundPaneOverPage && isSoundPaneShown}
          isEngineUnchosen={isEngineUnchosen}
          isSupportNoteHeld={
            activeWorkspaceTab === 'karaoke' ||
            activeWorkspaceTab === 'video' ||
            isAppFullScreen
          }
          selectTopWorkspaceTab={selectTopWorkspaceTab}
          activeWorkspaceTab={activeWorkspaceTab}
        />
        {/* The tray menu's other half: what it shows of this window, and
            what is pressed there. Renders nothing. */}
        <TrayMenuLink />
        {/* The server's daily download allowance, said in words wherever the
            download was asked from (server 0117). Nothing until then. */}
        <SceneDownloadsPausedNotice />
        {/* The notices' stack, bottom right, standing on the sound panel's
            foot while that is on screen so fluideq.com stays in view. */}
        <NoticeDock />
        {/* Drawn at the foot of the document, over the app it puts away. */}
        {windowMode === 'player' && (
          <MiniPlayer
            onOpenPage={openPageFromPlayer}
            hasContributed={dialogs.hasContributed}
          />
        )}
        {/* The Smart EQ song-memory recorder, for the life of the window: a
            recording must not end because somebody switched tabs. A
            component, so that the Smart layer's steps redraw nothing else
            (`SongEqSessionHost`); last, so its effects still run after every
            other part of the window's, as they did as this root's own hook. */}
        <SongEqSessionHost />
      </main>
    </AudioEngineContext.Provider>
  );
};

export default function App() {
  return (
    // Outermost: every other provider can surface a message, and all of them
    // are below this one so they can be translated.
    <I18nProvider>
      <FluidEqProvider>
        <LiveAudioProvider>
          <RemoteAudioProvider>
            {/* Mounted here rather than inside the support dialog, because the
                run outlives that dialog being closed and the celebration is
                meant to reach the whole window. It renders nothing; it puts the
                streak on the document root where every stylesheet can see it. */}
            <EuphoriaGlow />
            {/* The window in the chosen Plus visualizer's colour, when that
                is switched on. Here for the same reason: the colour outlives
                the graph being on screen. Renders nothing. */}
            <SceneTint />
            {/* Rainbow mode's palette: Aurora, or the chosen Plus
                visualizer's colours. Renders nothing. */}
            <RainbowSource />
            {/* The taskbar button in the window's colours. Renders nothing. */}
            <TaskbarIconSource />
            {/* That visualizer's own elements — birds, petals, stars — faintly
                over the window in Ambient; nothing in the page otherwise. */}
            <SceneAmbient />
            {/* Dynamic lighting's loop: renders nothing, and lights nothing
                unless a Plus member switched it on. */}
            <DynamicLightingLoop />
            {/* Which song the players say is playing, so the songs kept for
                the member's AI are told apart. Renders nothing. */}
            <HeardSongNames />
            {/* A genre's notes, for the same reason: two of the places that
                open them are menus, which close when pressed. */}
            <GenreNotesHost />
            {/* A pack's payment confirmed: its coins over whatever is on
                screen, once, and gone. Renders nothing the rest of the time. */}
            <CoinCelebration />
            {/* Which chats' panes are up, for main to keep their Claude Code
                only while one is or works (`chatPanes.ts`). Renders nothing. */}
            <ChatPanesReport />
            {/* No router: the window has one page and moves between its
                places with state (`activeWorkspaceTab`). A MemoryRouter with
                a single route stood here, and its package shipped in the
                window's script for it. */}
            {/* Every notice that arrives on its own is drawn in one stack,
                whichever part of the window raises it (`NoticeDock`). */}
            <NoticeDockProvider>
              <AppContent />
            </NoticeDockProvider>
            {/* A video or a Karaoke song playing as the window is put away:
                kept, stopped, or asked about on the desktop, by its
                listener's choice (`common/outOfSight.ts`). Renders nothing;
                before the holds, which follow what it stops. */}
            <OutOfSightRule />
            {/* What the window is doing that only it can do, said to main:
                with none of it, a window put away lets its page go
                (`common/windowHold.ts`). Renders nothing; after everything
                else, so its first word comes once every hold is in. */}
            <WindowHolds />
          </RemoteAudioProvider>
        </LiveAudioProvider>
      </FluidEqProvider>
    </I18nProvider>
  );
}
