/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IControlLayer, IKnobLayer } from '../../common/controlsPack';
import type { ILookPack } from '../../common/lookPack';
import { layerClass } from './controlsPackCss';
import useControlsPackSheet from './controlsPackSheets';
import '../styles/ControlsPack.scss';

interface IControlLayersProps {
  pack: ILookPack;
  /** Which of the pack's controls: its knob, its handle's cap, or its power key. */
  part: 'k' | 'c' | 'p';
  layers: readonly IControlLayer<string>[];
  /** A knob's layers on one side of its ring only; unset, all. */
  place?: IKnobLayer['place'];
  /** The first layer is a knob's turned body (`IKnobTurned`): its steps are drawn, and it never turns. */
  isTurned?: boolean;
}

const isKnobLayer = (layer: IControlLayer<string>): layer is IKnobLayer =>
  'turn' in layer;

/**
 * A pack's control, drawn in the box its host gives it: one element for
 * each of its layers, which the pack's sheet places and paints
 * (`controlsPackCss.ts`) and the app's own sheet shows, turns and lights
 * (`ControlsPack.scss`). The host is the app's: a knob's dial, a slider's
 * cap, FluidEQ's switch, and each keeps its own grip, keys and focus. A
 * picture, never a control: nothing here can be held.
 */
const ControlLayers = ({
  pack,
  part,
  layers,
  place,
  isTurned = false,
}: IControlLayersProps) => {
  useControlsPackSheet(pack);
  return (
    <>
      {layers.map((layer, index) => {
        const knobLayer = isKnobLayer(layer) ? layer : undefined;
        if (place !== undefined && knobLayer?.place !== place) {
          return null;
        }
        // The turned body's steps are the turn and the light both.
        const isBody = isTurned && index === 0;
        const drawn = isBody ? undefined : knobLayer;
        return (
          <span
            // A layer is its place in the pack's own list, which never reorders.
            // eslint-disable-next-line react/no-array-index-key -- see above
            key={index}
            className={`ctl-layer ${layerClass(pack.id, part, index)}`}
            data-when={layer.when}
            data-window={layer.window}
            data-blend={layer.blend}
            data-turn={drawn?.turn}
            data-turned={isBody ? '' : undefined}
            data-light={knobLayer?.light}
            data-shade={drawn?.shade === undefined ? undefined : ''}
            aria-hidden="true"
          />
        );
      })}
    </>
  );
};

export default ControlLayers;
