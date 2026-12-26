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
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import KaraokePaneSplitter from '../karaoke/KaraokePaneSplitter';
import {
  applyDspSettings,
  persistDspSettings,
  useDspEngineState,
  useDspSettings,
} from '../dsp/store';
import {
  clampToWindow,
  commitPaneSizes,
  foldsGraphBelow,
  getEditorHeight,
  setEditorHeight,
  useEditorHeight,
} from '../utils/paneSizes';
import { holdLayouts } from '../utils/layoutHold';
import { DspPanelPage } from '../workspacePages';
import DspPausedForGame from '../games/DspPausedForGame';
import { useLoadedGame } from '../games/gameSoundStore';
import { useSoundingGame } from '../games/useGameSound';
import PresetEditStrip from '../eq/ownPresets/PresetEditStrip';

/**
 * The DSP page, subscribed to the rack's settings itself.
 *
 * The settings live in the DSP store because the engine that consumes them
 * runs inside `LibraryPlayerContext`; reading them here rather than in
 * `AppContent` is the other half of that. The root used to read them for this
 * one prop, and the store publishes on every step of a knob, so every drag
 * re-rendered the whole window — titlebar, both side columns, the chart and
 * any mounted player — for a page that is one leaf of it.
 */
export const DspPage = memo(
  ({ onOpenEngineDialog }: { onOpenEngineDialog: () => void }) => {
    const settings = useDspSettings();
    const engineState = useDspEngineState();
    const game = useSoundingGame();
    const { musicDsp } = useLoadedGame();
    // A game's own sound is tuned in the Gaming Lab alone; while it is on,
    // this page says the music rack is paused instead of editing the game's.
    // A preset of the listener's opened meanwhile keeps its strip over the
    // notice: its edit lives on this page alone, and without the strip a copy
    // begun while a game played had no Save and no Discard anywhere.
    if (game) {
      return (
        <>
          <PresetEditStrip />
          <DspPausedForGame gameName={game.name} musicDsp={musicDsp} />
        </>
      );
    }
    // Over the page while one of the listener's presets is open: this page
    // is that preset's curve and rack meanwhile, and the strip is the way to
    // Save or Discard it (own presets, Direction A; "One Curve filter").
    return (
      <>
        <PresetEditStrip />
        <DspPanelPage.Page
          settings={settings}
          onChange={applyDspSettings}
          onCommit={persistDspSettings}
          engineState={engineState}
          onOpenEngineDialog={onOpenEngineDialog}
        />
      </>
    );
  },
);

/**
 * The pane above the graph, sized by the divider.
 *
 * Its height is read here and nowhere above. The store publishes on every
 * pixel of a divider drag and on every resize of the column, and read in
 * `AppContent` it re-rendered the whole window for one number each time. The
 * children are built by the root and handed down, so they keep their identity
 * and React passes over them when only the height moves.
 */
export const MiddleContent = ({
  paneKey,
  isSized,
  children,
}: {
  paneKey: string;
  isSized: boolean;
  children: ReactNode;
}) => {
  const editorHeight = useEditorHeight(paneKey);
  return (
    <div
      className="middle-content"
      // What the divider actually sets: the height of everything above the
      // graph, on every tab. It used to be a ceiling on the EQ tab so the card
      // could hug its content — see App.scss for why one handle behaving
      // differently depending on the open tab was not worth what it bought.
      style={
        isSized
          ? ({ '--editor-height': `${editorHeight}px` } as CSSProperties)
          : undefined
      }
    >
      {children}
    </div>
  );
};

/**
 * What a drag on the divider does to the pane it moves, and whether one is
 * under way.
 */
export const useGraphPaneResize = (
  paneKey: string,
  isGraphFirst: boolean,
  onFoldGraph: () => void,
) => {
  // The editor's height when the drag began, so every move is measured from
  // one fixed point rather than accumulated.
  const graphDragStart = useRef(0);
  // Read by the player, which has to stop swallowing pointer events for the
  // length of a drag — see VideoBrowser.scss.
  const [isResizingPanes, setIsResizingPanes] = useState(false);
  // The graph and the page draw once, where the hand lets go.
  const letGo = useRef<() => void>(undefined);
  useEffect(() => () => letGo.current?.(), []);
  // A graph under the page put away by dragging the seam to the column's
  // foot (Ivan's pick A, 2026-12-05: "the page takes the whole card"). The
  // ref is what the drag's end reads; the state is what the column draws
  // while the pointer is still down, so letting go is never a surprise.
  const isFoldingRef = useRef(false);
  const [isFoldingGraph, setIsFoldingGraph] = useState(false);

  const handleGraphResizeStart = useCallback(() => {
    graphDragStart.current = getEditorHeight(paneKey);
    isFoldingRef.current = false;
    setIsResizingPanes(true);
    letGo.current?.();
    letGo.current = holdLayouts();
  }, [paneKey]);

  /**
   * Move the divider.
   *
   * What is set is the page's pane — the graph simply takes what is left.
   * With the graph under the page, dragging down gives the page more and the
   * graph less; with the graph above it (`isGraphFirst`) the page is under the
   * divider, so dragging down gives it LESS. Either way the handle goes where
   * it is carried, and both ends of the drag stay live because the pane being
   * sized is the one whose content can actually vary.
   *
   * Only a graph under its page folds: the EQ page's graph is the page's
   * own head, and its switch is the one way to put it away.
   */
  const handleGraphResizeDrag = useCallback(
    (deltaY: number) => {
      const asked = graphDragStart.current + (isGraphFirst ? -deltaY : deltaY);
      setEditorHeight(clampToWindow(asked), paneKey);
      const folds = !isGraphFirst && foldsGraphBelow(asked);
      isFoldingRef.current = folds;
      setIsFoldingGraph(folds);
    },
    [paneKey, isGraphFirst],
  );

  const handleGraphResizeEnd = useCallback(() => {
    setIsResizingPanes(false);
    if (isFoldingRef.current) {
      isFoldingRef.current = false;
      setIsFoldingGraph(false);
      // The split goes back to where the drag found it, so the switch brings
      // the graph back at the height it had rather than at its floor, where
      // the drag had pinned it on its way out.
      setEditorHeight(graphDragStart.current, paneKey);
      onFoldGraph();
    }
    commitPaneSizes();
    letGo.current?.();
  }, [paneKey, onFoldGraph]);

  return {
    isResizingPanes,
    isFoldingGraph,
    handleGraphResizeStart,
    handleGraphResizeDrag,
    handleGraphResizeEnd,
  };
};

interface IGraphDividerProps {
  paneKey: string;
  ariaLabel: string;
  onStart: () => void;
  onDrag: (deltaY: number) => void;
  onEnd: () => void;
}

/**
 * How much of the workspace the editor currently has, as a percentage. Only
 * for the divider's `aria-valuenow` — a pixel height means nothing read out
 * loud without also knowing how tall the window is.
 */
const useEditorSharePercent = (paneKey: string) =>
  Math.round(
    (useEditorHeight(paneKey) / Math.max(1, window.innerHeight)) * 100,
  );

/**
 * The divider between the graph and its page, on every page: the Library's
 * own splitter, its grip, size, colours and states (Ivan, 2026-11-16: "el
 * splitter debe verse como el de la lib"), since 2026-12-05 under the page
 * as well as above it, where the page and the graph became one card as the
 * EQ page's are (Ivan's pick A). The wrapper is the column's child that
 * `App.scss` orders and lays on the seam, and that `paneSizes.ts` measures.
 *
 * `foldHint` is shown, and said, while a drag would put the graph away on
 * release (`useGraphPaneResize`), under the grip on the graph it would hide.
 */
export const GraphPaneSplitter = ({
  paneKey,
  ariaLabel,
  foldHint,
  onStart,
  onDrag,
  onEnd,
}: IGraphDividerProps & { foldHint?: string }) => (
  <div className="graph-pane-splitter">
    <KaraokePaneSplitter
      orientation="horizontal"
      ariaLabel={ariaLabel}
      valuePercent={useEditorSharePercent(paneKey)}
      onStart={onStart}
      onDrag={onDrag}
      onEnd={onEnd}
    />
    {/* Always there, empty at rest: a live region is announced when its
        text changes, not when it arrives with the text already in it. */}
    <span className="graph-pane-splitter__fold" role="status">
      {foldHint}
    </span>
  </div>
);
