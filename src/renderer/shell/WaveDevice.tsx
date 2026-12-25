/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import DevicePanel from '../device/DevicePanel';
import { waveFit } from '../device/deviceFit';
import type { IDevicePiece } from '../device/devicePiece';
import startFrontWaveReader from '../device/readers/frontWave';
import { leaveDevice } from '../device/wornDevices';
import { FRONT_WAVE, FrontReadings, useFrontSound } from './frontSound';
import WavePresetPlate from './wavePreset/WavePresetPlate';
import '../styles/FrontDevices.scss';

/** The theme's drawing leaves the name its own room: nothing has to part. */
const nothingParts = () => {};

/**
 * The title bar's wave drawn by the look it came with, the playing preset in it.
 * The preset's plate is the page's own, so its list opens and closes as it
 * does over the app's wave. Never off with the equaliser: it draws what the
 * computer plays.
 */
const WaveDevice = ({ piece }: { piece: IDevicePiece }) => {
  const { sound, isSounding } = useFrontSound();
  return (
    <div className="wave-device">
      <DevicePanel
        piece={piece}
        fit={waveFit}
        isSounding={isSounding}
        isOn
        onFailed={(why) => leaveDevice('wave', FRONT_WAVE, why)}
      >
        <FrontReadings start={() => startFrontWaveReader(sound)} />
        <WavePresetPlate isMeterOn openFor={nothingParts} />
      </DevicePanel>
    </div>
  );
};

export default WaveDevice;
