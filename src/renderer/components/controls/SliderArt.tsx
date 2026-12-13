/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import ControlLayers from '../../store/ControlLayers';
import { ownedSlider, packIdOf } from '../../utils/controlPack';
import type { TSliderHandle } from '../../utils/sliderHandle';
import '../../styles/ControlsPicker.scss';

interface ISliderArtProps {
  handle: TSliderHandle;
  /** Where the handle stands on its travel, 0 at the foot to 1 at the head. */
  at: number;
  /** The band's colour; the accent when unset. */
  colour?: string;
}

/**
 * A slider as the picker shows one (`ControlsPicker`): its rail, and where
 * there is room for them (the sample) its scale and its mark at 0 dB, the
 * fill from its middle to the handle, and the handle at the size it has on
 * the EQ page, the listener's own size included. A picture, not a control:
 * nothing here can be held.
 *
 * A Store handle is its pack's layers in its cap, on its pack's rail
 * (`ControlLayers`, `controlsPackCss.ts`), as the EQ page draws it. The
 * round handle and the fader cap are drawn by the slider's own handle
 * there, a quarter turn from the screen, which only a slider has, so here
 * they are drawn again upright (`_controlsArt.scss`), as the amp draws them
 * for its faders.
 */
const SliderArt = ({ handle, at, colour }: ISliderArtProps) => {
  const worn = ownedSlider(handle);
  const id = packIdOf(handle);
  // A pack the account has not got is drawn as the fader cap, the app's default.
  let box = 'rect';
  if (worn) {
    box = worn.part.box;
  } else if (id === undefined) {
    box = handle;
  }
  const pack = worn && id ? ` slider-art--pk-${id}` : '';
  return (
    <span
      className={`slider-art slider-art--${box}${pack}`}
      style={{ '--art-at': at, '--cap-c': colour } as CSSProperties}
      aria-hidden="true"
    >
      <span className="slider-art__ticks" />
      <span className="slider-art__zero" />
      <span className="slider-art__groove" />
      <span className="slider-art__fill" />
      <span
        className={`slider-art__cap slider-art__cap--${worn ? 'pack is-drawn' : box}`}
      >
        {worn && (
          <ControlLayers pack={worn.pack} part="c" layers={worn.part.cap} />
        )}
      </span>
    </span>
  );
};

export default SliderArt;
