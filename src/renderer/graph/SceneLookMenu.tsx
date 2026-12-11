/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import useChatPopover from '../studio/chat/useChatPopover';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import { useFoldedGroups } from './GraphViewMenuFrame';
import GraphViewSceneGroups from './GraphViewSceneGroups';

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
 */
export default function SceneLookMenu({
  lookId,
  isDisabled,
}: {
  lookId: string;
  /** No scene on the plot to change: the wave off, or it is still coming. */
  isDisabled: boolean;
}) {
  const { t } = useTranslation();
  const menu = useChatPopover();
  const { groupProps } = useFoldedGroups();
  const isOpen = menu.isOpen && !isDisabled;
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
        onClick={menu.toggle}
      >
        {t('graph.design.edit')}
      </button>
      <AnchoredMenu
        anchor={menu.anchor}
        isOpen={isOpen}
        className="graph-view-menu__list scene-look-menu"
        ariaLabel={t('graph.design.edit')}
      >
        <GraphViewSceneGroups lookId={lookId} groupProps={groupProps} />
      </AnchoredMenu>
    </>
  );
}
