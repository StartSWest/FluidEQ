/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/
import { useEffect } from 'react';
import { ANALYSIS_BINS, IHostAnalysis } from '../../common/dsp/analysisWire';
import type { IAudioDevice } from '../../common/constants';
import {
  lastReadAudioDevices,
  readKnownAudioDevices,
} from '../utils/equalizerApi';
import { reportError } from '../utils/logger';
import { readOutputEditor } from '../utils/outputEditor';
import { createNativeMeters } from './nativeMeters';
import { setDspSampleRate } from './store';

/** The output whose rack is read: the one being edited, or else the one heard. */
const outputToRead = (
  devices: readonly IAudioDevice[] | undefined,
): string | undefined =>
  readOutputEditor().editor?.device.guid ??
  devices?.find((device) => device.isDefault)?.guid;

/** External audio has no Library host. Read the real system rack's taps. */
const useSystemMeters = (enabled: boolean): void => {
  useEffect(() => {
    const read = window.electron?.ipcRenderer?.readDspEngineAnalysis;
    if (!enabled || typeof read !== 'function') {
      return undefined;
    }
    let disposed = false;
    let generation = 0;
    let animation = 0;
    let endpoint: string | undefined;
    let accept: ((frame: IHostAnalysis) => void) | undefined;
    let meters: ReturnType<typeof createNativeMeters> | undefined;
    const release = () => {
      meters?.release(true);
      meters = undefined;
      accept = undefined;
    };
    const stop = () => {
      generation += 1;
      cancelAnimationFrame(animation);
      endpoint = undefined;
      release();
      read(null).catch((error: unknown) =>
        reportError('stopping system DSP meters', error),
      );
    };
    const paint = async () => {
      const current = generation;
      if (disposed || document.hidden || !endpoint) {
        return;
      }
      try {
        const result = await read(endpoint);
        if (disposed || current !== generation) {
          return;
        }
        if (result) {
          if (!meters) {
            meters = createNativeMeters(
              {
                // Requests are owned by this paint loop, not the Library host.
                setDspHostAnalysis: async () => true,
                onDspHostAnalysis: (listener) => {
                  accept = listener;
                  return () => {
                    accept = undefined;
                  };
                },
              },
              ANALYSIS_BINS,
            );
          }
          setDspSampleRate(result.sampleRate);
          accept?.(result.frame);
        } else if (result === null) {
          release();
        }
      } catch (error) {
        reportError('reading system DSP meters', error);
        stop();
        return;
      }
      if (!disposed && current === generation) {
        animation = requestAnimationFrame(paint);
      }
    };
    const follow = (output: string | undefined) => {
      endpoint = output;
      if (endpoint) {
        animation = requestAnimationFrame(paint);
      }
    };
    const confirm = async () => {
      const current = generation;
      try {
        const output = outputToRead(await readKnownAudioDevices());
        // Already being read, since the window came back.
        if (disposed || current !== generation || output === endpoint) {
          return;
        }
        if (endpoint) {
          stop();
        }
        follow(output);
      } catch (error) {
        reportError('finding the output for system DSP meters', error);
      }
    };
    const start = () => {
      stop();
      if (!disposed && !document.hidden) {
        confirm();
      }
    };
    /**
     * A window come back to reads the output it was reading, at once, and has
     * it confirmed meanwhile: waiting for the outputs to be listed left the
     * meters at rest for most of a second at each return.
     */
    const showOrHide = () => {
      stop();
      if (!disposed && !document.hidden) {
        follow(outputToRead(lastReadAudioDevices()));
        confirm();
      }
    };
    start();
    window.addEventListener('fluideq-output-changed', start);
    window.addEventListener('fluideq-editor-changed', start);
    document.addEventListener('visibilitychange', showOrHide);
    return () => {
      disposed = true;
      stop();
      window.removeEventListener('fluideq-output-changed', start);
      window.removeEventListener('fluideq-editor-changed', start);
      document.removeEventListener('visibilitychange', showOrHide);
    };
  }, [enabled]);
};

export default useSystemMeters;
