import { createContext, useContext } from 'react';
import type { ILiveFrame } from '../graph/liveFrameReader';

export interface ISceneAudio {
  points: ILiveFrame['points'];
  waveform: ILiveFrame['waveform'];
  isPaused: boolean;
  /**
   * The music as it is now. `stereo` wherever the capture it comes from is
   * in stereo — this window's own, or the window's relayed to a desktop
   * background; a remote sender has none. `graphPoints` and `sampleRate`
   * wherever the music is measured in this window (its capture, a demo
   * song): the whole spectrum a scene hears is read from them
   * (`sceneSpectrumFullLive.ts`), and music sent as points alone has only
   * 20 Hz to 20 kHz to give.
   */
  readFrame():
    | (Pick<ILiveFrame, 'points' | 'waveform' | 'sound'> &
        Partial<Pick<ILiveFrame, 'graphPoints' | 'sampleRate'>> & {
          stereo?: readonly [number, number];
        })
    | undefined;
}

const SceneAudioContext = createContext<ISceneAudio | undefined>(undefined);
export const SceneAudioProvider = SceneAudioContext.Provider;

/** A drawing needs measurements, never ownership of capture or playback. */
export const useSceneAudio = (): ISceneAudio => {
  const audio = useContext(SceneAudioContext);
  if (!audio) {
    throw new Error('Scene audio provider is missing.');
  }
  return audio;
};
