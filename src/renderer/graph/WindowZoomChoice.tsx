/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ZOOM_STEPS } from '../../common/windowZoomSteps';
import { useTranslation } from '../utils/I18nContext';
import {
  chooseWindowZoomStep,
  useWindowZoomStep,
} from '../utils/windowZoomStep';

/**
 * The window's zoom, as one of four sizes in the main menu's Look column
 * (Ivan, 2026-12-16: "lets add zoom on look menu in main menu", then "add
 * some cool steps zoom 75% 100% 125% 150%"): the same zoom Ctrl and +, −
 * and 0 move, which the row follows, and never a second one
 * (`main/windowZoom.ts`). A row of the sliders' own grid, like the other
 * choices there. Each size keeps its width whichever is chosen, so nothing
 * moves as the window is zoomed (the menu itself is zoomed with it).
 */
const WindowZoomChoice = () => {
  const { t } = useTranslation();
  const step = useWindowZoomStep();
  const name = t('graph.windowLook.zoom');
  return (
    <div
      className="graph-view-menu__slider graph-view-menu__slider--switch window-zoom"
      title={t('graph.windowLook.zoomHint')}
    >
      <svg className="graph-view-menu__icon" viewBox="0 0 16 16" aria-hidden>
        <circle cx="7" cy="7" r="4.5" />
        <path d="M10.3 10.3 13.5 13.5M5 7h4M7 5v4" />
      </svg>
      <span>{name}</span>
      <span
        className="segmented graph-view-menu__choice window-zoom__steps"
        role="radiogroup"
        aria-label={name}
      >
        {ZOOM_STEPS.map((one) => {
          const isChosen = one === step;
          return (
            <button
              key={one}
              type="button"
              role="radio"
              aria-checked={isChosen}
              className={`segmented__option${isChosen ? ' is-selected' : ''}`}
              onClick={() => chooseWindowZoomStep(one)}
            >
              {t('graph.windowLook.zoomStep', { percent: one })}
            </button>
          );
        })}
      </span>
    </div>
  );
};

export default WindowZoomChoice;
