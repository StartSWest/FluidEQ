/* FluidEQ — GPL-3.0-or-later */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IMediaOutputDevice,
  isEligibleMirrorTarget,
  matchAudioDevices,
} from 'common/audioDeviceBridge';
import { IAudioDevice } from 'common/constants';
import { afterMainOutputChanged } from '../../common/secondOutputs';
import { reportError } from '../utils/logger';
import { useTranslation } from '../utils/I18nContext';
import { useLiveAudioCapture, useLiveAudioControl } from './LiveAudioContext';
import { clampMirrorVolume } from './outputMirror';
import {
  type IMirrorSource,
  loadMirrorSelection,
  loadMirrorVolumes,
  saveMirrorSelection,
  saveMirrorVolumes,
} from './pageMirrorChoice';
import { useMirrorPlayback, type IDesiredMirror } from './useMirrorPlayback';

/**
 * The second outputs kept and played by the page itself, where FluidEQ does
 * not run on Windows: the choice in the page's storage, one capture fanned
 * out to as many outputs as asked for through Web Audio. Several at once,
 * because that is the feature; the capture is shared and read-only to all of
 * them, so the cost of another is a stream, not another `getDisplayMedia`.
 *
 * Does nothing while `isOn` is false: on Windows main keeps and plays them
 * (`useKeptSecondOutputs`), and a page that also did would play each twice.
 */
const usePageMirrors = (
  isOn: boolean,
  devices: IAudioDevice[],
  outputs: IMediaOutputDevice[],
  captureSourceGuid: string | undefined,
): IMirrorSource => {
  const { t } = useTranslation();
  const { capture } = useLiveAudioControl();
  const [selectedGuids, setSelectedGuids] =
    useState<string[]>(loadMirrorSelection);
  const [volumes, setVolumes] =
    useState<Record<string, number>>(loadMirrorVolumes);
  const [error, setError] = useState('');

  // Picking an enabled secondary in the main output selector trades those
  // two outputs, keeping every other selected secondary; an unrelated main
  // output clears the old routing (`afterMainOutputChanged`).
  //
  // Only on a genuine change between two known endpoints. The first reading
  // arrives as undefined and then as a GUID, which is discovery rather than a
  // switch, and clearing on it would throw away the selection restored from
  // the last session every time the app started.
  const lastCaptureSourceRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const previous = lastCaptureSourceRef.current;
    lastCaptureSourceRef.current = captureSourceGuid;
    if (!isOn || !previous || !captureSourceGuid) {
      return;
    }
    setSelectedGuids((current) => {
      const { guids } = afterMainOutputChanged(
        { guids: current, volumes: {} },
        previous,
        captureSourceGuid,
      );
      if (guids === current) {
        return current;
      }
      saveMirrorSelection(guids);
      return guids;
    });
  }, [isOn, captureSourceGuid]);

  // Chromium's salted ids stand for the endpoints here: the name bridge
  // says which of its outputs is which of Windows'.
  const desired = useMemo<IDesiredMirror[]>(() => {
    if (!isOn) {
      return [];
    }
    const matches = matchAudioDevices(devices, outputs);
    return devices.flatMap((device, index) => {
      const sinkId = matches[index]?.sinkId;
      return selectedGuids.includes(device.guid) &&
        isEligibleMirrorTarget(device, captureSourceGuid) &&
        sinkId
        ? [{ guid: device.guid, sinkId }]
        : [];
    });
  }, [isOn, devices, outputs, selectedGuids, captureSourceGuid]);
  const onMirrorError = useCallback(
    (mirrorError: unknown) => {
      reportError('Second output failed', mirrorError);
      setError(t('extraOutput.unmatched'));
    },
    [t],
  );
  const { runningGuids, delays, delayKinds } = useMirrorPlayback(
    desired,
    volumes,
    isOn ? capture : undefined,
    captureSourceGuid,
    onMirrorError,
  );
  useLiveAudioCapture(isOn && selectedGuids.length > 0, 'work');

  const toggle = useCallback((guid: string) => {
    setError('');
    setSelectedGuids((current) => {
      const next = current.includes(guid)
        ? current.filter((candidate) => candidate !== guid)
        : [...current, guid];
      saveMirrorSelection(next);
      return next;
    });
  }, []);

  const setVolume = useCallback((guid: string, value: number) => {
    setVolumes((current) => {
      const next = { ...current, [guid]: clampMirrorVolume(value) };
      saveMirrorVolumes(next);
      return next;
    });
  }, []);

  return useMemo(
    () => ({
      selectedGuids,
      volumes,
      runningGuids,
      delays,
      delayKinds,
      error,
      toggle,
      setVolume,
    }),
    [
      selectedGuids,
      volumes,
      runningGuids,
      delays,
      delayKinds,
      error,
      toggle,
      setVolume,
    ],
  );
};

export default usePageMirrors;
