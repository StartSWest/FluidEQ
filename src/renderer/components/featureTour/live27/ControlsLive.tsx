/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useContext } from 'react';
import AppIconTintSwitch from '../../../graph/AppIconTintSwitch';
import WindowBrightnessSlider from '../../../graph/WindowBrightnessSlider';
import WindowTintSlider from '../../../graph/WindowTintSlider';
import { SLIDER_HANDLES } from '../../../utils/sliderHandle';
import type { TSliderSize } from '../../../utils/sliderSize';
import { SLIDER_SIZES } from '../../../utils/sliderSize';
import ControlsPickerFace, {
  type TControlsTrying,
} from '../../controls/ControlsPickerFace';
import { ControlsRowFace } from '../../controls/ControlsRow';
import { TourClock } from '../useTourFrames';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourActionsMenu from './window/TourActionsMenu';
import TourEqPage from './window/TourEqPage';
import TourMenuAt from './window/TourMenuAt';

/**
 * Controls, walked from the menu at the top of the window: its row, the
 * picker in the menu's own column, the round handle tried on the sample and
 * worn, the handles made larger, and the way to the Store's knobs and
 * sliders, which join the app's own there (Ivan, 2026-12-12: "also sliders
 * and knobs we need them on store").
 */
const MENU_KEY = '.tour-window__bar .actions-menu > button';
const PANEL = '.actions-menu__panel';
const LOOK = `${PANEL} .is-look`;
const SAMPLE = '.controls-sample';
const SLIDERS = '.controls-picker__grid[data-group="sliders"]';
const SLIDER = 'round';
const SLIDER_TILE = `${SLIDERS} .controls-tile:nth-child(${SLIDER_HANDLES.indexOf(SLIDER) + 1})`;
const SIZE: TSliderSize = 'l';
const SIZE_KEY = `.controls-picker__size-key:nth-child(${SLIDER_SIZES.indexOf(SIZE) + 1})`;
const STORE = '.controls-picker__store';
export const CONTROLS_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.4, spot: MENU_KEY, press: 'left' },
  {
    point: 1,
    seconds: 2.6,
    focus: PANEL,
    spot: '.controls-row',
    press: 'left',
  },
  { point: 2, seconds: 2.2, focus: LOOK, spot: SLIDERS },
  { point: 2, seconds: 2.4, focus: LOOK, spot: SLIDER_TILE, press: 'left' },
  { point: 2, seconds: 2.4, focus: LOOK, spot: SIZE_KEY, press: 'left' },
  { point: 3, seconds: 2.4, focus: LOOK, spot: SAMPLE },
  { point: 3, seconds: 3.4, focus: LOOK, spot: STORE },
];
const MENU_OPEN = 1;
const PICKING = 2;
const ON_SLIDER = 3;
const SLIDER_WORN = 4;
const SIZED = 5;
/** The round handle worn at its larger size, the way to the Store under it. */
export const CONTROLS_STILL = SIZED;

const tryingAt = (shot: number): TControlsTrying | undefined =>
  shot === ON_SLIDER ? { kind: 'slider', look: SLIDER } : undefined;

const nothing = () => undefined;

export default function ControlsLive({ shot }: IWalkDrawingProps) {
  const { isPaused } = useContext(TourClock);
  const handle = shot >= SLIDER_WORN ? SLIDER : 'rect';
  const design = 'classic';
  const look =
    shot >= PICKING ? (
      <ControlsPickerFace
        handle={handle}
        design={design}
        size={shot >= SIZED ? SIZE : 'm'}
        trying={tryingAt(shot)}
        isLive={!isPaused}
        onStore={nothing}
      />
    ) : (
      <div className="actions-menu__prefs">
        <div className="actions-menu__sliders">
          <WindowBrightnessSlider />
          <WindowTintSlider />
          <AppIconTintSwitch />
        </div>
        <ControlsRowFace handle={handle} design={design} />
      </div>
    );
  return (
    <TourEqPage
      over={
        shot >= MENU_OPEN && (
          <TourMenuAt target={MENU_KEY} at="under">
            <TourActionsMenu look={look} />
          </TourMenuAt>
        )
      }
    />
  );
}
