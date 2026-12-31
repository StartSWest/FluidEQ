import { createContext, useContext } from 'react';
import type { ILiveFrame } from '../graph/liveFrameReader';
import type { IReadableStore } from '../utils/useStoreSelector';

type TSceneFrame = Pick<ILiveFrame, 'points' | 'waveform'>;

/**
 * What a scene hears. Its identity changes when the music comes from
 * somewhere else, never with a frame of it: the frames are a store. They were
 * two values of this context, so each one, thirty a second, had React go
 * through the whole window looking for a scene to tell - with none open, and
 * into the pages that then slept behind the compact player, whose graph it
 * drew again for nobody (measured 2026-12-22: 61 changes a second there, 30
 * of them this).
 */
export interface ISceneAudio {
  /** The frames as they are published, for when `readFrame` has none. */
  frames: IReadableStore<TSceneFrame>;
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

/** Frames that are always these: a demo song's, which it fills in place. */
export const unchangingFrames = (
  frame: TSceneFrame,
): ISceneAudio['frames'] => ({
  read: () => frame,
  subscribe: () => () => undefined,
});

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
