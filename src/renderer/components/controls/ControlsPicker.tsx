/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
} from 'react';
import { useLookStore } from '../../store/lookStoreState';
import { packChoice } from '../../utils/controlPack';
import { setKnobDesign, useKnobDesign } from '../../utils/knobDesign';
import { setSliderHandle, useSliderHandle } from '../../utils/sliderHandle';
import { setSliderPane, useSliderPane } from '../../utils/sliderPane';
import { setSliderSize, useSliderSize } from '../../utils/sliderSize';
import ControlsPickerFace, {
  type IStoreControls,
  type TControlsTrying,
} from './ControlsPickerFace';
import type { IControlsHold } from './controlsHold';

interface IControlsPickerProps {
  /** Back to the rows the picker was opened from. */
  onBack: () => void;
  /** The room it takes over, so the menu round it does not move. */
  hold?: IControlsHold;
  /**
   * Opens the Store at its knobs and sliders, where the window has the
   * Store: the full app's menu, and not the amp's.
   */
  onStore?: () => void;
}

/**
 * THE CONTROLS PICKER (Ivan, 2026-12-11: "have a nice setting to change
 * them"; 2026-12-12: "also sliders and knobs we need them on store").
 *
 * Every handle and every dial is drawn, live, as a tile: the app's own two
 * handles and its knob, and those from the Store the account has, in the
 * window's own colours, so what is picked is what is seen.
 * Reaching for a tile, with the pointer or the keyboard, tries it on the
 * little sample at the head, which sways while somebody is here, and names
 * it beside the page's own name (so a tile carries no tooltip, which would
 * stand over the tiles beside it); a press
 * wears it everywhere at once, behind the menu. Sliders and dials are
 * picked apart, and the app and the amp each keep their own
 * (`sliderHandle.ts`, `knobDesign.ts`).
 *
 * It stands in the menu, in the place of the rows it was opened from
 * (`ControlsRow`), with a key back to them: a page of the menu, not a
 * second menu over it.
 */
const ControlsPicker = ({ onBack, hold, onStore }: IControlsPickerProps) => {
  const handle = useSliderHandle();
  const design = useKnobDesign();
  const size = useSliderSize();
  const paneChoice = useSliderPane();
  const { packs } = useLookStore();
  // The account's knob and slider packs, each under the part it brings. A
  // window theme's own knob and slider come with the theme and are not
  // listed again: twelve themes put twelve more of each beside the packs
  // they copy (Ivan, 2026-12-14: "remove the knobs duplication"). The one
  // worn now stays listed, so the worn tile is always on show.
  const store = useMemo<IStoreControls>(
    () => ({
      sliders: packs
        .filter(
          (pack) =>
            pack.controls?.slider &&
            (pack.kind !== 'theme' || packChoice(pack.id) === handle),
        )
        .map((pack) => packChoice(pack.id)),
      knobs: packs
        .filter(
          (pack) =>
            pack.controls?.knob &&
            (pack.kind !== 'theme' || packChoice(pack.id) === design),
        )
        .map((pack) => packChoice(pack.id)),
    }),
    [packs, handle, design],
  );
  // The pane row, while the account has a slider that brings one, and
  // whether the handle worn now is one of them.
  const pane = useMemo(() => {
    const withPane = packs.filter((pack) => pack.controls?.slider?.pane);
    return withPane.length === 0
      ? undefined
      : {
          chosen: paneChoice,
          worn: withPane.some((pack) => packChoice(pack.id) === handle),
        };
  }, [packs, paneChoice, handle]);
  const [trying, setTrying] = useState<TControlsTrying>();
  const [isLive, setLive] = useState(false);
  const back = useRef<HTMLButtonElement>(null);

  // Into the page as it opens, before the paint: the key that opened it is
  // gone with its row, and the next arrow key should already walk the tiles.
  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);

  const settle = () => {
    setLive(false);
    setTrying(undefined);
  };
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      settle();
    }
  };

  return (
    <ControlsPickerFace
      handle={handle}
      design={design}
      size={size}
      pane={pane}
      store={store}
      trying={trying}
      isLive={isLive}
      hold={hold}
      backRef={back}
      onBack={onBack}
      onSlider={setSliderHandle}
      onKnob={setKnobDesign}
      onSize={setSliderSize}
      onPane={setSliderPane}
      onTry={setTrying}
      onEnter={() => setLive(true)}
      onLeave={settle}
      onBlur={onBlur}
      onStore={onStore}
    />
  );
};

export default ControlsPicker;
