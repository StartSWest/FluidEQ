/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import AutoCycleIcon from '../icons/AutoCycleIcon';
import Chevron from '../icons/Chevron';
import useChatPopover from '../studio/chat/useChatPopover';
import {
  GRAPH_AUTO_CYCLE_INTERVALS,
  saveGraphAutoCycle,
  useGraphAutoCycleSeconds,
} from '../utils/graphAutoCycle';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import '../styles/SceneChoice.scss';

/**
 * Auto, in the look picker's bar (Ivan, 2026-11-28: "show the auto next for
 * viz inside the menu in the amp and full ui"). The amp had no way to set it
 * at all: its stage runs the cycle (`PlayerHero`) and the only control sat at
 * the graph's foot, out of sight behind the player.
 *
 * The same setting as the graph's foot (`GraphAutoCycle`), read and written
 * through the one store (`graphAutoCycle.ts`), never a copy of its own: a
 * change here is what the foot shows, and the other way round. It runs no
 * cycle — the graph and the stage do — and needs no hold: the picker is open
 * whenever this is on screen, and the open picker already holds the cycle.
 *
 * Dressed as the Sort beside it and opening the same menu, an AnchoredMenu,
 * so a press in it is inside a menu and leaves the picker open and Escape
 * shuts this list first. Lit in the accent while Auto is counting, so the
 * state reads before the words do.
 */
export default function LookPickerAuto() {
  const { t } = useTranslation();
  const menu = useChatPopover();
  const seconds = useGraphAutoCycleSeconds();
  const labelOf = (value: number) =>
    value === 0
      ? t('graph.autoSwitch.off')
      : t('graph.autoSwitch.every', { seconds: value });
  const name = t('graph.autoSwitch.label');
  return (
    <>
      <button
        ref={menu.setAnchor}
        type="button"
        className={`look-picker__sort look-picker__auto${
          seconds > 0 ? ' is-on' : ''
        }`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        aria-label={`${name}: ${labelOf(seconds)}`}
        title={name}
        onClick={menu.toggle}
      >
        <AutoCycleIcon className="look-picker__auto-icon" />
        {/* Every interval's words in one cell, only the current one seen:
            the button keeps the widest one's width, so choosing another
            interval never nudges the bar (the button is named by its
            aria-label, so the unseen words are not read either). */}
        <span className="look-picker__auto-text" aria-hidden>
          {GRAPH_AUTO_CYCLE_INTERVALS.map((each) => (
            <span
              key={each}
              className={each === seconds ? 'is-shown' : undefined}
            >
              {labelOf(each)}
            </span>
          ))}
        </span>
        <Chevron className="arrow" />
      </button>
      <AnchoredMenu
        anchor={menu.anchor}
        isOpen={menu.isOpen}
        role="menu"
        className="scene-choice__menu"
        ariaLabel={name}
        align="right"
      >
        {/* The full name over the choices, so the menu says what it sets
            without the button's "Auto:" on every line. */}
        <span className="look-picker__auto-heading" aria-hidden>
          {name}
        </span>
        {GRAPH_AUTO_CYCLE_INTERVALS.map((each) => (
          <button
            key={each}
            type="button"
            role="menuitemradio"
            aria-checked={each === seconds}
            className={`scene-choice__item${each === seconds ? ' is-chosen' : ''}`}
            onClick={() => {
              menu.close();
              saveGraphAutoCycle(each);
            }}
          >
            <span className="scene-choice__mark" aria-hidden />
            <span className="scene-choice__name">
              {each === 0
                ? t('graph.autoSwitch.choiceOff')
                : t('graph.autoSwitch.choiceEvery', { seconds: each })}
            </span>
          </button>
        ))}
      </AnchoredMenu>
    </>
  );
}
