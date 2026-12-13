/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId, useLayoutEffect, useRef, type Ref } from 'react';
import Chevron from '../../icons/Chevron';
import { useTranslation } from '../../utils/I18nContext';
import { useKnobDesign, type TKnobDesign } from '../../utils/knobDesign';
import { useSliderHandle, type TSliderHandle } from '../../utils/sliderHandle';
import MenuPreferenceIcon from '../MenuPreferenceIcon';
import KnobArt from './KnobArt';
import SliderArt from './SliderArt';
import { controlName } from './controlNames';
import '../../styles/ControlsPicker.scss';

/** The row as it looks, told what the window wears. */
export function ControlsRowFace({
  handle,
  design,
  keyRef,
  onOpen,
}: {
  handle: TSliderHandle;
  design: TKnobDesign;
  keyRef?: Ref<HTMLButtonElement>;
  onOpen?: (from: HTMLElement) => void;
}) {
  const { t, locale } = useTranslation();
  const label = useId();
  const wearing = `${controlName(handle, t, locale)} · ${controlName(design, t, locale)}`;
  return (
    <div className="menu-preference">
      <MenuPreferenceIcon name="sliders" />
      <span id={label} className="menu-preference__label">
        {t('controls.title')}
      </span>
      <button
        ref={keyRef}
        type="button"
        role="menuitem"
        aria-haspopup="true"
        aria-label={`${t('controls.title')}: ${wearing}`}
        title={t('controls.open')}
        className="controls-row"
        onClick={(event) => onOpen?.(event.currentTarget)}
      >
        <SliderArt handle={handle} at={0.5} />
        <KnobArt design={design} progress={66} />
        <Chevron className="controls-row__go" />
      </button>
    </div>
  );
}

interface IControlsRowProps {
  /** Pressed: open the picker. Handed the key itself, to measure from. */
  onOpen: (from: HTMLElement) => void;
  /** Whether the picker was just left: the keyboard comes back to this key. */
  takesFocus?: boolean;
}

/**
 * Controls, as a row of the settings in the titlebar's menu and in the
 * amp's: the sliders' handle and the dials' look, each drawn as it is worn,
 * and a press opens the picker that changes them (`ControlsPicker`). It
 * stands where "EQ sliders" stood with its two keys, round and rectangle,
 * since the handles and the knobs came to be chosen from the Store as well
 * (Ivan, 2026-12-11: "have a nice setting to change them").
 */
const ControlsRow = ({ onOpen, takesFocus = false }: IControlsRowProps) => {
  const handle = useSliderHandle();
  const design = useKnobDesign();
  const key = useRef<HTMLButtonElement>(null);

  // Before the paint, so the row is never seen without the focus it had
  // when the picker was opened from it.
  useLayoutEffect(() => {
    if (takesFocus) {
      key.current?.focus({ preventScroll: true });
    }
  }, [takesFocus]);

  return (
    <ControlsRowFace
      handle={handle}
      design={design}
      keyRef={key}
      onOpen={onOpen}
    />
  );
};

export default ControlsRow;
