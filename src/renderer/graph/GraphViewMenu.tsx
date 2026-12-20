/*
<FluidEQ: System-wide parametric audio equalizer interface>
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

import { CSSProperties, type ReactNode, useEffect } from 'react';
import { OWN_GROUP_TITLE, SETTINGS_GROUP_TITLE } from 'common/settingsGroups';
import { TranslationKey } from '../../common/i18n';
import { useTranslation } from '../utils/I18nContext';
import { runsOnLinux } from '../utils/platform';
import AnchoredMenu from '../widgets/AnchoredMenu';
import useChatPopover from '../studio/chat/useChatPopover';
import { setWaveOrientation } from '../utils/graphWaveOrientation';
import ViewMenuSwitch from './ViewMenuSwitch';
import GraphScaleChoices, { ChoiceRow } from './GraphScaleChoices';
import {
  LOOK_BAR_EXIT,
  LOOK_BAR_GAP,
  claimLookBarEditor,
  useLookBar,
  useLookBarEditorOwner,
} from './lookBar';
import useLookBarFrame, { LOOK_BAR_MIN_HEIGHT } from './lookBarFrame';
import { FluidWallpapersMenuLine } from '../fluidWallpapers/FluidWallpapersPointers';
import {
  MIN_GRAPH_WAVE_HEIGHT,
  toggleGraphBandLabels,
  toggleGraphLegend,
  useGraphBandLabelsHidden,
  useGraphLegendHidden,
  TGraphCurve,
  TGraphView,
  TWaveOrientation,
} from '../utils/graphStyle';
import { Group, Icon, useFoldedGroups } from './GraphViewMenuFrame';
import ScenePerformanceMenu from './ScenePerformanceMenu';
import SceneCameraMenu from './SceneCameraMenu';
import BackdropAppearanceControls from './BackdropAppearanceControls';
import ScenePanelsControls from './ScenePanelsControls';
import { PERCENT_SNAPS, snapPercent } from '../utils/percentSnaps';
import rangeFill from '../utils/rangeFill';

/**
 * How big the graph is, what it shows, and how to say either from the keyboard.
 *
 * A menu rather than the button it replaces, because there are now two sizes
 * and they answer different questions — expanded is "show me the trace better
 * while I work", fullscreen is "I am not working, I am listening". A single
 * toggle could only offer one of them.
 *
 * It carries the shortcuts as well, and that is most of the point. Every one of
 * these is bound to the window so it works without hunting for the right thing
 * to focus first — which makes them fast once known and completely invisible
 * until then. A key hint beside the thing it does is the only documentation
 * anybody reads.
 *
 * Every row does something. An earlier version listed the style shortcuts as
 * plain text, which put two greyed-out lines in the middle of a menu — and a
 * greyed row in a menu means "not available right now", not "informational".
 * They are buttons that cycle the look, and they read like the rest.
 */

interface IGraphViewMenuProps {
  view: TGraphView;
  onChangeView: (next: TGraphView) => void;
  onCycleLook: (direction: 1 | -1) => void;
  isWaveHidden: boolean;
  onToggleWave: () => void;
  /** Whether Equalizer APO can currently apply response layers. */
  isResponseAvailable?: boolean;
  /** Active response curves, already arranged in APO application order. */
  curveToggles: readonly { curve: TGraphCurve; label: string }[];
  hiddenCurves: readonly TGraphCurve[];
  onToggleCurve: (curve: TGraphCurve) => void;
  isGridHidden: boolean;
  onToggleGrid: () => void;
  isMeterHidden: boolean;
  onToggleMeter: () => void;
  /**
   * Whether the level meter is on screen to be switched: never in full
   * screen, which hides the side bar it stands in.
   */
  isMeterOffered?: boolean;
  waveHeight: number;
  onChangeWaveHeight: (next: number) => void;
  wavePosition: number;
  onChangeWavePosition: (next: number) => void;
  /**
   * Put the scene's own wave back, for a Plus scene whose author set one and
   * whose listener has since moved it. Absent while there is nothing to put
   * back — a scene with no wave of its own, or one still standing on it.
   */
  onRestoreWave?: () => void;
  waveOrientation: TWaveOrientation;
  /**
   * How much of what is behind the card shows through, and how hard it is
   * blurred. Meaningful in both of the larger modes, and offered in both.
   */
  overlayOpacity: number;
  onChangeOverlayOpacity: (next: number) => void;
  overlayBlur: number;
  onChangeOverlayBlur: (next: number) => void;
  minOverlayOpacity: number;
  maxOverlayBlur: number;
  /**
   * The Plus visualizer on the plot, if one is: the menu then carries its
   * attack and release, and the wave's height and position in every mode, and
   * greys the listening bands, which are never drawn over one.
   */
  sceneLookId?: string;
  /** Karaoke keeps its own picture behind even a Plus graph. */
  hasPlaybackBackdrop?: boolean;
  /** Appearance controls for an independent picture on the current page. */
  backdropControls?: ReactNode;
}

/**
 * The wave's four directions, each by its own short name, its hint saying
 * what it does. It was one row that stepped through them and named the next
 * one, which read as a fifth state (Ivan, 2026-12-17: "the mirror one is
 * confusing for the user, make a radio group so the user can pick one of the
 * modes more easily").
 */
const ORIENTATION_CHOICE: Record<TWaveOrientation, TranslationKey> = {
  up: 'graph.orientation.choice.up',
  down: 'graph.orientation.choice.down',
  mirrored: 'graph.orientation.choice.mirrored',
  centred: 'graph.orientation.choice.centred',
};

/**
 * The four in the order the row shows them. The menu's own list: the look
 * stills hash the store's (`lookStillsFresh`), and every drawing reads it.
 */
const ORIENTATION_ORDER: readonly TWaveOrientation[] = [
  'up',
  'down',
  'mirrored',
  'centred',
];

const ORIENTATION_HINT: Record<TWaveOrientation, TranslationKey> = {
  up: 'graph.orientation.up',
  down: 'graph.orientation.down',
  mirrored: 'graph.orientation.mirror',
  centred: 'graph.orientation.centre',
};

const GraphViewMenu = ({
  view,
  onChangeView,
  onCycleLook,
  isWaveHidden,
  onToggleWave,
  isResponseAvailable = true,
  curveToggles,
  hiddenCurves,
  onToggleCurve,
  isGridHidden,
  onToggleGrid,
  isMeterHidden,
  onToggleMeter,
  isMeterOffered = true,
  waveHeight,
  onChangeWaveHeight,
  wavePosition,
  onChangeWavePosition,
  onRestoreWave,
  waveOrientation,
  overlayOpacity,
  onChangeOverlayOpacity,
  overlayBlur,
  onChangeOverlayBlur,
  minOverlayOpacity,
  maxOverlayBlur,
  sceneLookId,
  hasPlaybackBackdrop = false,
  backdropControls,
}: IGraphViewMenuProps) => {
  const { t } = useTranslation();
  const bandLabelsHidden = useGraphBandLabelsHidden();
  const legendHidden = useGraphLegendHidden();
  // A Plus visualizer ignores the orientation, so a centred wave locks
  // nothing there.
  const isWavePositionLocked =
    isWaveHidden || (!sceneLookId && waveOrientation === 'centred');
  // Opened from the graph's bar and one panel with it, as Edit look is
  // (`lookBar.ts`; Ivan, 2026-12-17: "this menu to also come from the pane
  // like edit look"): the bar widens and the menu unrolls out of it. It hung
  // from its button as a list of its own.
  const bar = useLookBar();
  const popover = useChatPopover(bar?.editor.anchor ?? null);
  const { isOpen } = popover;
  const owner = useLookBarEditorOwner();
  const frame = useLookBarFrame(isOpen);
  // Which groups are folded away, kept between openings (`readFolded`).
  const { groupProps } = useFoldedGroups();
  const setIsOpen = (next: boolean) => {
    if (next !== isOpen) {
      popover.toggle();
    }
  };
  // The bar's editor side is one menu's at a time: Edit look taking it
  // shuts this.
  useEffect(() => {
    if (isOpen && owner !== 'view') {
      popover.close();
    }
  }, [isOpen, owner, popover]);

  // The mode rows close the menu; the style rows do not. Changing the size of
  // the screen is a thing you do once and then want to look at the result of,
  // and a menu still hanging over it is in the way. Walking the styles is the
  // opposite — it is done by comparison, several in a row, and closing after
  // each one would mean reopening the menu forty times.
  const choose = (run: () => void) => () => {
    setIsOpen(false);
    run();
  };

  return (
    <div className="graph-view-menu">
      {/* "View" in every mode: whether the graph has the screen is the
          row's own full-screen icon now (`FullScreenToggles`), so the menu's
          name no longer turns into "Full screen" while it does (Ivan,
          2026-11-16: "the same as the Karaoke"). */}
      <button
        type="button"
        className="graph-solo"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        ref={popover.setAnchor}
        onClick={() => {
          if (!isOpen) {
            claimLookBarEditor('view');
          }
          popover.toggle();
        }}
        title={t('graph.view.title')}
      >
        {t('graph.view.normal')}
        <svg className="arrow" viewBox="0 0 10 6" aria-hidden>
          <path d="M1 1l4 4 4-4" />
        </svg>
      </button>

      <AnchoredMenu
        anchor={bar ? bar.editor.anchor : popover.anchor}
        isOpen={isOpen}
        className={`graph-view-menu__list scene-look-menu${
          bar ? ` ${bar.editor.className}` : ''
        }`}
        ariaLabel={t('graph.view.title')}
        align={bar ? 'center' : undefined}
        frame={bar ? frame : undefined}
        frameGap={bar ? LOOK_BAR_GAP : undefined}
        minFrameHeight={LOOK_BAR_MIN_HEIGHT}
        fitFrame
        onPlace={bar?.editor.onPlace}
        exitName={bar ? LOOK_BAR_EXIT : undefined}
        style={bar?.editor.style}
      >
        <div className="scene-look-menu__scroll graph-view-menu__groups">
          <Group
            title={t(OWN_GROUP_TITLE.graph)}
            // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
            {...groupProps('own', true)}
          >
            <button
              type="button"
              role="menuitemradio"
              aria-checked={view === 'fullscreen'}
              className={view === 'fullscreen' ? 'is-on' : undefined}
              onClick={choose(() =>
                onChangeView(view === 'fullscreen' ? 'normal' : 'fullscreen'),
              )}
            >
              <Icon>
                <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
              </Icon>
              <span>{t('graph.view.fullscreen')}</span>
              <kbd>Ctrl+F</kbd>
            </button>

            {backdropControls}
            {/* The EQ page's panels over a Plus scene behind them: how much
                of the picture comes through, and how blurred. */}
            {view === 'normal' && sceneLookId && <ScenePanelsControls />}
            {view !== 'normal' && (
              <>
                {/* The header's and the transport's pins are the row's own
                    icons now, beside full screen (`FullScreenToggles`), as on
                    every page; they were two switches here, in this menu
                    alone. */}
                {/* Karaoke keeps its independent scenery behind every look.
                    Elsewhere a Plus scene plays alone, so there is no picture
                    behind it to see through to or blur. */}
                {!backdropControls && (!sceneLookId || hasPlaybackBackdrop) && (
                  <BackdropAppearanceControls
                    opacity={overlayOpacity}
                    onChangeOpacity={onChangeOverlayOpacity}
                    blur={overlayBlur}
                    onChangeBlur={onChangeOverlayBlur}
                    minOpacity={minOverlayOpacity}
                    maxBlur={maxOverlayBlur}
                  />
                )}
              </>
            )}
            {/* FluidWallpapers is a Windows app: Linux is not pointed to
                something it cannot install. */}
            {sceneLookId && !runsOnLinux() && (
              <FluidWallpapersMenuLine
                sceneLookId={sceneLookId}
                onChoose={() => setIsOpen(false)}
              />
            )}
          </Group>

          <Group
            title={t(SETTINGS_GROUP_TITLE.picture)}
            // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
            {...groupProps('picture')}
          >
            {/* Every curve the plot draws, and the EQ's labels, a switch of its
              own, like the wave's and the grid's below (Ivan, 2026-11-16: "do
              the curves like the wave and grid thing"). Data-driven like the
              strip above the graph, in the order APO applies the layers; none
              over a look that draws no curves. Ctrl+W still walks their
              arrangements from the keyboard, Ctrl+S back. */}
            {curveToggles.map(({ curve, label }) => (
              <ViewMenuSwitch
                key={curve}
                icon={
                  <path d="M1.5 11c2.2 0 3-6 5.2-6s3 6 5.2 6 2.6-3 2.6-3" />
                }
                name={label}
                isOn={!hiddenCurves.includes(curve)}
                isDisabled={!isResponseAvailable}
                onToggle={() => onToggleCurve(curve)}
              />
            ))}
            {curveToggles.length > 0 && (
              <ViewMenuSwitch
                icon={<path d="M2 2.5h12v7H9l-3 3v-3H2zM5 5h6M5 7h4" />}
                name={t('graph.switch.eqLabels')}
                isOn={!bandLabelsHidden}
                isDisabled={!isResponseAvailable}
                onToggle={toggleGraphBandLabels}
              />
            )}
            {/* The corner block naming the curves (`GraphCornerLegend`), its
              switch beside the EQ labels' (Ivan, 2026-11-16). */}
            {curveToggles.length > 0 && (
              <ViewMenuSwitch
                icon={
                  <path d="M2.5 4h2M2.5 8h2M2.5 12h2M7 4h6.5M7 8h6.5M7 12h6.5" />
                }
                name={t('graph.switch.legend')}
                isOn={!legendHidden}
                isDisabled={!isResponseAvailable}
                onToggle={toggleGraphLegend}
              />
            )}

            <ViewMenuSwitch
              icon={
                <path d="M1.5 8c1.6 0 1.6-4 3.2-4s1.6 8 3.2 8 1.6-8 3.2-8 1.6 4 3.2 4" />
              }
              name={t('graph.switch.wave')}
              isOn={!isWaveHidden}
              isDisabled={!isResponseAvailable}
              onToggle={onToggleWave}
            />

            {/* The paper, rather than what is drawn on it. Solo above hides the
              other curves and keeps the scale, which is what reading a trace
              needs; this takes the scale away too, for when the graph has
              stopped being a measurement and become a visualiser. */}
            <ViewMenuSwitch
              icon={
                <path d="M2.5 2.5h11v11h-11zM2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11" />
              }
              name={t('graph.switch.grid')}
              isOn={!isGridHidden}
              onToggle={onToggleGrid}
            />
            {/* The scale the grid is drawn to, under the grid's own switch:
              the frequency range and the analyser's slope. */}
            <GraphScaleChoices
              isGridHidden={isGridHidden}
              hasScene={Boolean(sceneLookId)}
            />

            {/* The meter is not on the plot, and it is here anyway.
              This menu is where every "show me less" switch already lives, and
              a second menu elsewhere for one more toggle is worse than one
              slightly broad menu. It is remembered across every view mode
              rather than per mode: the sidebar is the same in all three, so a
              control that came back on a mode change would only ever be
              surprising. */}
            {/* Not in full screen, where the meter is not shown (Ivan,
                2026-11-18: "the level meter is not an option in full screen
                on any view, because we don't show the meter there"). */}
            {isMeterOffered && (
              <ViewMenuSwitch
                icon={<path d="M6 13.5V2.5h4v11zM6 8.5h4" />}
                name={t('graph.switch.meter')}
                isOn={!isMeterHidden}
                onToggle={onToggleMeter}
              />
            )}

            {/* Continuous controls replace the three-stop Ctrl+B size mode. The
              old control mixed plot margins with wave amplitude, which made
              none of its three labels a complete description of what moved.
              These stay open while dragged so the graph remains the readout.

              Offered in the two big modes, and in the pane only while a Plus
              visualizer is on it. The graph in its pane shares the card with
              the response curves, the band handles and the legends: it is a
              measurement, it uses the whole plot, and a control for making it
              shorter there is a control for making the reading worse. A
              visualizer is the picture rather than a reading, and where its
              band stands is the thing being looked at. Every mode writes one
              shared value, so what is set out here is what the pane draws
              with. A visualizer that reserves its own band has both act
              inside that band (`liveLevelScaleFor`). */}
            {(view !== 'normal' || sceneLookId) && (
              <>
                <label
                  className={`graph-view-menu__slider${
                    isWaveHidden ? ' is-disabled' : ''
                  }`}
                  htmlFor="graph-wave-height"
                  title={t('graph.waveHeightHint')}
                >
                  <Icon>
                    <path d="M8 2.5v11M5.4 5.1L8 2.5l2.6 2.6M5.4 10.9L8 13.5l2.6-2.6" />
                  </Icon>
                  <span>{t('graph.waveHeight')}</span>
                  {/* The three snap points, drawn as ticks on the track so the
                thumb is seen to land on something. */}
                  <span className="graph-view-menu__track">
                    {PERCENT_SNAPS.map((snap) => (
                      <i
                        key={snap}
                        className="graph-view-menu__snap"
                        style={
                          {
                            '--snap-frac':
                              (snap - MIN_GRAPH_WAVE_HEIGHT * 100) /
                              (100 - MIN_GRAPH_WAVE_HEIGHT * 100),
                          } as CSSProperties
                        }
                        aria-hidden
                      />
                    ))}
                    <input
                      id="graph-wave-height"
                      type="range"
                      // Named here, not by the label around it: the label now
                      // carries the reading as well, and a slider's name is
                      // what it is, never what it is set to.
                      aria-label={t('graph.waveHeight')}
                      min={MIN_GRAPH_WAVE_HEIGHT * 100}
                      max={100}
                      step={1}
                      value={Math.round(waveHeight * 100)}
                      style={rangeFill(
                        Math.round(waveHeight * 100),
                        MIN_GRAPH_WAVE_HEIGHT * 100,
                        100,
                      )}
                      disabled={isWaveHidden}
                      onChange={(event) =>
                        onChangeWaveHeight(
                          snapPercent(Number(event.target.value)) / 100,
                        )
                      }
                    />
                  </span>
                  <span className="graph-view-menu__value" aria-hidden>
                    {t('graph.scene.percent', {
                      percent: String(Math.round(waveHeight * 100)),
                    })}
                  </span>
                </label>

                <label
                  className={`graph-view-menu__slider${
                    isWavePositionLocked ? ' is-disabled' : ''
                  }`}
                  htmlFor="graph-wave-position"
                  title={t('graph.wavePositionHint')}
                >
                  <Icon>
                    <path d="M2 3h12M2 8h12M2 13h12M8 12.5V8.8M5.8 11l2.2 2.2 2.2-2.2" />
                  </Icon>
                  <span>{t('graph.wavePosition')}</span>
                  <input
                    id="graph-wave-position"
                    type="range"
                    aria-label={t('graph.wavePosition')}
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(wavePosition * 100)}
                    style={rangeFill(Math.round(wavePosition * 100), 0, 100)}
                    disabled={isWavePositionLocked}
                    onChange={(event) =>
                      onChangeWavePosition(Number(event.target.value) / 100)
                    }
                  />
                  <span className="graph-view-menu__value" aria-hidden>
                    {t('graph.scene.percent', {
                      percent: String(Math.round(wavePosition * 100)),
                    })}
                  </span>
                </label>

                {/* Back to the wave the scene was built around.

                    A Plus scene is composed against one — the band its
                    spectrum is drawn in, the room its subject stands in — so
                    it travels with the scene, and the two sliders above open
                    on it. A listener's own wins and is kept for that scene
                    alone; this is the way back, and it is here only while
                    there is something to go back to. The same shape and the
                    same wording as the rows that put a scene's own controls
                    and its own timing back. */}
                {onRestoreWave && (
                  <button
                    type="button"
                    role="menuitem"
                    title={t('graph.scene.ownWaveHint')}
                    onClick={onRestoreWave}
                  >
                    <Icon>
                      <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9" />
                      <path d="M2.2 2.4v3.4h3.4" />
                    </Icon>
                    <span>{t('graph.scene.ownWave')}</span>
                  </button>
                )}
              </>
            )}

            {/* Nothing to turn over when there is no wave: greyed rather
              than removed, so the row does not come and go as the wave is
              switched. Not for a Plus visualizer: it is built around its own
              band and takes the wave's height and position, never its
              orientation, which turned a scene upside down or halved it.
              Ctrl+I still steps through the four. */}
            {!sceneLookId && (
              <ChoiceRow
                icon={<path d="M2 8h12M5 5l-3 3 3 3M11 5l3 3-3 3" />}
                name={t('graph.orientation.title')}
              >
                {ORIENTATION_ORDER.map((choice) => {
                  const isChosen = waveOrientation === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      role="radio"
                      aria-checked={isChosen}
                      className={`segmented__option${
                        isChosen ? ' is-selected' : ''
                      }`}
                      title={`${t(ORIENTATION_HINT[choice])} (Ctrl+I)`}
                      disabled={isWaveHidden}
                      onClick={() => setWaveOrientation(choice)}
                    >
                      {t(ORIENTATION_CHOICE[choice])}
                    </button>
                  );
                })}
              </ChoiceRow>
            )}
          </Group>

          <Group
            title={t(SETTINGS_GROUP_TITLE.visualizer)}
            // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
            {...groupProps('visualizer')}
          >
            {/* Left open on purpose — see `choose` above. */}
            <button
              type="button"
              role="menuitem"
              disabled={isWaveHidden}
              onClick={() => onCycleLook(1)}
            >
              <Icon>
                <path d="M6 3.5l4 4.5-4 4.5" />
              </Icon>
              <span>{t('graph.style.next')}</span>
              <kbd>Space</kbd>
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={isWaveHidden}
              onClick={() => onCycleLook(-1)}
            >
              <Icon>
                <path d="M10 3.5l-4 4.5 4 4.5" />
              </Icon>
              <span>{t('graph.style.previous')}</span>
              <kbd>Ctrl+Space</kbd>
            </button>

            {/* How the camera is moved: one choice for every scene, shown
              while the one on the graph can be turned. */}
            {sceneLookId && <SceneCameraMenu />}
          </Group>

          {/* Standard looks use the same GPU engine, with their own saved
              drawing choices. Gating this on a Plus id hid their controls. */}
          <Group
            // Named for the scenes whatever look is on: the drawing choices are
            // the GPU engine's, and the standard looks are drawn by it too
            // (Ivan, 2026-11-16: "how the scenes are drawn, not the styles").
            title={`${t(SETTINGS_GROUP_TITLE.drawing)} · ${t('graph.family.scenes')}`}
            // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
            {...groupProps('drawing')}
          >
            <ScenePerformanceMenu group={sceneLookId ? 'plus' : 'standard'} />
          </Group>

          {/* Two sliders, in the menu rather than in the strip beside it.

              They lived in the row for a good reason — they are judged by
              looking at what they affect, not by reading a number — and the
              menu keeps that: it opens over the graph, so the picture is still
              on screen while either is dragged.

              What they cost out there was the whole row. They are by some way
              the widest things in it, they appear only in full screen, and the
              row is right-aligned — so arriving in the mode shoved every other
              control left, and on a narrow window pushed them under the
              waveform. A menu has vertical space to spend and the strip has
              none.

              Both of the larger modes, not full screen alone. They were full
              screen only, on the reasoning that it is the only mode where the
              card has anything behind it — and that is not what the stylesheet
              says. `--graph-overlay-opacity` and `--graph-overlay-filter` are
              read under `.center-workspace.is-graph-full`, which is set for
              expanded as well: the card floats over whichever editor is open
              and these two decide how much of it comes through. Offering the
              sliders in one of the two modes they work in was already odd
              while the value was shared, because full screen could at least set
              it for both. Now that each mode keeps its own it would be a
              setting expanded has and cannot reach. */}
        </div>
      </AnchoredMenu>
    </div>
  );
};

export default GraphViewMenu;
