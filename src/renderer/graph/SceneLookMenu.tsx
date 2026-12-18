/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import useChatPopover from '../studio/chat/useChatPopover';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import { useFoldedGroups } from './GraphViewMenuFrame';
import GraphViewSceneGroups from './GraphViewSceneGroups';
import {
  LOOK_BAR_EXIT,
  LOOK_BAR_GAP,
  claimLookBarEditor,
  useLookBar,
  useLookBarEditorOwner,
} from './lookBar';
import useLookBarFrame, { LOOK_BAR_MIN_HEIGHT } from './lookBarFrame';
import EditLookKeyFace from './EditLookKeyFace';

/**
 * "Edit look" on the look's own bar, while a scene is the look: what that
 * scene lets its listener change - its controls, its colours, how it answers
 * the music, its elements and the window's colours. They were groups in the
 * middle of the View menu, which is the graph's, and made it twice the
 * window's height (Ivan, 2026-12-11: "remove the plus wave settings from the
 * view menu and create a new menu in the wave option bar, like New look"). A
 * style has its designer in this place.
 *
 * Over everything (`AnchoredMenu`), not inside the graph's card as View's
 * list is: the bar stands at the plot's foot, and under a page the plot is a
 * strip at the window's own foot, which left the list a third of its height
 * and its first rows under the card's tabs. It stays open while its sliders
 * move, the picture being where they are judged.
 *
 * On the graph it is one panel with the bar, as wide as the gallery the bar
 * opens into (Ivan, 2026-12-11: "needs to be wide as the option bar";
 * `lookBar.ts`): under the bar, off the picture, or over it while the gallery
 * is under it.
 */
export default function SceneLookMenu({
  lookId,
  isDisabled,
  isHidden = false,
}: {
  lookId: string;
  /** No scene on the plot to change: the wave off, or it is still coming. */
  isDisabled: boolean;
  /** The wave is off: there will be none. */
  isHidden?: boolean;
}) {
  const { t } = useTranslation();
  const bar = useLookBar();
  const menu = useChatPopover(bar?.editor.anchor ?? null);
  const { groupProps } = useFoldedGroups();
  // Open through a step to another scene: gone while that one loads, the bar
  // shut and opened again at every step.
  const isOpen = menu.isOpen && !isHidden;
  const frame = useLookBarFrame(isOpen);
  // The bar's editor side is one menu's at a time (`lookBar.ts`): View
  // taking it shuts this.
  const owner = useLookBarEditorOwner();
  useEffect(() => {
    if (menu.isOpen && owner !== 'scene') {
      menu.close();
    }
  }, [menu, owner]);
  return (
    <>
      <button
        ref={menu.setAnchor}
        type="button"
        className={`graph-solo${isOpen ? ' is-on' : ''}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        disabled={isDisabled}
        title={t('studio.settings.title')}
        onClick={() => {
          if (!menu.isOpen) {
            claimLookBarEditor('scene');
          }
          menu.toggle();
        }}
      >
        <EditLookKeyFace label={t('graph.design.edit')} />
      </button>
      <AnchoredMenu
        anchor={bar ? bar.editor.anchor : menu.anchor}
        isOpen={isOpen}
        className={`graph-view-menu__list scene-look-menu${
          bar ? ` ${bar.editor.className}` : ''
        }`}
        ariaLabel={t('graph.design.edit')}
        align={bar ? 'center' : undefined}
        frame={bar ? frame : undefined}
        frameGap={bar ? LOOK_BAR_GAP : undefined}
        minFrameHeight={LOOK_BAR_MIN_HEIGHT}
        fitFrame
        onPlace={bar?.editor.onPlace}
        exitName={bar ? LOOK_BAR_EXIT : undefined}
        style={bar?.editor.style}
      >
        <div className="scene-look-menu__scroll">
          <GraphViewSceneGroups lookId={lookId} groupProps={groupProps} />
        </div>
      </AnchoredMenu>
    </>
  );
}
