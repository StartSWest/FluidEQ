/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DeviceMatchEnum,
  IAudioDeviceMatch,
  IMediaOutputDevice,
  isEligibleMirrorTarget,
  matchAudioDevices,
} from 'common/audioDeviceBridge';
import { IAudioDevice, IDeviceProfileSettings } from 'common/constants';
import { hasVirtualRouting } from 'common/virtualAudioDevices';
import type { TOutputDelayKind } from '../../common/outputDelay';
import { sameEndpoint } from '../../common/secondOutputs';
import {
  getAudioDevices,
  readKnownAudioDevices,
  getDeviceProfileSettings,
  subscribeAudioDevices,
} from '../utils/equalizerApi';
import { reportInfo } from '../utils/logger';
import withoutBatteryLevels from '../utils/withoutBatteryLevels';
import { MAX_MIRROR_VOLUME } from './outputMirror';
import useKeptSecondOutputs from './useKeptSecondOutputs';
import usePageMirrors from './usePageMirrors';

/** One endpoint, and whether it can currently be mirrored to. */
export interface IMirrorTarget {
  device: IAudioDevice;
  match: IAudioDeviceMatch;
  /** False when it is the captured endpoint or is not active. */
  isEligible: boolean;
  /** Everything lines up and this can be switched on right now. */
  isUsable: boolean;
  /** The user has asked for this one, whether or not it can run. */
  isSelected: boolean;
  /** Audio is genuinely going to it right now. */
  isRunning: boolean;
  /** How loud this mirror plays, 0 to 1. Full unless turned down. */
  volume: number;
  /** Reported software buffering in milliseconds while running; does not
   * measure the device or wireless transport's audible delay. */
  delayMs?: number;
  delayKind?: TOutputDelayKind;
  /**
   * The profile attached to this endpoint, exactly as the output picker means
   * it — raw, so the caller can tell an automatic one from a named one and
   * label each the way that panel already does.
   *
   * Read-only here. Equalizer APO applies it to the endpoint itself, so the
   * mirror neither chooses it nor reproduces it; this is only so the row can
   * say which profile the speaker is already playing.
   */
  presetName: string;
}

/**
 * Read the outputs Chromium is willing to talk about.
 *
 * Separated so the absence of `enumerateDevices` — jsdom, and any preview
 * environment — is one quiet empty list rather than an exception thrown
 * through a render.
 */
const listMediaOutputs = async (): Promise<IMediaOutputDevice[]> => {
  if (!navigator.mediaDevices?.enumerateDevices) {
    reportInfo('[mirror] this environment has no enumerateDevices');
    return [];
  }
  const devices = await navigator.mediaDevices.enumerateDevices();
  const outputs = devices
    .filter((device) => device.kind === 'audiooutput')
    .map((device) => ({
      deviceId: device.deviceId,
      label: device.label,
      groupId: device.groupId,
    }));
  // Logged because this is the join the whole feature rests on, and when it
  // fails it fails silently: the panel can only say "cannot reach it", which
  // covers Chromium offering nothing at all and Chromium offering names that
  // do not match Windows'. Those need opposite fixes, and nothing else in the
  // app can tell them apart afterwards.
  reportInfo(
    `[mirror] Chromium offers ${outputs.length} audio outputs: ${
      outputs
        .map((output) => `${output.deviceId.slice(0, 8)}="${output.label}"`)
        .join(' | ') || 'none'
    }`,
  );
  return outputs;
};

/**
 * The second outputs as the card shows them: which endpoints could take
 * one, which ones are chosen, and what plays.
 *
 * On Windows main keeps the choice and plays them, with a window or without
 * one, and this only shows what main says and sends what a hand changed
 * (`useKeptSecondOutputs`). Elsewhere the page keeps and plays them itself
 * (`usePageMirrors`).
 *
 * **A second output applies no EQ of its own here, deliberately.** Equalizer
 * APO hooks every endpoint, and FluidEQ already writes a `Device:` block per
 * assigned output — so the profile for a second speaker is applied to that
 * speaker on the way out, exactly as it is when you are listening on it
 * directly. A filter chain here would apply the same correction a second
 * time, and a doubled correction is doubled in dB: a 6 dB dip becomes 12,
 * which is audible as a hollow, phasey wrongness rather than as "a bit much".
 */
const useOutputMirror = () => {
  const native = window.electron?.platform === 'win32';
  const [devices, setDevices] = useState<IAudioDevice[]>([]);
  const [outputs, setOutputs] = useState<IMediaOutputDevice[]>([]);
  const [assignments, setAssignments] = useState<
    IDeviceProfileSettings | undefined
  >(undefined);

  const load = useCallback(
    async (readDevices: () => Promise<IAudioDevice[]>) => {
      try {
        const [nextDevices, nextOutputs, nextSettings] = await Promise.all([
          readDevices(),
          // Windows addresses the endpoint directly; Chromium's salted ids
          // and device names are only needed where the page plays it.
          native ? Promise.resolve([]) : listMediaOutputs(),
          getDeviceProfileSettings(),
        ]);
        setDevices(nextDevices);
        setOutputs(nextOutputs);
        setAssignments(nextSettings);
      } catch {
        // A failed enumeration is not worth an error banner: the list simply
        // stays as it was, and the next device change refreshes it again —
        // without the battery levels it carried, which only a reading that
        // succeeded may show (`withoutBatteryLevels`).
        setDevices(withoutBatteryLevels);
      }
    },
    [native],
  );
  const refresh = useCallback(() => load(readKnownAudioDevices), [load]);
  /**
   * A fresh reading rather than the window's kept list, for the card being
   * opened: a battery level moves without anything announcing it to the
   * window.
   */
  const reread = useCallback(() => load(getAudioDevices), [load]);

  // Main's own readings as well, pushed when Windows says something the list
  // holds moved — a device's battery among them (`outputWatch.ts`).
  useEffect(
    () =>
      subscribeAudioDevices((reading) => {
        reading.then(setDevices).catch(() => {
          // Only a reading that succeeded may show a level.
          setDevices(withoutBatteryLevels);
        });
      }),
    [],
  );

  useEffect(() => {
    refresh();
    window.addEventListener('fluideq-output-changed', refresh);
    window.addEventListener('fluideq-presets-changed', refresh);
    if (!navigator.mediaDevices?.addEventListener) {
      return () => {
        window.removeEventListener('fluideq-output-changed', refresh);
        window.removeEventListener('fluideq-presets-changed', refresh);
      };
    }
    // Plugging a headset in changes both halves at once, and a stale list is
    // how a mirror ends up pointed at something that is no longer there.
    navigator.mediaDevices.addEventListener('devicechange', refresh);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', refresh);
      window.removeEventListener('fluideq-output-changed', refresh);
      window.removeEventListener('fluideq-presets-changed', refresh);
    };
  }, [refresh]);

  /** The main output, which can never be a second one of itself. */
  const captureSourceGuid = useMemo(
    () => devices.find((device) => device.isDefault)?.guid,
    [devices],
  );

  // Whoever keeps them: both are asked, and the one that is not this
  // system's does nothing.
  const kept = useKeptSecondOutputs(native);
  const page = usePageMirrors(!native, devices, outputs, captureSourceGuid);
  const {
    selectedGuids,
    volumes,
    runningGuids,
    delays,
    delayKinds,
    error,
    toggle: toggleTarget,
    setVolume: setTargetVolume,
  } = native ? kept : page;

  const targets = useMemo<IMirrorTarget[]>(() => {
    const matches = matchAudioDevices(devices, outputs);
    const has = (guids: readonly string[], guid: string) =>
      guids.some((each) => sameEndpoint(each, guid));
    const volumeOf = (guid: string) =>
      Object.entries(volumes).find(([each]) => sameEndpoint(each, guid))?.[1];
    return devices.map((device, index) => {
      const match: IAudioDeviceMatch = native
        ? {
            guid: device.guid,
            name: device.name,
            status: DeviceMatchEnum.MATCHED,
            sinkId: device.guid,
          }
        : matches[index];
      const isEligible = isEligibleMirrorTarget(device, captureSourceGuid);
      const isRunning = has(runningGuids, device.guid);
      return {
        device,
        match,
        isEligible,
        isUsable: isEligible && match.status === DeviceMatchEnum.MATCHED,
        isSelected: has(selectedGuids, device.guid),
        isRunning,
        presetName: assignments?.assignments[device.id]?.presetName ?? '',
        volume: volumeOf(device.guid) ?? MAX_MIRROR_VOLUME,
        delayMs: isRunning ? delays[device.guid] : undefined,
        delayKind: isRunning ? delayKinds[device.guid] : undefined,
      };
    });
  }, [
    assignments,
    native,
    captureSourceGuid,
    delays,
    delayKinds,
    devices,
    outputs,
    runningGuids,
    selectedGuids,
    volumes,
  ]);

  const isVirtualRoutingAvailable = useMemo(
    () => hasVirtualRouting(devices),
    [devices],
  );

  const selectedTargets = useMemo(
    () => targets.filter((target) => target.isSelected),
    [targets],
  );

  return {
    error,
    isVirtualRoutingAvailable,
    setTargetVolume,
    /** True while audio is genuinely going somewhere extra. */
    isMirroring: runningGuids.length > 0,
    mirroringCount: runningGuids.length,
    refresh,
    reread,
    selectedTargets,
    targets,
    toggleTarget,
  };
};

export default useOutputMirror;
