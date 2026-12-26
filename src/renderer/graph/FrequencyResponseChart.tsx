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

import type {
  PointerEvent as ReactPointerEvent,
  ReactNode,
  SyntheticEvent,
} from 'react';
import {
  IFilter,
  isBandEnabled,
  MAX_FREQUENCY,
  MAX_GAIN,
  MIN_FREQUENCY,
  MIN_GAIN,
  NO_GAIN_FILTER_TYPES,
  TApoLayer,
} from 'common/constants';
import { SelectionMode } from 'common/bandSelection';
import { getEqMode } from 'common/eqMode';
import { ErrorDescription } from 'common/errors';
import { GRAPH_PALETTES, GraphPalette } from 'common/graphStyles';
import { TranslationKey } from 'common/i18n';
import {
  CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Spinner from 'renderer/icons/Spinner';
import { isLockedLookId, isPremiumLookId } from 'common/scenePacks';
import { isMemberLookId } from 'common/memberScenes';
import { requestAccountPanel } from 'renderer/account/accountPanel';
import PaletteIcon from 'renderer/icons/PaletteIcon';
import {
  FilterActionEnum,
  useFluidEqContext,
} from 'renderer/utils/FluidEqContext';
import { useFluidEqSmartEq } from 'renderer/utils/fluidEqSmartEq';
import { setFrequency, setGain, setQuality } from 'renderer/utils/equalizerApi';
import { useCurrentEngine } from '../utils/audioEngineContext';
import {
  liveEnginePreamp,
  useEnginePreampAudible,
} from '../utils/enginePreamp';
import Chart, { ChartDimensions } from './Chart';
import {
  IChartPointData,
  IEditableChartPoint,
  ILiveCurveData,
} from './ChartController';
import { getLineGainAtFrequency } from './utils';
import bellGainAt from './bellDrag';
import qualityWheelEdits from './qualityWheel';
import { GRID_BOTTOM_MARGIN, plotTopMargin } from './plotMargins';
import useOptionsFoot from './useOptionsFoot';
import {
  useLiveAudioCapture,
  useLiveAudioControl,
  useLiveAudioFrameSelector,
} from '../audio/LiveAudioContext';
import { SILENT_WAVEFORM } from './liveSpectrumFrames';
import { getBandColor } from '../utils/bandColors';
import { useRainbowStops } from '../utils/rainbowPalette';
import {
  cycleGraphLook,
  cycleWaveOrientation,
  exitGraphFullScreen,
  getGraphView,
  setGraphWaveHeight,
  setGraphWavePosition,
  chooseGraphLook,
  showGraphWave,
  setGraphPalette,
  setGraphView,
  toggleGraphFullScreen,
  toggleGraphGrid,
  cycleGraphContents,
  setGraphContents,
  useGraphContents,
  useGraphFullScreen,
  useGraphGridHidden,
  useGraphWaveHidden,
  useHiddenCurves,
  useGraphModeAnnouncement,
  endGraphModeAnnouncement,
  useGraphEqQuiet,
  toggleGraphCurve,
  TGraphCurve,
  toggleGraphWave,
  useGraphWaveHeight,
  useGraphWavePosition,
  useWaveOrientation,
  useGraphView,
  useLiveOutputSolo,
  useGraphLook,
  useGraphPalette,
  useIsPaletteSelectable,
  useDrawnStyleLook,
  useSceneLook,
  useSelectedSceneLookId,
  useSelectedLookId,
} from '../utils/graphStyle';
import { useLookColouringAvailable } from '../utils/windowInk';
import {
  toggleGraphFullScreenTopBar,
  useGraphFullScreenTopBar,
} from '../utils/fullScreenPins';
import { InTitlebarView } from '../shell/titlebarViewSlot';
import { claimLookBarEditor, useLookBarEditorOwner } from './lookBar';
import { FullScreenKey, FullScreenPins } from '../widgets/FullScreenToggles';
import ViewBar from '../widgets/ViewBar';
import { setChromeHeld } from '../utils/idleChrome';
import useIsGraphChromeIdle from './graphChromeIdle';
import GraphOrnaments from '../ornaments/GraphOrnaments';
import GraphCornerLegend, { ICurveChip } from './GraphCornerLegend';
import viewAfterPlotDoubleClick from './plotDoubleClick';
import {
  MAX_OVERLAY_BLUR,
  MIN_OVERLAY_OPACITY,
  setOverlayBlur,
  setOverlayOpacity,
  useOverlayBlur,
  setGraphSceneBlur,
  useOverlayOpacity,
} from '../utils/graphOverlay';
import {
  areLayoutsHeld,
  releaseSheet,
  stretchSheet,
  useOnLayoutsLetGo,
} from '../utils/layoutHold';
import useMomentaryHold from '../utils/useMomentaryHold';
import {
  clearListenerWave,
  setListenerWave,
  useListenerWave,
} from '../utils/sceneWaveStore';
import { useTranslation } from '../utils/I18nContext';
import FILTER_TYPE_NAME_KEYS from '../utils/filterTypeNames';
import { ROW_ORDER } from '../components/activeLayerList';
import {
  useGraphAutoCycle,
  useGraphAutoCycleSeconds,
} from '../utils/graphAutoCycle';
import { isGraphWaveDrawn } from './graphScenePlace';
import GraphUpdateNotice from './GraphUpdateNotice';
import LightingToggle from './LightingToggle';
import GraphViewMenu from './GraphViewMenu';
import SceneLookMenu from './SceneLookMenu';
import StyleLookMenu from './StyleLookMenu';
import useResponseCurves from './useResponseCurves';
import useBandWidthEdits from './useBandWidthEdits';
import shownCurves from './shownCurves';
import isOwnAnimationEnd from '../utils/ownAnimationEnd';
import GraphGallery from './GraphGallery';
import GraphLookChoices, { PALETTE_LABEL_KEYS } from './GraphLookChoices';
import EditLookKeyFace from './EditLookKeyFace';
import liveTraceCurves from './liveTraceCurves';
import { useWindowMode } from '../player/windowModeStore';
import { hasHeadphoneLayer } from '../../common/headphone';
import { hasSmartEqLayer } from '../../common/smartEq';
import { hasCustomFxCurve } from '../../common/customFx';
import { eqCutsHeard, hasEqCut } from '../../common/eqCuts';
import { hasTone } from '../../common/tone';
import { SUPPORTING_CURVE_OPACITY } from './buildChartData';
import { EQ_CURVE_ID, RIGHT_EAR_CURVE_ID } from './chartCurves';
import { GRAPH_EQ_DEVICE } from './graphEqState';
import { useWornDevice } from '../device/wornDevices';
import '../styles/MultiSelect.scss';
import '../styles/GraphTheme.scss';
import '../styles/EqChannels.scss';
import useLayerWake from '../eq/useLayerWake';
import shortcutLetter from '../utils/shortcutLetter';

/** A graph with no handles on it, the same list from one render to the next. */
const NO_POINTS: IEditableChartPoint[] = [];

type PendingPointEdit = Partial<
  Pick<IFilter, 'frequency' | 'gain' | 'quality'>
>;

/**
 * How present the layers under the response are.
 *
 * Voicing, driver compensation, a measured correction and the live output are
 * all context for reading the curve being edited, not the subject of the
 * graph. At full strength five curves of similar weight read as a tangle with
 * no obvious answer in it.
 */

/**
 * The keyframes that hold the look's name up, in GraphTheme.scss.
 *
 * The name used to come down on a two-second timer; it comes down when this
 * animation ends, and the stylesheet is the one place its length is written.
 */
const LOOK_ANNOUNCEMENT_HOLD = 'graph-look-announcement-hold';

/**
 * The look's name, shown for a moment whenever it changes.
 *
 * The same idea as the titlebar wave's: the form is cycled by clicking the
 * plot and by two arrows that carry no label, so without this the only way
 * to know which of the fifty-seven you just landed on is to open the picker
 * and read it — by which point you are no longer looking at the drawing.
 *
 * Its own subscriber, so a name that is absent almost all of the time does
 * not wake the chart to say so. Silent on mount: the look has not changed,
 * it is simply what was already there.
 */
const LookAnnouncement = () => {
  const { t } = useTranslation();
  const look = useGraphLook();
  const [shown, setShown] = useState('');
  const {
    ref: holderRef,
    isShown: isVisible,
    show,
    onAnimationEnd,
  } = useMomentaryHold<HTMLSpanElement>(LOOK_ANNOUNCEMENT_HOLD);
  const knownRef = useRef<string | null>(null);
  // A scene is named by its own loading and state, never by a look's name:
  // a scene selection carries no look of its own to announce.
  const sceneChosen = useSelectedSceneLookId() !== undefined;

  let name = '';
  if (!sceneChosen) {
    name = look.isCustom
      ? look.label
      : [
          t(`graph.styleName.${look.style}` as TranslationKey),
          look.palette === 'signal' ? '' : t(PALETTE_LABEL_KEYS[look.palette]),
        ]
          .filter(Boolean)
          .join(' · ');
  }

  useEffect(() => {
    if (knownRef.current === null) {
      knownRef.current = name;
      return undefined;
    }
    if (knownRef.current === name) {
      return undefined;
    }
    knownRef.current = name;
    if (!name) {
      return undefined;
    }
    // The name stays through the fade, or there would be nothing left to
    // fade away — clearing it when the hold ends cuts the fade at the
    // instant it starts.
    setShown(name);
    show();
    return undefined;
  }, [name, show]);

  return (
    <span
      ref={holderRef}
      className={`graph-look-announcement${isVisible ? ' is-visible' : ''}`}
      role="status"
      aria-hidden={!isVisible}
      onAnimationEnd={onAnimationEnd}
    >
      {shown}
    </span>
  );
};

/**
 * WHY TWO COMPONENTS IN THIS FILE DRAW ALMOST NOTHING.
 *
 * The analyser publishes about twenty-two times a second, and a component that
 * reads those frames re-renders every time one lands. This one used to: it took
 * the frame at the top and handed the points down to the canvas that draws them,
 * which meant fourteen hundred lines of chart — and every d3 axis, grid and
 * curve effect underneath it — running twenty-two times a second for as long as
 * music was playing. Measured, that was a leak of roughly twenty megabytes a
 * minute, in Blink's heaps rather than the JS one, which is what a d3 transition
 * rebuilt per frame looks like from the outside. It grew for as long as the
 * window stayed open, and hiding the wave did not stop it: the chart was
 * re-rendering for a drawing it was not even making.
 *
 * So the subscriptions moved down to the leaves that actually want a frame —
 * these two, the coverage overlay in `Chart`, and `LiveTraceCanvas`, which is
 * the only one that draws anything substantial and does it outside React
 * entirely. Each reads one field and renders one small thing or nothing at all.
 * What travels down the tree instead is what somebody chose: which look, which
 * way up, whether the wave is shown. That changes when a control is used, and
 * the chart re-renders then, which is exactly when it should.
 */

/**
 * The clip indication.
 *
 * Reads `isClipping` and only `isClipping` — a boolean that is true for a few
 * hundred milliseconds after the output rails and false the rest of the time,
 * so it renders when that turns and on no other frame.
 */
const LiveClipWarning = () => {
  const { t } = useTranslation();
  const isClipping = useLiveAudioFrameSelector((frame) => frame.isClipping);
  return isClipping ? (
    <span className="graph-clip-warning" role="status">
      {t('graph.clip')}
    </span>
  ) : null;
};

/**
 * Whether audio was playing recently enough to still count as playing.
 *
 * Silence empties the frame, and an empty frame brings the EQ curves back —
 * which is the right thing to do when the music has stopped and a blink when it
 * merely dipped. Tracks change, a stream buffers, a passage goes quiet for a
 * fifth of a second; every one of those flashed the whole EQ across the graph
 * and took it away again.
 *
 * So silence has to persist before it is believed. Coming back is immediate: the
 * moment there is a frame there is a trace, and delaying *that* would be a graph
 * that lags the music.
 *
 * Believed when the capture says the output has come to rest: the one frame it
 * publishes once the meters are down on the floor, `SILENT_WAVEFORM`, after
 * which it publishes nothing until sound returns. That is the output's own
 * account of having stopped, where the two-second timer this replaces was a
 * guess at how long a dip lasts, counted by a clock that knew nothing about
 * the music. A capture that has failed will send no such frame, so no capture
 * with its failure standing is believed as well — nothing is coming.
 *
 * Renders nothing and reports upward, because the answer is needed by the chart
 * — it decides whether the EQ curves are drawn — while the question can only be
 * answered by watching every frame. Mounted only in solo, which is the only mode
 * where the answer changes anything, and it reports `false` on the way out so
 * that a stale "yes" cannot outlive the subscription and leave the graph empty
 * the next time solo is switched on in a quiet room.
 */
const SilenceWatch = ({
  onChange,
}: {
  onChange: (hasRecentAudio: boolean) => void;
}) => {
  // Two answers read off every frame, rendering this only when one turns.
  const hasFrame = useLiveAudioFrameSelector(
    (frame) => frame.points.length > 0,
  );
  const waveformState = useLiveAudioFrameSelector(({ waveform }) => {
    if (waveform === SILENT_WAVEFORM) {
      return 'rest';
    }
    return waveform.length === 0 ? 'empty' : 'moving';
  });
  const { error } = useLiveAudioControl();
  const isAtRest =
    waveformState === 'rest' || (waveformState === 'empty' && error !== '');

  useEffect(() => {
    if (hasFrame) {
      onChange(true);
      return;
    }
    if (isAtRest) {
      onChange(false);
    }
  }, [hasFrame, isAtRest, onChange]);

  useEffect(() => () => onChange(false), [onChange]);

  return null;
};

// The look list is no longer a module constant: it now depends on the looks the
// user has saved, so it is built inside the component from `getSelectableLooks`
// and memoised on that list instead.
interface IFrequencyResponseChartProps {
  /** Controlled visibility for the active workspace tab. */
  isVisible?: boolean;
  /** The Karaoke stage remains behind the graph, including Plus looks. */
  hasPlaybackBackdrop?: boolean;
  backdropControls?: ReactNode;
  /**
   * The card's tab row under a page (`GraphCard`), across the card's top:
   * the plot and everything over it stand under it.
   */
  head?: ReactNode;
}

/**
 * What stood in front of the graph when an Escape went down, per key press.
 *
 * Outside the component because the listener that reads it can be a newer
 * one than the listener that wrote it: whatever Escape closed may re-render
 * the chart between the two, and the effect then subscribes afresh in the
 * middle of the same key press.
 */
const escapeInFront = new WeakMap<KeyboardEvent, 'menu' | 'dialog'>();

const FrequencyResponseChart = ({
  isVisible,
  hasPlaybackBackdrop = false,
  backdropControls,
  head,
}: IFrequencyResponseChartProps) => {
  const { t } = useTranslation();
  // The selection, not the resolved look: while the designer is open the chart
  // is drawing an unsaved draft whose id is in no list, and a picker handed
  // that id would show nothing.
  const selectedLookId = useSelectedLookId();
  // A Plus look or a member's scene: either has no tuning for the designer.
  const isPremiumSceneSelected =
    isPremiumLookId(selectedLookId) || isMemberLookId(selectedLookId);
  // A graph style with its own drawing has settings of its own too, and
  // nothing for the designer (`drawnStyles.ts`).
  const drawnStyle = useDrawnStyleLook();
  const hasOwnSettings = isPremiumSceneSelected || drawnStyle !== undefined;
  // The Plus visualizer actually on the plot, for the View menu's attack and
  // release: null while it falls back or the designer's draft is showing.
  const drawnScene = useSceneLook();
  // Read by the keyboard handler, which is not re-registered per scene.
  const hasDrawnSceneRef = useRef(false);
  hasDrawnSceneRef.current = Boolean(drawnScene);
  const graphPalette: GraphPalette = useGraphPalette();
  const isPaletteSelectable = useIsPaletteSelectable();
  const isColouringAvailable = useLookColouringAvailable();
  // Whether the designer is open: on the graph's bar (`StyleLookMenu`),
  // whose menu plays its own way out.
  const [isDesignerOpen, setIsDesignerWanted] = useState(false);
  const closeDesigner = useCallback(() => setIsDesignerWanted(false), []);

  // It takes the bar's editor side, which View shares (`lookBar.ts`): View
  // opening shuts it, as it shuts View.
  const openDesigner = useCallback(() => {
    claimLookBarEditor('style');
    setIsDesignerWanted(true);
  }, []);
  const lookBarEditor = useLookBarEditorOwner();
  if (
    isDesignerOpen &&
    lookBarEditor !== undefined &&
    lookBarEditor !== 'style'
  ) {
    setIsDesignerWanted(false);
  }

  // The standard editor rebases a selection onto 2D geometry. Keeping it open
  // on a Plus scene silently replaces that scene with a fallback draft. The
  // panel leaves the tree at once on the render condition below, so there is
  // no exit to wait for and it is dropped straight away.
  // A graph style pack has Edit look, edited over the pack on this computer
  // (`storeLookEdits.ts`; Ivan, 2026-12-14: "why I cannot edit graph styles
  // that comes with themes?").
  useEffect(() => {
    if (isPremiumSceneSelected) {
      setIsDesignerWanted(false);
    }
  }, [isPremiumSceneSelected]);

  // The toolbar stays while the designer is open — the panel was opened from
  // it, sits beside it, and every control in it is judged against the drawing
  // behind. Fading the strip out from under it takes the controls away at the
  // exact moment somebody has stopped moving the mouse to look at a change.
  useEffect(() => {
    setChromeHeld(isDesignerOpen);
    return () => setChromeHeld(false);
  }, [isDesignerOpen]);
  const isSolo = useLiveOutputSolo();
  const graphView = useGraphView();
  const isGridHidden = useGraphGridHidden();
  // While the window is the player this graph is behind it, unseen, and the
  // player's visualizer deck takes Ctrl+G for its own grid — in two columns
  // only, where there is a grid to see (`VisDeck`). Both toggling the one
  // switch would undo each other.
  const { mode: windowMode } = useWindowMode();
  const isPlayerWindowRef = useRef(windowMode === 'player');
  isPlayerWindowRef.current = windowMode === 'player';
  // Whether a Plus visualizer may be drawn on a layer of the window with this
  // plot as its frame — the EQ column's (`SceneColumnLayer`) — which is
  // where the plot
  // is one part of the window: as an overlay (full screen, or expanded over
  // a picture) the graph is the window already, and the player's window
  // shows its own deck, not this
  // graph. Where it goes is `graphScenePlace.ts`; only a scene draws on
  // either, and the 2D looks stay on their plot.
  const isCardInColumn = graphView === 'normal';
  const isPlotPartOfWindow = isCardInColumn && windowMode !== 'player';
  const isWaveHidden = useGraphWaveHidden();
  const hiddenCurves = useHiddenCurves();
  // Which of the five arrangements the switches add up to, so the View menu's
  // cycle row can name it instead of only offering to move on from it.
  const graphContents = useGraphContents();
  const isClean = graphContents === 'clean';
  const modeAnnouncement = useGraphModeAnnouncement();
  // The dots go with the line they draw. A handle you can drag over a curve
  // that is not on screen gives no feedback at all — the whole point of
  // dragging one is watching the response follow it.
  const isEqQuiet = useGraphEqQuiet();
  // The dots go when the curve does, and when it is drawn quietly: the reading
  // state is exactly the one where they are in the way, and a handle dragged
  // over a hairline gives nothing back.
  const areHandlesHidden = hiddenCurves.includes('eq') || isEqQuiet;

  // The wave the graph itself is set to, which is what everything that is
  // not a Plus scene is drawn with.
  const graphWaveHeight = useGraphWaveHeight();
  const graphWavePosition = useGraphWavePosition();
  const waveOrientation = useWaveOrientation();

  /**
   * The wave this picture is actually drawn with, and who decided it.
   *
   * A Plus scene is composed against a wave and now carries one, so it opens
   * on its author's rather than on whatever the graph was last left at. The
   * listener's own wins over that and is kept per scene; Restore gives the
   * author's back. A scene whose pack names no wave, and everything that is
   * not a scene at all, is drawn with the graph's own as before.
   */
  const sceneLookId = drawnScene?.lookId;
  const authoredWave = drawnScene?.wave;
  // Per mode, like the graph's own wave: the same scene is a band across a
  // card here and the whole glass in full screen, and one setting for both is
  // one that is wrong in one of them.
  const listenerWave = useListenerWave(
    authoredWave ? sceneLookId : undefined,
    graphView,
  );
  // The pane with nothing on it is a measurement and uses the whole plot,
  // whatever the big modes were left at — which is why the menu offers these
  // two rows there only while a visualizer is on the graph. The rule is here
  // rather than in the store because this is where both facts are: which view
  // this is, and whether a scene is being drawn.
  const isPlainPane = isCardInColumn && !drawnScene;
  const wave = authoredWave
    ? (listenerWave ?? authoredWave)
    : {
        height: isPlainPane ? 1 : graphWaveHeight,
        position: isPlainPane ? 0 : graphWavePosition,
      };
  const waveHeight = wave.height;
  const wavePosition = wave.position;
  const setWaveHeight = (height: number) => {
    if (authoredWave && sceneLookId) {
      setListenerWave(
        sceneLookId,
        graphView,
        { ...wave, height },
        authoredWave,
      );
      return;
    }
    setGraphWaveHeight(height);
  };
  const setWavePosition = (position: number) => {
    if (authoredWave && sceneLookId) {
      setListenerWave(
        sceneLookId,
        graphView,
        { ...wave, position },
        authoredWave,
      );
      return;
    }
    setGraphWavePosition(position);
  };

  /**
   * A locked row is not a selection. Choosing it asks for the Account panel,
   * where Plus is explained and bought, and the look on screen stays put —
   * the dropdown closes on its own and its trigger keeps showing the current
   * look, because a locked id never matches the selection.
   */
  const chooseLook = useCallback((lookId: string) => {
    if (isLockedLookId(lookId)) {
      requestAccountPanel();
      return;
    }
    chooseGraphLook(lookId);
  }, []);
  const isFullScreen = useGraphFullScreen();
  const isChromeIdle = useIsGraphChromeIdle();
  const hasTopBar = useGraphFullScreenTopBar();
  const overlayOpacity = useOverlayOpacity();
  const overlayBlur = useOverlayBlur();
  // Over a playback picture with the graph's own scene drawn on the card,
  // the Blur is the scene's (`setGraphSceneBlur`): the picture behind is
  // covered by it. Only where the menu offers the Blur at all.
  const blursScene =
    graphView !== 'normal' &&
    drawnScene !== null &&
    hasPlaybackBackdrop &&
    !backdropControls &&
    overlayBlur > 0;
  useEffect(() => {
    setGraphSceneBlur(blursScene ? overlayBlur : 0);
    return () => setGraphSceneBlur(0);
  }, [blursScene, overlayBlur]);
  const {
    filters,
    isGraphViewOn: isGlobalGraphViewOn,
    isEngineUsable,
    isLoading,
    globalError,
    isAutoPreAmpOn,
    isEqDoubleOn,
    eqMode,
    eqCuts,

    convolution,
    preAmp: configuredPreAmp,
    setGlobalError,
    setPreAmp,
    dispatchFilter,
    selectedFilterIds,
    setSelectedFilterIds,
    nextFilterSelection,
    hoveredFilterId,
    setHoveredFilterId,
    voicing,
    driver,
    headphone,
    tone,
    bypassed,
    customFx,
  } = useFluidEqContext();
  const smartEq = useFluidEqSmartEq();
  const { wake: wakeEq } = useLayerWake('eq');
  const currentEngine = useCurrentEngine();
  // Under the FluidEQ Engine's automatic preamp the gain is live and moves at
  // display rate on loud passages, so it never enters this component's state:
  // the curves are built without it and `Chart` moves the output curve by it
  // (`liveEnginePreamp`). All this tree hears is whether it is non-zero.
  const isPreampLive = currentEngine === 'fluid' && isAutoPreAmpOn;
  const isLivePreampAudible = useEnginePreampAudible();
  const hasPreAmp = isPreampLive
    ? isLivePreampAudible
    : Math.abs(configuredPreAmp) > 0.01;
  const isGraphViewOn = isVisible ?? isGlobalGraphViewOn;
  // Clean takes the drawing off the paper, not the paper: the grid stays
  // unless the user has hidden it themselves. It used to go with the
  // curves, and a card with nothing on it at all read as the graph having
  // failed rather than as a stage.
  const isDisplayedGridHidden = isGridHidden;
  const canEditEqCurve =
    !isClean && !isSolo && isEngineUsable && !areHandlesHidden;
  // The worn sliders' own line and nodes, wherever the graph has its handles
  // up: read quietly, solo or hidden, the EQ's line is a thin one of the
  // graph's or none. A node is the band's slider in another place, and has
  // always taken its shape (`data-slider-handle`).
  const eqDevice = useWornDevice(
    'sliders',
    canEditEqCurve ? GRAPH_EQ_DEVICE : undefined,
  );
  const [eqInk, setEqInk] = useState<string>();
  // The live output is the subject whenever no APO response can be heard. This
  // is the same presentation as Wave only, without overwriting the user's
  // remembered graph mode just because the engine was switched off briefly.
  const isLiveOutputForeground = isSolo || !isEngineUsable;
  // With no response to replace it, the wave is the graph. Force it on without
  // changing the stored switch, so the user's previous layout returns with APO.
  // The same rule decides whether its scene runs off the graph
  // (`GraphScene`), so the two cannot disagree.
  const isDisplayedWaveHidden = !isGraphWaveDrawn({
    isClean,
    isEngineUsable,
    isWaveHidden,
  });
  // Auto (scene switching) runs here, for as long as the graph is: its one
  // control is in the look picker's bar (`LookPickerAuto`), which writes the
  // interval and runs no cycle of its own. It rests while the designer edits
  // a look and while no wave is drawn to change.
  useGraphAutoCycle(
    useGraphAutoCycleSeconds(),
    isDisplayedWaveHidden || isDesignerOpen,
    selectedLookId,
  );
  // The live trace over the response curve is the plot's whole reason to be
  // reading frames, so the plot owns the capture for as long as it is drawn.
  useLiveAudioCapture(isGraphViewOn && !isClean);
  const isBypassed = (layer: TApoLayer) => bypassed.includes(layer);
  // A boolean rather than the two tests written out at each of the three places
  // that need them — the curve, its legend chip, and the sum they both feed.
  // Switched off, the impulse is not in the config and so is not on the plot,
  // which is the rule every other layer already followed.
  const hasConvolution =
    Boolean(convolution) && !bypassed.includes('convolution');

  /**
   * The curve switches the legend is currently offering, as data.
   *
   * One list, two renderings — inline along the strip, or stacked behind a
   * button when the strip is too narrow for them. Written out twice, the
   * conditions deciding which layers have a chip would be the thing that
   * drifted, and the narrow window is the one nobody is looking at while they
   * work.
   *
   * A chip is here only when its layer is in the Equalizer APO chain: a hidden
   * curve can always be brought back, and a bypassed one is gone from the
   * legend rather than sitting in it pretending it could be shown. Solo has no
   * curves at all, so it has no list.
   */
  const curveChips: ICurveChip[] = [];
  // With no usable APO engine none of these layers reaches the output. The
  // graph itself still has a live signal to show, so leave that graph fully
  // available and omit only the response curves that would claim to be heard.
  // Built in solo as well, so the View menu can still offer every curve
  // there (drawn as off); with no usable engine none is offered, since none
  // reaches the output.
  if (isEngineUsable) {
    if (hasConvolution) {
      curveChips.push({
        curve: 'convolution',
        label: t('graph.curve.convolution'),
      });
    }
    if (driver?.profileId && !isBypassed('driver')) {
      curveChips.push({ curve: 'driver', label: t('graph.curve.driver') });
    }
    if (hasHeadphoneLayer(headphone) && !isBypassed('headphone')) {
      curveChips.push({
        curve: 'headphone',
        label: t('graph.curve.headphone'),
      });
    }
    if (!isBypassed('eq')) {
      curveChips.push({ curve: 'eq', label: t('graph.curve.eq') });
    }
    if (hasTone(tone) && !isBypassed('tone')) {
      curveChips.push({ curve: 'tone', label: t('graph.curve.tone') });
    }
    if (voicing?.profileId && !isBypassed('voicing')) {
      curveChips.push({ curve: 'voicing', label: t('graph.curve.voicing') });
    }
    if (hasSmartEqLayer(smartEq) && !isBypassed('smart')) {
      curveChips.push({ curve: 'smart', label: t('graph.curve.smart') });
    }
    if (customFx && !isBypassed('custom') && hasCustomFxCurve(customFx)) {
      curveChips.push({ curve: 'custom', label: t('graph.curve.custom') });
    }
    // The output curve is drawn whenever there is more than one layer to add
    // up, switched on or not — see the note by `hasExtraLayers` — so its chip
    // follows that rule rather than the others, or the line would be on the
    // plot with nothing naming it.
    if (
      (getEqMode({ eqMode, isEqDoubleOn }) !== 'normal' && !isEqQuiet) ||
      convolution ||
      hasPreAmp ||
      voicing?.profileId ||
      driver?.profileId ||
      hasHeadphoneLayer(headphone) ||
      hasSmartEqLayer(smartEq) ||
      hasTone(tone) ||
      hasCustomFxCurve(customFx) ||
      // The output curve is the one that carries the cuts (`hasExtraLayers`),
      // and only while they play (`eqCutsHeard`).
      hasEqCut(eqCutsHeard({ eqCuts, bypassed }))
    ) {
      curveChips.push({ curve: 'total', label: t('graph.curve.total') });
    }
    // In the pill row's order, headphone first and the bands last, so a layer
    // is in the same place on both rows; the sum of them all after them.
    const rank = (curve: TGraphCurve) =>
      curve === 'total' ? ROW_ORDER.length : ROW_ORDER.indexOf(curve);
    curveChips.sort((a, b) => rank(a.curve) - rank(b.curve));
  }
  // Read by the window key handler, which is registered once and must not be
  // torn down and rebuilt every time a band moves.
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const pendingPointEdits = useRef<Record<string, PendingPointEdit>>({});
  /**
   * What a drag is measured from: the pointer, and every band's starting value.
   *
   * IT USED TO BE MEASURED FROM THE CURVE, and that was two bugs in one line.
   * Each band recorded the height of the drawn response at its own frequency,
   * and a move applied the difference between the pointer and that height.
   *
   * The first bug is that the two were not the same curve. The dot is drawn on
   * a response built with no preamp; the origin was built with the real one, so
   * the very first move — before the cursor had travelled a pixel — produced a
   * gain delta of exactly minus the preamp. Auto-normalise makes that negative
   * whenever the chain boosts, so a band jumped UP by the whole headroom the
   * instant it was touched. Two commits drifted apart: one aligned the origin
   * with the drawn curve, a later one changed the drawn curve and left the
   * origin behind.
   *
   * The second is that a handle is thirteen pixels across and only its centre
   * sits on the curve. Grabbing an edge snapped the band by the difference,
   * every time, because nothing recorded where the grab actually landed.
   *
   * Both go away by measuring the drag against the pointer instead. `grab` is
   * where the press happened in chart units; a move applies the difference from
   * there to each band's own starting frequency and gain. The rendered curve is
   * not consulted at all, so it cannot disagree with anything, and grabbing an
   * edge simply means the cursor stays on that edge.
   */
  //
  // `moved` and `toggleOnRelease` are the Ctrl-press on a band of a group
  // that is already selected. Ctrl-click takes a band out of the selection;
  // a Ctrl-drag of the group is the bell (`bellDrag.ts`). The press cannot
  // tell which it is, so it keeps the group whole and takes the band out on
  // release only if the pointer never moved.
  const pointDragState = useRef<
    | {
        sourceId: string;
        ids: string[];
        grab: IChartPointData;
        origins: Record<string, Pick<IFilter, 'frequency' | 'gain'>>;
        moved: boolean;
        toggleOnRelease: boolean;
      }
    | undefined
  >(undefined);

  const handlePointSelect = useCallback(
    (filterId: string, mode: SelectionMode, grab: IChartPointData) => {
      const toggleOnRelease =
        mode === 'toggle' &&
        selectedFilterIds.length > 1 &&
        selectedFilterIds.includes(filterId);
      const ids = toggleOnRelease
        ? [...selectedFilterIds]
        : nextFilterSelection(filterId, mode);
      pointDragState.current = {
        sourceId: filterId,
        ids,
        grab,
        origins: Object.fromEntries(
          ids
            .map((id) => filters[id])
            .filter(Boolean)
            .map((filter) => [
              filter.id,
              { frequency: filter.frequency, gain: filter.gain },
            ]),
        ),
        moved: false,
        toggleOnRelease,
      };
      setSelectedFilterIds(ids);
    },
    [filters, nextFilterSelection, selectedFilterIds, setSelectedFilterIds],
  );

  /**
   * A drag's writes: one in flight per band, and the newest values waiting.
   *
   * A drag moves a band on every pointer event, and each write ends in main
   * rewriting the engine's config, so they cannot all go. They used to be
   * gathered for 90 ms and sent together — a guess at how often the writer
   * keeps up, which was too slow on a quick machine (the sound trailed the
   * handle by up to a tenth of a second) and too fast on a busy one (writes
   * queued behind each other in main). Now the first edit goes at once, and
   * everything that arrives while it is on the wire is merged and sent the
   * moment it lands — main's own reply, after the config is written, is what
   * says the next one may go.
   */
  const pointEditsInFlight = useRef(new Set<string>());

  const flushPointEdit = useCallback(
    async (filterId: string) => {
      const inFlight = pointEditsInFlight.current;
      if (inFlight.has(filterId)) {
        // The write on the wire takes these up when it lands.
        return;
      }
      inFlight.add(filterId);
      try {
        let edit = pendingPointEdits.current[filterId];
        while (edit) {
          delete pendingPointEdits.current[filterId];
          try {
            // Send the latest values in one ordered batch so APO never sees
            // a half-updated point while it is being dragged.
            if (edit.frequency !== undefined) {
              // eslint-disable-next-line no-await-in-loop -- one write in flight is the point: each batch waits for the one before it to land
              await setFrequency(filterId, edit.frequency);
            }
            if (edit.gain !== undefined) {
              // eslint-disable-next-line no-await-in-loop -- as above
              await setGain(filterId, edit.gain);
            }
            if (edit.quality !== undefined) {
              // eslint-disable-next-line no-await-in-loop -- as above
              await setQuality(filterId, edit.quality);
            }
          } catch (error) {
            setGlobalError(error as ErrorDescription);
          }
          // Whatever the drag did while that was on the wire, merged into one.
          edit = pendingPointEdits.current[filterId];
        }
      } finally {
        inFlight.delete(filterId);
      }
    },
    [setGlobalError],
  );

  const queuePointEdit = useCallback(
    (filterId: string, edit: PendingPointEdit) => {
      pendingPointEdits.current[filterId] = {
        ...pendingPointEdits.current[filterId],
        ...edit,
      };
      flushPointEdit(filterId);
    },
    [flushPointEdit],
  );

  const handlePointMove = useCallback(
    (filterId: string, point: IChartPointData, isBell: boolean) => {
      // Every band moves by how far the pointer has travelled since the press,
      // applied to what that band was when the press happened. See
      // `pointDragState` for why it is not measured against the drawn curve.
      //
      // With Ctrl held a group moves as a bell round the grabbed band: its
      // gain by the whole drag, the others' by the bell's height at their
      // frequency, and no band's frequency at all — the bell is the gains'
      // shape, and a frequency moved under it would move the shape too. Each
      // move is measured from the press again, so letting go of Ctrl mid-drag
      // puts the frequencies back on the plain drag's path.
      const drag = pointDragState.current;
      if (!filters[filterId] || drag?.sourceId !== filterId) {
        // No press was recorded for this handle, so there is no distance to
        // measure and nothing safe to guess. Bailing out loses one frame of a
        // drag that cannot happen; the fallbacks that used to stand here
        // rebuilt an origin from the live filter on every move, which turned a
        // constant error into one that compounded.
        return;
      }
      const frequencyDelta =
        Math.max(MIN_FREQUENCY, Math.min(MAX_FREQUENCY, Math.round(point.x))) -
        drag.grab.x;
      const gainDelta =
        Math.round(Math.max(MIN_GAIN, Math.min(MAX_GAIN, point.y)) * 100) /
          100 -
        drag.grab.y;
      if (point.x !== drag.grab.x || point.y !== drag.grab.y) {
        drag.moved = true;
      }
      const tip = drag.origins[drag.sourceId];
      const tipFilter = filters[drag.sourceId];
      const bell =
        isBell && drag.ids.length > 1 && tip && tipFilter
          ? { centre: tip.frequency, quality: tipFilter.quality }
          : undefined;
      drag.ids.forEach((id) => {
        const filter = filters[id];
        const origin = drag.origins[id];
        if (!filter || !origin) {
          return;
        }
        const frequency = bell
          ? origin.frequency
          : Math.round(
              Math.max(
                MIN_FREQUENCY,
                Math.min(MAX_FREQUENCY, origin.frequency + frequencyDelta),
              ),
            );
        const move = bell
          ? bellGainAt(origin.frequency, bell.centre, bell.quality, gainDelta)
          : gainDelta;
        const gain =
          Math.round(
            Math.max(MIN_GAIN, Math.min(MAX_GAIN, origin.gain + move)) * 100,
          ) / 100;
        dispatchFilter({
          type: FilterActionEnum.FREQUENCY,
          id,
          newValue: frequency,
        });
        dispatchFilter({
          type: FilterActionEnum.GAIN,
          id,
          newValue: gain,
        });
        queuePointEdit(id, { frequency, gain });
      });
    },
    // No `preAmp`. It was here because the old arithmetic rebuilt the response
    // curve on every move; a drag measured from the pointer never asks what the
    // headroom is, which is the whole reason it cannot disagree with the dot.
    [dispatchFilter, filters, queuePointEdit],
  );

  const handlePointQualityWheel = useCallback(
    (filterId: string, direction: number) => {
      // The step and the range are the band sliders' too (`qualityWheel.ts`).
      qualityWheelEdits(
        filters,
        selectedFilterIds,
        filterId,
        direction,
      ).forEach(({ id, quality }) => {
        dispatchFilter({
          type: FilterActionEnum.QUALITY,
          id,
          newValue: quality,
        });
        queuePointEdit(id, { quality });
      });
    },
    [dispatchFilter, filters, queuePointEdit, selectedFilterIds],
  );

  const handlePointGainStep = useCallback(
    (filterId: string, direction: number) => {
      const ids = selectedFilterIds.includes(filterId)
        ? selectedFilterIds
        : [filterId];
      ids.forEach((id) => {
        const filter = filtersRef.current[id];
        if (!filter || NO_GAIN_FILTER_TYPES.includes(filter.type)) {
          return;
        }
        // A point sits on the combined response; keyboard gain changes must
        // start from its band's own gain, leaving frequency and Q untouched.
        const gain =
          Math.round(
            Math.max(MIN_GAIN, Math.min(MAX_GAIN, filter.gain + direction)) *
              100,
          ) / 100;
        if (gain === filter.gain) {
          return;
        }
        dispatchFilter({ type: FilterActionEnum.GAIN, id, newValue: gain });
        queuePointEdit(id, { gain });
      });
    },
    [dispatchFilter, queuePointEdit, selectedFilterIds],
  );

  // Rainbow mode's palette: the points are drawn in it, and the curve's halo
  // (`useResponseCurves`).
  const rainbow = useRainbowStops();
  // Every layer's curve, built where the Gaming Lab's Curve stage builds its
  // own; `appliedChartData` is the ones in the audible chain.
  const {
    chartData,
    autoPreAmpValue,
    appliedChartData,
    bandLines,
    playedWidthOf,
  } = useResponseCurves();
  const writeQuality = useCallback(
    (id: string, quality: number) => {
      dispatchFilter({
        type: FilterActionEnum.QUALITY,
        id,
        newValue: quality,
      });
      queuePointEdit(id, { quality });
    },
    [dispatchFilter, queuePointEdit],
  );
  const widthEditOf = useBandWidthEdits(playedWidthOf, writeQuality);

  useEffect(() => {
    // The config writer owns automatic gain staging. Every edit that changes a
    // layer already ends in a flush, and flush.ts derives the final-chain
    // Preamp from the exact commands it is about to write. Sending this value
    // back through SET_PREAMP used to start a second full profile save and APO
    // flush for the same edit, whose writer then calculated the same value
    // again. During a quick drag those redundant async writes could also finish
    // against different revisions of the chain, making the displayed level
    // appear to keep walking down.
    //
    // The renderer has one job here: mirror the derived value into the disabled
    // slider and the final-output curve. It must not feed an automatic result
    // back into the state that produced it. When automatic mode is disabled the
    // user's manual preamp remains untouched.
    if (
      currentEngine === 'apo' &&
      isAutoPreAmpOn &&
      !isLoading &&
      !globalError
    ) {
      setPreAmp(autoPreAmpValue);
    }
  }, [
    autoPreAmpValue,
    currentEngine,
    globalError,
    isAutoPreAmpOn,
    isLoading,
    setPreAmp,
  ]);

  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>(0);
  const [height, setHeight] = useState<number>(0);

  // What the chart is drawn on, and the size it is drawn for: stretched to
  // the box while that is being resized (`layoutHold.ts`).
  const sheetRef = useRef<HTMLDivElement>(null);
  const drawnRef = useRef({ width, height });
  useLayoutEffect(() => {
    drawnRef.current = { width, height };
    if (sheetRef.current) {
      releaseSheet(sheetRef.current);
    }
  }, [width, height]);

  const updateDimensions = useCallback(() => {
    const box = {
      width: ref.current?.clientWidth ?? 0,
      height: ref.current?.clientHeight ?? 0,
    };
    const sheet = sheetRef.current;
    const drawn = drawnRef.current;
    if (sheet && drawn.width > 0 && drawn.height > 0) {
      if (areLayoutsHeld()) {
        stretchSheet(sheet, drawn, box);
        return;
      }
      if (drawn.width === box.width && drawn.height === box.height) {
        releaseSheet(sheet);
      } else {
        // For the frame until it is drawn again.
        stretchSheet(sheet, drawn, box);
      }
    }
    if (box.width > 0) {
      setWidth(box.width);
    }
    if (box.height > 0) {
      setHeight(box.height);
    }
  }, []);
  useOnLayoutsLetGo(updateDimensions);

  /**
   * Watch the box itself, not the things thought to change it.
   *
   * The window's own `resize` used to be listened for as well, through a
   * 100 ms throttle timer. A window resized is a box resized, which this
   * already hears on the frame it happens, so that listener only ever
   * repeated a measurement late.
   *
   * The graph takes the height the editor above it does not want, so its box
   * moves whenever that content does — folding the reference picker, switching
   * to a tab whose panel is a different size, a dropdown opening. None of those
   * resize the window and none of them change the height in the store, so every
   * trigger this had missed them, and the plot stayed the size it was while its
   * card grew underneath it.
   */
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    // Measured as the box reports itself, NOT through the 100ms throttle it
    // used to go through. A resize observer already fires at most once a
    // frame, so the throttle bought nothing and cost the graph its shape:
    // leaving full screen, the plot arrived at its height in 100ms steps —
    // 251 rows, then 175, then 312 over 437ms, measured in the window — and
    // the scene inside it re-framed at every one of them. That is what Ivan
    // saw as the scene resizing inside the graph. A measurement that finds
    // the same number sets no state and re-renders nothing, so running on
    // every frame of a divider drag is what this should always have done.
    const observer = new ResizeObserver(updateDimensions);
    observer.observe(element);
    return () => observer.disconnect();
  }, [updateDimensions]);

  useLayoutEffect(() => {
    // Compute dimensions on initial render, when graph view is toggled, when
    // the pane grows to fill the window, and on every step of a drag on the
    // divider above — the box changes without the window ever firing a resize,
    // so nothing else would tell it.
    updateDimensions();
  }, [isFullScreen, isGraphViewOn, updateDimensions]);

  // Ctrl+S expands, Ctrl+F fills the screen, Ctrl+W swaps between the wave and
  // the EQ curves. Space walks the looks; Ctrl or Shift with it walks back.
  // Escape comes all the way back from either size.
  //
  // Every one of them is listed in the view menu, because a shortcut bound to
  // the window is fast once known and completely invisible until then.
  //
  // Bound to the window rather than to the graph, because the graph is an SVG
  // nobody has clicked and a key handler that only works after you have found
  // the right thing to focus is a key handler nobody discovers. The guards are
  // the price of that reach: a control that already does something with Space
  // — a button, a checkbox, an open menu — keeps it, and so does anything you
  // can type into. Missing one of those turns Space into "corrupt the field
  // you were editing".
  useEffect(() => {
    if (!isGraphViewOn) {
      return undefined;
    }
    // What was in front of the graph when Escape went down.
    //
    // Escape means "close the nearest thing", and the nearest thing is
    // whatever is over the top — Report a problem, the Account panel, the view
    // menu itself. Asking the page at the moment this handler runs gave the
    // wrong answer in the running app: the dialogs close on a listener on the
    // document, which hears the key before the window does, and the close is
    // committed in between, so by the time the graph looked the dialog was
    // already gone and the graph dropped out of full screen behind it. A test
    // cannot see that, because a scripted key runs every listener before the
    // close lands. Only the window's capture phase runs before all of them.
    //
    // Matched on the elements that only exist while something is open, not
    // on `[role="menu"]`: the style picker puts that role on its *trigger*,
    // which is on screen the whole time, so testing for it blocked Escape
    // permanently and full screen became a mode with no way out. The top
    // bar's menus stay reachable in full screen and are among them.
    const noteWhatIsInFront = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      if (
        document.querySelector(
          '.graph-view-menu__list, .workspace-header__menu, .dropdown--open',
        )
      ) {
        escapeInFront.set(event, 'menu');
      } else if (
        document.querySelector('[role="dialog"], [role="alertdialog"]')
      ) {
        escapeInFront.set(event, 'dialog');
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (
          escapeInFront.get(event) === 'menu' ||
          // Every one of these also has its own key handling, and a text field
          // in particular treats Escape as "cancel this edit".
          (event.target as HTMLElement | null)?.closest?.(
            'input, textarea, [contenteditable]',
          )
        ) {
          return;
        }
        // The look designer is a dialog of ours, so it is closed here rather
        // than left to the guard below. That guard only declines to act, which
        // for our own panel would mean Escape doing nothing at all — and it is
        // the innermost thing on screen, so it is what Escape means. Closing it
        // rather than the mode also matters because it holds an unsaved draft.
        if (isDesignerOpen) {
          closeDesigner();
          return;
        }
        if (escapeInFront.get(event) === 'dialog') {
          return;
        }
        exitGraphFullScreen();
        return;
      }

      // The modified trio. Alt held is somebody reaching for a menu, and a
      // repeat is a key being leant on — neither should toggle a mode twice.
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.repeat) {
        const key = shortcutLetter(event);
        // Ctrl+A takes every band, so the whole tuning can be moved, retyped or
        // deleted in one gesture — the marquee already does this for a region
        // and there was no way to ask for all of it.
        //
        // Guarded on the target, unlike the toggles below, and that difference
        // is deliberate: in a text field Ctrl+A means "select this text", and
        // taking it would make the frequency and gain boxes the two places in
        // the app where the most reflexive shortcut there is quietly does
        // something else.
        if (key === 'a') {
          const typing = event.target as HTMLElement | null;
          if (
            typing?.isContentEditable ||
            typing?.closest('input, textarea, [contenteditable]')
          ) {
            return;
          }
          event.preventDefault();
          setSelectedFilterIds(Object.keys(filtersRef.current));
          return;
        }
        if (
          key === 's' ||
          key === 'f' ||
          key === 'w' ||
          key === 'g' ||
          key === 'i'
        ) {
          // Ctrl+S is Save and Ctrl+W is Close Window everywhere else, and
          // Chromium will do both from a renderer given the chance. There is
          // nothing to save here and closing the window is the titlebar's
          // business, so both are taken.
          event.preventDefault();
          // Taken and nothing more in a text field: there Ctrl+S is a habit
          // of saving what was typed, and it walked the graph a stop back,
          // "wave only" then "curves only", the wave and the look gone with
          // nobody having touched the graph (2026-12-15).
          const typing = event.target as HTMLElement | null;
          if (
            typing?.isContentEditable ||
            typing?.closest?.('input, textarea, [contenteditable]')
          ) {
            return;
          }
          if (key === 'f') {
            toggleGraphFullScreen();
          } else if (key === 'g') {
            if (!isPlayerWindowRef.current) {
              toggleGraphGrid();
            }
          } else if (key === 'i') {
            // Not over a Plus visualizer, which takes the wave's height and
            // position but never its orientation.
            if (!hasDrawnSceneRef.current) {
              cycleWaveOrientation();
            }
          } else if (isEngineUsable) {
            // Ctrl+W walks the five things the plot can show forwards and
            // Ctrl+S backwards, rather than toggling one of two switches that
            // each turn the other off. One of the five is reachable no other way.
            cycleGraphContents(key === 's' ? -1 : 1);
          }
          return;
        }
      }

      if (event.code !== 'Space' || event.altKey || event.repeat) {
        return;
      }
      // Karaoke uses Space for its transport, including inside the Maker.
      // The response graph can remain visible below that tab, but it is not
      // the active keyboard context and must not cycle looks behind playback.
      if (
        document.querySelector(
          '.karaoke-workspace:not(.is-hidden):not([aria-hidden="true"])',
        )
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.closest(
          'input, textarea, select, button, [role="menu"], [role="menuitem"], [contenteditable]',
        )
      ) {
        return;
      }
      // Space scrolls by default, and the graph is the whole point of the pane
      // being looked at.
      event.preventDefault();
      cycleGraphLook(event.ctrlKey || event.metaKey || event.shiftKey ? -1 : 1);
    };
    window.addEventListener('keydown', noteWhatIsInFront, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', noteWhatIsInFront, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    isGraphViewOn,
    isDesignerOpen,
    isEngineUsable,
    closeDesigner,
    setSelectedFilterIds,
  ]);

  const { foot: optionsFoot, ruler: optionsRuler } = useOptionsFoot();

  const dimensions: ChartDimensions = {
    width,
    height,
    margins: {
      // Almost none: the controls strip floats inside the plot rather than
      // over a band of its own (`plotTopMargin`).
      top: plotTopMargin(isDisplayedGridHidden),
      // None at the sides: the graph reaches both edges, its scales drawn
      // over it (`GRID_AXIS_PADDING`).
      right: 0,
      // The frequency labels live down here, and with the grid hidden there is
      // nothing to leave room for.
      bottom: isDisplayedGridHidden ? 0 : GRID_BOTTOM_MARGIN,
      left: 0,
    },
  };

  /**
   * Whether the frames are still arriving, watched on the chart's behalf.
   *
   * Only solo consults it — see `SilenceWatch`, which is mounted only in that
   * mode, and which is the only thing here that sees a frame at all.
   */
  const [hasRecentAudio, setHasRecentAudio] = useState(false);

  /**
   * The curves the user is editing, or nothing.
   *
   * Soloing drops the EQ layers rather than hiding them with an opacity: a curve
   * at zero alpha is still a path being rebuilt whenever a band moves, and the
   * point of this mode is to be left with the one drawing and nothing else. They
   * come back when the music has been gone long enough to believe.
   */
  const displayData = useMemo(
    () =>
      // Clean draws nothing on the paper; the paper itself — the grid and
      // its scale — stays, which is why the chart is still mounted in that
      // state and is simply handed no curves.
      isClean || (isSolo && hasRecentAudio)
        ? []
        : // Anything switched off in the legend is dropped rather than drawn
          // transparent, for the same reason solo drops these wholesale: a path
          // at zero alpha is still rebuilt every time a band moves.
          //
          // The scale is still built from the full list further down, so hiding
          // a curve does not rescale the axis under the ones left. A grid that
          // moves when you take a line off it makes the remaining lines look
          // like they changed.
          shownCurves(appliedChartData, hiddenCurves),
    [appliedChartData, hasRecentAudio, hiddenCurves, isClean, isSolo],
  );

  /**
   * How to draw the live trace — not what to draw, which the canvas reads for
   * itself.
   *
   * Nothing at all when the wave is hidden, because hidden means gone rather
   * than transparent: an empty list takes the canvas out of the document, where
   * a zero opacity would leave every frame of work being done for a drawing
   * nobody can see.
   *
   * Rebuilt only when one of these choices changes, which is when somebody uses
   * a control. That is the whole trick — this array is what used to carry three
   * hundred points and change twenty-two times a second.
   */
  const liveCurves = useMemo<ILiveCurveData[]>(() => {
    if (isDisplayedWaveHidden) {
      return [];
    }
    // Held back only while there is something to hold it back for.
    //
    // The live trace is dimmed because it is context for the curve being edited
    // — one of four layers under the response, and at full strength they fight.
    // Solo removes every one of them, so the reason to dim it goes with them:
    // what was left was the one drawing on screen, drawn at half strength for
    // the benefit of curves that are no longer there.
    return liveTraceCurves({
      orientation: waveOrientation,
      height: waveHeight,
      position: wavePosition,
      opacity: isLiveOutputForeground ? 1 : SUPPORTING_CURVE_OPACITY,
    });
  }, [
    isDisplayedWaveHidden,
    isLiveOutputForeground,
    waveOrientation,
    waveHeight,
    wavePosition,
  ]);

  // The two curves the handles stand on, by themselves: the same objects
  // while the bands do not move (`chartCurveCache.ts`), so a step of Smart
  // correction, which moves only its own line and the output, hands every
  // handle the point it already has and none of them redraws.
  const eqCurve = chartData.find((curve) => curve.id === EQ_CURVE_ID)?.line
    .points;
  // A band kept to the right ear stands on the right ear's curve; every
  // other band on the left's, which is also the both-ears curve.
  const rightCurve = chartData.find((curve) => curve.id === RIGHT_EAR_CURVE_ID)
    ?.line.points;

  const editablePoints: IEditableChartPoint[] = useMemo(() => {
    // Sliders are ordered by frequency, so use the exact same ordering when
    // assigning the spectrum palette to graph points. The point and its
    // corresponding slider therefore always share one color.
    const sortedFilters = Object.values(filters).sort(
      (a, b) => a.frequency - b.frequency,
    );
    const colorsById = new Map(
      sortedFilters.map((filter, index) => {
        const progress =
          sortedFilters.length > 1 ? index / (sortedFilters.length - 1) : 0;
        return [filter.id, getBandColor(progress, rainbow)] as const;
      }),
    );
    return Object.values(filters).map((filter) => {
      const bandColor = colorsById.get(filter.id) || getBandColor(0, rainbow);
      // Where the curve puts it, or — when there is no curve, because the EQ is
      // switched off or hidden — where the band itself sits. Plain gain rather
      // than gain plus preamp, matching the curve now that the curve is drawn
      // from zero; the old fallback jumped every handle by the headroom on any
      // frame the curve was missing.
      const ear = filter.channel;
      const handleCurve = ear === 'right' && rightCurve ? rightCurve : eqCurve;
      const curveGain = handleCurve
        ? getLineGainAtFrequency(handleCurve, filter.frequency)
        : filter.gain;
      return {
        id: filter.id,
        name: t(FILTER_TYPE_NAME_KEYS[filter.type]),
        parameters: {
          frequency: filter.frequency,
          gain: filter.gain,
          quality: filter.quality,
        },
        color: bandColor.color,
        mutedColor: bandColor.muted,
        // Place each dot on the rendered EQ response at its frequency. This
        // keeps dots aligned after converting between 6/10/15/31-band layouts.
        data: { x: filter.frequency, y: curveGain },
        selected: selectedFilterIds.includes(filter.id),
        hovered: hoveredFilterId === filter.id,
        isEnabled: isBandEnabled(filter),
        isLocked: bypassed.includes('eq'),
        ...(ear ? { ear } : {}),
        width: widthEditOf(filter),
        onSelect: (mode: SelectionMode, grab: IChartPointData) =>
          handlePointSelect(filter.id, mode, grab),
        onHover: (isHovered: boolean) =>
          setHoveredFilterId(isHovered ? filter.id : ''),
        onChange: (point: IChartPointData, isBell: boolean) =>
          handlePointMove(filter.id, point, isBell),
        onCommit: () => {
          const drag = pointDragState.current;
          const ids = drag?.sourceId === filter.id ? drag.ids : [filter.id];
          ids.forEach((id) => flushPointEdit(id));
          if (drag?.sourceId === filter.id) {
            pointDragState.current = undefined;
            // A Ctrl-click that never became a drag: the toggle it held back.
            if (drag.toggleOnRelease && !drag.moved) {
              setSelectedFilterIds(nextFilterSelection(filter.id, 'toggle'));
            }
          }
        },
        onQualityWheel: (direction: number) =>
          handlePointQualityWheel(filter.id, direction),
        onGainStep: (direction: number) =>
          handlePointGainStep(filter.id, direction),
      };
    });
  }, [
    filters,
    eqCurve,
    rightCurve,
    rainbow,
    t,
    bypassed,
    flushPointEdit,
    handlePointMove,
    handlePointQualityWheel,
    handlePointGainStep,
    handlePointSelect,
    hoveredFilterId,
    nextFilterSelection,
    selectedFilterIds,
    setHoveredFilterId,
    setSelectedFilterIds,
    widthEditOf,
  ]);

  // A band's handle pressed while Your EQ is switched off switches it on and
  // moves nothing (`useLayerWake`), as the band sliders do.
  const isEqAsleep = bypassed.includes('eq');
  const isOnHandle = (event: SyntheticEvent) =>
    event.target instanceof Element &&
    event.target.closest('.graph-edit-point, .graph-width') !== null;
  const wakeEqFromHandle = (event: ReactPointerEvent) => {
    if (isOnHandle(event)) {
      event.preventDefault();
      event.stopPropagation();
      wakeEq();
    }
  };
  // A wheel on a handle is a Q edit; stopped, never prevented (React's wheel
  // listener is passive), and spent on switching the layer on.
  const wakeEqFromWheel = (event: SyntheticEvent) => {
    if (isOnHandle(event)) {
      event.stopPropagation();
      wakeEq();
    }
  };

  return isGraphViewOn ? (
    <div
      onPointerDownCapture={isEqAsleep ? wakeEqFromHandle : undefined}
      onWheelCapture={isEqAsleep ? wakeEqFromWheel : undefined}
      className={`graph-wrapper${drawnStyle ? ' has-drawn-style' : ''}${
        bypassed.includes('eq') ? ' is-eq-bypassed' : ''
      }${areHandlesHidden || isLiveOutputForeground ? ' is-handles-hidden' : ''}${
        isGridHidden ? ' is-gridless' : ''
      }${isDisplayedGridHidden ? ' is-edge-to-edge' : ''}${isClean ? ' is-clean' : ''}${hasPlaybackBackdrop ? ' has-playback-backdrop' : ''}${
        head ? ' has-card-head' : ''
      }`}
      // Read by the full-screen rules only. Handed down as variables rather
      // than as a style on the card itself, because what they actually apply to
      // is the surface layer behind the drawing — see GraphTheme.
      style={
        {
          // The euphoria border used to be handed down here as a custom
          // property, because the trace was a path and its attributes were
          // rewritten every frame. The trace draws itself now and reads the
          // width straight off the look, so there is nothing left to inherit.
          '--graph-overlay-opacity': overlayOpacity,
          // The EQ's line as a theme draws it, for its name in the legend.
          '--graph-eq-ink': eqInk,
          '--graph-overlay-scene-visibility':
            overlayOpacity === 0 ? 'hidden' : 'visible',
          // The whole filter, so that no blur is the keyword `none` rather than
          // `blur(0px)` — which is still a filter, and still costs a
          // compositing layer re-composited every frame to change nothing.
          '--graph-overlay-filter':
            overlayBlur > 0 && !blursScene ? `blur(${overlayBlur}px)` : 'none',
        } as CSSProperties
      }
    >
      {/* `is-idle` is decided in one place (`useIsGraphChromeIdle`), which the
          scene's reset and its shade read too, and never gated again here:
          two things deciding the same question is how they come to
          disagree. */}
      {head}
      {drawnScene && <GraphUpdateNotice />}
      {isFullScreen && (
        <span ref={optionsRuler} className="graph-options-ruler" aria-hidden />
      )}
      {/* Its shade is its own `::before` (`GraphTheme.scss`), so it is as
          tall as its rows and comes and goes with them. */}
      <ViewBar
        className="live-output-controls"
        isIdle={isChromeIdle}
        label={t('graph.view.normal')}
      >
        {/* The curves' names, in the plot's corner rather than along this
            row (`GraphCornerLegend`). None in solo or without an engine: no
            curve is drawn then, and a legend of lines that are not there
            reads as lines that failed to draw. */}
        <GraphCornerLegend
          chips={isLiveOutputForeground ? [] : curveChips}
          isWaveHidden={isDisplayedWaveHidden}
          isWaveLocked={!isEngineUsable}
        />
        {/* The looks as a gallery (`GraphGallery`; Ivan, 2026-11-19): the
            ones either side at the plot's edges, a press there stepping to
            them, and this one's credit at the plot's foot, with the switches
            that belong to it opening from the credit. It replaced the row
            across the top of the plot, which stood over the picture for as
            long as the options were out.

            The edges are the arrows, so walking the looks never depends on
            where the keyboard is pointing. Space and Ctrl+Space still do it,
            and stop the moment somebody clicks the video: the guest takes
            focus and every key after that belongs to the page. */}
        <GraphGallery
          // The selection, not the resolved look: while the designer is open
          // the chart draws an unsaved draft whose id is in no list.
          selectedLookId={selectedLookId}
          isIdle={isChromeIdle}
          onStep={cycleGraphLook}
          onChoose={chooseLook}
          tools={
            <>
              {/* How the chosen form is coloured: one control cycling the
                  three palettes. Disabled on a look somebody built, which
                  carries the palette it was designed with. A Plus scene
                  brings its own colours and has none to cycle; what it lends
                  the window is chosen in the actions menu (Ivan,
                  2026-11-16). */}
              {!hasOwnSettings && (
                <button
                  type="button"
                  className="graph-look-step graph-look-step--toggle"
                  aria-pressed={graphPalette !== 'signal'}
                  aria-label={`${t('look.palette.cycle')}: ${t(
                    PALETTE_LABEL_KEYS[graphPalette],
                  )}`}
                  // With one colour to work with, Frequency, Level and Heat
                  // were three shades of it: off until the Tint has a second
                  // colour (or Rainbow lends its stops), and the hover says
                  // where to give one (Ivan, 2026-11-20).
                  title={
                    isColouringAvailable
                      ? `${t('look.palette.cycle')}: ${t(
                          PALETTE_LABEL_KEYS[graphPalette],
                        )}`
                      : t('look.palette.needsSecond')
                  }
                  disabled={
                    isDisplayedWaveHidden ||
                    !isPaletteSelectable ||
                    !isColouringAvailable
                  }
                  onClick={() =>
                    setGraphPalette(
                      GRAPH_PALETTES[
                        (GRAPH_PALETTES.indexOf(graphPalette) + 1) %
                          GRAPH_PALETTES.length
                      ],
                    )
                  }
                >
                  <PaletteIcon palette={graphPalette} />
                </button>
              )}
              {/* The look on the graph, changed: a style FluidEQ ships or
                  one the member made, saved where it is or as a copy. */}
              {!hasOwnSettings && (
                <button
                  type="button"
                  className={`graph-solo${isDesignerOpen ? ' is-on' : ''}`}
                  // Nothing to design against with the wave switched off.
                  disabled={isDisplayedWaveHidden}
                  onClick={() =>
                    isDesignerOpen ? closeDesigner() : openDesigner()
                  }
                  aria-pressed={isDesignerOpen}
                  title={(() => {
                    if (isDisplayedWaveHidden) {
                      return t('graph.design.showWave');
                    }
                    return isDesignerOpen
                      ? t('graph.design.closeHint')
                      : t('graph.design.editHint');
                  })()}
                >
                  {/* Its name open or shut, lit while open, as View and a
                      scene's Edit look are: it read "Close" while open, 17px
                      narrower, and the whole bar shrank as it opened and
                      snapped back once it had shut (measured in the harness;
                      Ivan, 2026-12-17: "when the bar comes back to the size,
                      it kind of jumps"). The hint says how to shut it. */}
                  <EditLookKeyFace label={t('graph.design.edit')} />
                </button>
              )}
              {!hasOwnSettings && (
                <StyleLookMenu
                  isOpen={isDesignerOpen}
                  onClose={closeDesigner}
                />
              )}
              {/* And a scene's own settings in the same place, from the
                  moment it is chosen: waiting for it to be on the plot, the
                  button arrived late and widened the bar. */}
              {hasOwnSettings && (
                <SceneLookMenu
                  lookId={selectedLookId}
                  isDisabled={
                    isDisplayedWaveHidden || !(drawnScene || drawnStyle)
                  }
                  isHidden={isDisplayedWaveHidden}
                />
              )}
              {/* The desk lights follow a Plus scene, so their switch is
                  here only while one is on the graph. */}
              {isPremiumSceneSelected && <LightingToggle />}
              <button
                type="button"
                className="graph-look-step graph-look-step--toggle"
                aria-pressed={!isDisplayedGridHidden}
                aria-label={t(
                  isDisplayedGridHidden ? 'graph.show' : 'graph.hide',
                  { item: t('graph.item.grid') },
                )}
                title={t(isDisplayedGridHidden ? 'graph.show' : 'graph.hide', {
                  item: t('graph.item.grid'),
                })}
                onClick={toggleGraphGrid}
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M2.5 2.5h11v11h-11zM2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11" />
                </svg>
              </button>
              {/* View and full screen, after the grid's switch and before the
                  "?", full screen or not: they belong to the graph (Ivan,
                  2026-12-17: "I was talking about this bar", "on both full
                  screen and non-full screen", "after the grid"). They floated
                  over the plot's top corner. The window's restore button still leaves full
                  screen too, and Escape, and a double-click on the plot. */}
              <span className="graph-gallery-credit__view">
                <GraphViewMenu
                  view={graphView}
                  onChangeView={setGraphView}
                  onCycleLook={cycleGraphLook}
                  isWaveHidden={isDisplayedWaveHidden}
                  onToggleWave={toggleGraphWave}
                  isResponseAvailable={isEngineUsable}
                  curveToggles={curveChips}
                  hiddenCurves={
                    isSolo ? curveChips.map(({ curve }) => curve) : hiddenCurves
                  }
                  // In solo every curve is off; turning one on leaves solo with
                  // that curve drawn, rather than switching a curve nobody sees.
                  onToggleCurve={(curve) => {
                    if (isSolo) {
                      setGraphContents('everything');
                      if (hiddenCurves.includes(curve)) {
                        toggleGraphCurve(curve);
                      }
                      return;
                    }
                    toggleGraphCurve(curve);
                  }}
                  isGridHidden={isDisplayedGridHidden}
                  onToggleGrid={toggleGraphGrid}
                  lookChoices={
                    <GraphLookChoices
                      palette={graphPalette}
                      isColouringOffered={
                        !hasOwnSettings && isPaletteSelectable
                      }
                      colouringReason={
                        isColouringAvailable
                          ? undefined
                          : t('look.palette.needsSecond')
                      }
                    />
                  }
                  waveHeight={waveHeight}
                  onChangeWaveHeight={setWaveHeight}
                  wavePosition={wavePosition}
                  onChangeWavePosition={setWavePosition}
                  onRestoreWave={
                    listenerWave && sceneLookId
                      ? () => clearListenerWave(sceneLookId, graphView)
                      : undefined
                  }
                  waveOrientation={waveOrientation}
                  overlayOpacity={overlayOpacity}
                  onChangeOverlayOpacity={setOverlayOpacity}
                  overlayBlur={overlayBlur}
                  onChangeOverlayBlur={setOverlayBlur}
                  minOverlayOpacity={MIN_OVERLAY_OPACITY}
                  maxOverlayBlur={MAX_OVERLAY_BLUR}
                  sceneLookId={drawnScene?.lookId}
                  hasPlaybackBackdrop={hasPlaybackBackdrop}
                  backdropControls={backdropControls}
                />
                {/* Into full screen from here; the way out is in the header
              (Ivan, 2026-12-17: "entering full screen should be on the
              analyzer bar", "the exit full screen icon on the top bar"). */}
                {graphView !== 'fullscreen' && (
                  <FullScreenKey
                    isFullScreen={false}
                    onToggleFullScreen={toggleGraphFullScreen}
                  />
                )}
              </span>
              {/* How to edit on the plot, behind a mark (Ivan, 2026-11-16).
                  Only while there is something to drag: solo and a hidden EQ
                  curve both take the band handles off the plot. */}
              {!isLiveOutputForeground && !areHandlesHidden && (
                <span
                  className="graph-edit-hint-mark"
                  role="img"
                  aria-label={t('graph.editHint')}
                  title={t('graph.editHint')}
                >
                  ?
                </span>
              )}
            </>
          }
        />
        {/* In full screen, the header after Help (`titlebarViewSlot`) holds
            what to keep on screen and the way out (Ivan, 2026-12-17:
            "perhaps we can keep the header and stuff on top", "put the exit
            full screen icon on the top bar too"). */}
        {graphView === 'fullscreen' && (
          <InTitlebarView>
            <span className="titlebar-view">
              <FullScreenPins
                hasTopBar={hasTopBar}
                onToggleTopBar={toggleGraphFullScreenTopBar}
              />
              <FullScreenKey
                isFullScreen
                onToggleFullScreen={toggleGraphFullScreen}
              />
            </span>
          </InTitlebarView>
        )}
        {/* Its own subscriber, so that a badge which is absent almost all of the
            time does not wake the graph up to say so. */}
        <LiveClipWarning />
      </ViewBar>
      {/* Its own subscriber, in the wrapper rather than the control strip:
          the strip's height sets the plot's headroom, and a badge that comes
          and goes must not be able to move the drawing. */}
      <LookAnnouncement />
      {/* Only solo cares whether the music stopped, because it is the only mode
          where silence puts something back on the graph. Outside it nothing here
          watches the frames at all, and the chart re-renders when a band moves
          and at no other time. */}
      {isSolo && <SilenceWatch onChange={setHasRecentAudio} />}
      {/* The measured plot stays separate from the card that carries the
          overlay surface and controls. In expanded and full-screen modes CSS
          grows this box through the card's available height, and the chart
          measures that actual result. */}
      {/* What Ctrl+W just did, over the middle of the plot for a moment.
          A shortcut that rearranges five things at once is quick to use and
          impossible to learn: the drawing changes and nothing says which of the
          five you are now in. Keyed on the announcement rather than its words,
          so cycling back to a mode you were in a second ago animates again
          instead of reusing an element whose entrance is already over. Its
          own animation is how long it stays: the end of it takes it away. */}
      {modeAnnouncement.label && (
        <div
          key={modeAnnouncement.id}
          className="graph-mode-announce"
          role="status"
          onAnimationEnd={(event) => {
            // The still one is the same moment under reduced motion.
            if (
              isOwnAnimationEnd(event, 'graph-mode-announce') ||
              isOwnAnimationEnd(event, 'graph-mode-announce-still')
            ) {
              endGraphModeAnnouncement(modeAnnouncement.id);
            }
          }}
        >
          {t(modeAnnouncement.label)}
        </div>
      )}
      <div
        className={`graph-plot${width > 0 && height > 0 ? ' is-measured' : ''}`}
        ref={ref}
      >
        <div className="graph-plot__sheet" ref={sheetRef}>
          {windowMode !== 'player' && <GraphOrnaments />}
          {/* Mounted in Clean too, with nothing to draw: the grid is the
            chart's, and Clean keeps the grid. */}
          {isLoading ? (
            <div className="center full row">
              <Spinner />
            </div>
          ) : (
            <Chart
              data={displayData}
              outputOffset={isPreampLive ? liveEnginePreamp : undefined}
              dimensions={dimensions}
              editablePoints={canEditEqCurve ? editablePoints : NO_POINTS}
              eqDevice={eqDevice}
              onEqInk={setEqInk}
              ownCurve={
                selectedFilterIds.length === 1
                  ? bandLines[selectedFilterIds[0]]
                  : undefined
              }
              liveCurves={liveCurves}
              isLiveOutputForeground={isLiveOutputForeground}
              isPlotPartOfWindow={isPlotPartOfWindow}
              // The look switched off by the wave's own switch, said on the
              // plot with the way back (`LookHiddenChip`). Clean leaves that
              // switch on (`setGraphContents`): it takes every drawing off on
              // purpose, and the plot says nothing over it.
              onShowLook={
                isEngineUsable && isWaveHidden ? showGraphWave : undefined
              }
              topClearance={optionsFoot}
              // This plot fills the screen on a double-click (see `Chart`).
              onPlotDoubleClick={() =>
                setGraphView(viewAfterPlotDoubleClick(getGraphView()))
              }
              onMarqueeSelect={
                canEditEqCurve
                  ? (ids, additive) =>
                      setSelectedFilterIds(
                        additive
                          ? [...new Set([...selectedFilterIds, ...ids])]
                          : ids,
                      )
                  : undefined
              }
            />
          )}
        </div>
      </div>
    </div>
  ) : null;
};

export default FrequencyResponseChart;
