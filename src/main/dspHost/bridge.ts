/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The renderer's half of the DSP host bridge.
 *
 * Kept out of `api.ts` because that file is already past the size where things
 * are easy to find, and because everything about the native host now lives in
 * one directory. It is spread into the exposed API rather than nested, so the
 * renderer calls `window.electron.ipcRenderer.startDspHost()` like everything
 * else beside it.
 *
 * Every import here is `import type` except `ipcRenderer` itself. The preload
 * bundle must not pull `child_process` in behind the supervisor's types — see
 * the same note at the head of `api.ts`.
 */
import { ipcRenderer, IpcRendererEvent } from 'electron';
import {
  LIBRARY_LEFT_AT_CHANNEL,
  PLAYING_DECK_CHANNEL,
  type ILibraryLeftAt,
  type IPlayingDeck,
} from '../../common/libraryPlaysOn';
import type { IDspDiagnosticEvent } from '../../common/dsp/diagnostics';
import type { IDspHostStatus } from '../ipc/dspHost';
import {
  ENGINE_CHANNELS_CHANNEL,
  type IChannelLevel,
  type ISongChannels,
} from '../../common/channelLevels';
import type { IHostAnalysis, IHostTelemetry } from './wire';
import { ENGINE_ANALYSIS_CHANNEL } from '../../common/dsp/engineAnalysis';
import type { IEngineAnalysis } from '../../common/dsp/engineAnalysis';

export type { IDspHostStatus };

/** What main knows about the host right now, including its stderr tail. */
const getDspHostStatus = (): Promise<IDspHostStatus> =>
  ipcRenderer.invoke('dsp-host-status');

/**
 * Start the host process. Deliberately explicit.
 *
 * Nothing starts it at launch: a process that opens an audio endpoint is not
 * something an app should do because it was opened, and the renderer asks for
 * it when something is actually about to be heard.
 */
const startDspHost = (): Promise<IDspHostStatus> =>
  ipcRenderer.invoke('dsp-host-start');

const stopDspHost = (): Promise<IDspHostStatus> =>
  ipcRenderer.invoke('dsp-host-stop');

/** Opening the endpoint is what wakes the hardware, so it is its own call. */
const openDspHostDevice = (): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-device-open');

const closeDspHostDevice = (): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-device-close');

/**
 * One complete chain, in the parameter table's order.
 *
 * Already clamped by the renderer. Main validates it again anyway, and refuses
 * the whole thing rather than repairing a value — a snapshot with one bad
 * number is a chain nobody chose.
 */
const applyDspHostSnapshot = (
  values: readonly number[],
  revision: number,
): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-snapshot', values, revision);

/** One control moving. `index` is the band, for a parameter that has bands. */
const setDspHostParameter = (
  parameterId: number,
  index: number | undefined,
  value: number,
  revision: number,
): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-parameter', parameterId, index, value, revision);

/**
 * Subscribe, and hand back the way to stop.
 *
 * Only the exact function that was registered can be removed, so the wrapper
 * is closed over rather than rebuilt — the same reason `on` in `api.ts` does
 * it this way.
 */
const onDspHostTelemetry = (listener: (frame: IHostTelemetry) => void) => {
  const wrapped = (_event: IpcRendererEvent, frame: IHostTelemetry) =>
    listener(frame);
  ipcRenderer.on('dsp-host-telemetry', wrapped);
  return () => {
    ipcRenderer.removeListener('dsp-host-telemetry', wrapped);
  };
};

const onDspHostState = (listener: (state: string) => void) => {
  const wrapped = (_event: IpcRendererEvent, state: string) => listener(state);
  ipcRenderer.on('dsp-host-state', wrapped);
  return () => {
    ipcRenderer.removeListener('dsp-host-state', wrapped);
  };
};

const onDspHostDiagnostic = (
  listener: (event: IDspDiagnosticEvent) => void,
) => {
  const wrapped = (_event: IpcRendererEvent, diagnostic: IDspDiagnosticEvent) =>
    listener(diagnostic);
  ipcRenderer.on('dsp-host-diagnostic', wrapped);
  return () => {
    ipcRenderer.removeListener('dsp-host-diagnostic', wrapped);
  };
};

/**
 * The whole chain, arrays included, built by `encodeChainSettings`.
 *
 * The renderer never assembles this by hand — there is one encoder and it
 * lives in `common/dsp/chainWire.ts`, which is also what the parity fixtures
 * push through the native decoder.
 */
const applyDspHostChain = (values: readonly number[]): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-chain', values);

/** A media file into a deck. Refused if the host cannot decode it. */
const loadDspHostDeck = (deck: number, mediaPath: string): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-load', deck, mediaPath);

/**
 * A media file onto the deck the host chooses, cued at `startSeconds`: the
 * track about to be faded or cut to (`handoff`), answered with its deck, or
 * the next track (`spare`), readied by the host once a deck is free. Null
 * when there is no deck to name, or the host could not open the file.
 */
const loadDspHostDeckFor = (
  purpose: 'handoff' | 'spare',
  mediaPath: string,
  startSeconds: number,
): Promise<number | null> =>
  ipcRenderer.invoke('dsp-host-load-for', purpose, mediaPath, startSeconds);

/**
 * The transport, as one call with a verb.
 *
 * `value` and `extra` mean different things per verb — seconds for a seek,
 * milliseconds and a curve index for a crossfade, two gains in dB for `gains`
 * — which is why the wrappers below exist rather than callers passing three
 * positional numbers and hoping.
 */
type TDspTransportVerb =
  | 'play'
  | 'pause'
  | 'select'
  | 'unload'
  | 'seek'
  | 'crossfade'
  | 'gains'
  // Not transport in the strict sense, but it belongs on this channel: it is a
  // one-word instruction to the same host with the same validation in front of
  // it, and a channel of its own would be ceremony around a boolean.
  | 'analysis'
  | 'channels'
  | 'volume'
  | 'deck-gain'
  | 'layer-gain';

const transport = (
  verb: TDspTransportVerb,
  deck: number,
  value?: number,
  extra?: number,
): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-transport', verb, deck, value, extra);

const playDspHost = (): Promise<boolean> => transport('play', 0);
const pauseDspHost = (): Promise<boolean> => transport('pause', 0);
const selectDspHostDeck = (deck: number): Promise<boolean> =>
  transport('select', deck);
const unloadDspHostDeck = (deck: number): Promise<boolean> =>
  transport('unload', deck);
const seekDspHostDeck = (deck: number, seconds: number): Promise<boolean> =>
  transport('seek', deck, seconds);
const crossfadeDspHost = (
  toDeck: number,
  durationMs: number,
  curveIndex: number,
): Promise<boolean> => transport('crossfade', toDeck, durationMs, curveIndex);
/**
 * The Custom curve's sampled shape, 128 gains: outgoing then incoming.
 *
 * Its own channel because the transport verb carries numbers, not arrays.
 */
const setDspHostCrossfadeTable = (
  values: readonly number[],
): Promise<boolean> => ipcRenderer.invoke('dsp-host-crossfade-table', values);

const setDspHostTrackGains = (
  inputGainDb: number,
  masterLoudnessGainDb: number,
): Promise<boolean> => transport('gains', 0, inputGainDb, masterLoudnessGainDb);

/**
 * The measured noise floor for the track now playing, or null to clear it.
 *
 * Its own channel rather than the transport verb for the same reason the
 * crossfade table has one: the verb carries four numbers and this is an array,
 * and a profile arriving truncated has to be refused rather than half-applied.
 */
const setDspHostNoiseProfile = (
  values: readonly number[] | null,
): Promise<boolean> => ipcRenderer.invoke('dsp-host-noise-profile', values);

/** Whether the Voice model is already on disk. */
const readDspDenoiseModelState = (): Promise<boolean> =>
  ipcRenderer.invoke('dsp-denoise-model-state');

/**
 * Fetch the Voice model and engage it, reporting bytes as they arrive.
 *
 * The listener is returned as a disposer rather than left attached: a card
 * that is opened and closed repeatedly would otherwise accumulate one
 * subscription per visit, and every one of them would fire.
 */
const downloadDspDenoiseModel = (
  onProgress: (received: number, total: number) => void,
): Promise<boolean> => {
  const listener = (
    _event: unknown,
    progress: { received: number; total: number },
  ) => onProgress(progress.received, progress.total);
  ipcRenderer.on('dsp-denoise-model-progress', listener);
  return ipcRenderer
    .invoke('dsp-denoise-model-download')
    .finally(() =>
      ipcRenderer.removeListener('dsp-denoise-model-progress', listener),
    );
};

/** Stop the Voice model's download; `downloadDspDenoiseModel` answers false. */
const cancelDspDenoiseModel = (): Promise<void> =>
  ipcRenderer.invoke('dsp-denoise-model-cancel');

/**
 * The listener's fader, 0 to 1.
 *
 * Mirrored because the elements are muted while the native engine is audible,
 * so the volume control on the player reached nothing at all: it moved, and the
 * sound did not change.
 */
const setDspHostVolume = (volume: number): Promise<boolean> =>
  transport('volume', 0, volume);

/**
 * A deck's layer: a second file it plays in lockstep, each at a gain of its
 * own — the Karaoke's backing and voice. `setDeckGain` in main's `wire.ts`
 * says what the host must do, and that a host built before layers answers
 * false to all four without harm.
 */
const supportsDspHostLayers = (): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-layers');
const loadDspHostLayer = (
  deck: number,
  mediaPath: string | null,
): Promise<boolean> =>
  ipcRenderer.invoke('dsp-host-load-layer', deck, mediaPath ?? '');
const setDspHostDeckGain = (deck: number, gain: number): Promise<boolean> =>
  transport('deck-gain', deck, gain);
const setDspHostLayerGain = (deck: number, gain: number): Promise<boolean> =>
  transport('layer-gain', deck, gain);

/**
 * Ask the host to measure what the panel draws, or to stop.
 *
 * Called when the DSP tab mounts and unmounts, and nowhere else. Off is the
 * default: three transforms and a scope window per block is real work to do for
 * a picture nobody is looking at.
 */
const setDspHostAnalysis = (enabled: boolean): Promise<boolean> =>
  transport('analysis', 0, enabled ? 1 : 0);

const onDspHostAnalysis = (listener: (frame: IHostAnalysis) => void) => {
  const wrapped = (_event: IpcRendererEvent, frame: IHostAnalysis) =>
    listener(frame);
  ipcRenderer.on('dsp-host-analysis', wrapped);
  return () => {
    ipcRenderer.removeListener('dsp-host-analysis', wrapped);
  };
};

/**
 * Ask the host for each channel of a 5.1 or 7.1 song, or to stop. False where
 * the host is one from before it, or there is none.
 */
const setDspHostChannels = (enabled: boolean): Promise<boolean> =>
  transport('channels', 0, enabled ? 1 : 0);

/** Them, some forty times a second; none at all for a stereo song. */
const onDspHostChannels = (listener: (channels: ISongChannels) => void) => {
  const wrapped = (_event: IpcRendererEvent, channels: ISongChannels) =>
    listener(channels);
  ipcRenderer.on('dsp-host-channels', wrapped);
  return () => {
    ipcRenderer.removeListener('dsp-host-channels', wrapped);
  };
};

/**
 * Every process this app is running, labelled by what it does.
 *
 * Lives beside the DSP host's bridge because the host is one of the rows: it
 * is our own child rather than Electron's, so nothing else in the app knows
 * it exists. Available in every build because installed users need the same
 * evidence when the engine or one of Electron's services is misbehaving.
 */
const appProcesses = (): Promise<unknown[]> =>
  ipcRenderer.invoke('app-processes');

/** The list closed: its meter, which runs only while it is open, can stop. */
const appProcessesClosed = (): void => ipcRenderer.send('app-processes-closed');

/**
 * Game profiles' two questions, beside the processes list for the same
 * reason: both are answered by a helper of our own that nothing in Electron
 * knows about.
 */
const gamePrograms = (): Promise<unknown> =>
  ipcRenderer.invoke('game-programs');

/** Watch what Windows puts in front, or stop: nothing runs unwatched. */
const watchGames = (wanted: boolean): void =>
  ipcRenderer.send('game-watch', [wanted]);

/** Say on the desktop that a game loaded a sound: main draws the card. */
const showGameToast = (said: {
  what: string;
  game: string;
  icon?: string;
}): void => ipcRenderer.send('game-toast', [said]);

/** Be told when this game ends, which is what puts the sound back; 0 none. */
const holdGameProcess = (pid: number): void =>
  ipcRenderer.send('game-hold', [pid]);

/** A program no launcher knows about, pointed at by hand. */
const chooseGameProgram = (): Promise<unknown> =>
  ipcRenderer.invoke('game-choose');

/** The on/off key held now (`common/engineKey.ts`); '' for none. */
const readEngineKey = (): Promise<unknown> =>
  ipcRenderer.invoke('engine-key-get');

/** Hold another on/off key, or none (''); answers whether it could. */
const setEngineKey = (accelerator: string): Promise<unknown> =>
  ipcRenderer.invoke('engine-key-set', accelerator);

export const dspHostBridge = {
  /** The song the host is playing, for a page that takes it over. */
  readPlayingDeck: (): Promise<IPlayingDeck | undefined> =>
    ipcRenderer.invoke(PLAYING_DECK_CHANNEL),
  /** Where the Library stood as FluidEQ was closed with no page; said once. */
  readLibraryLeftAt: (): Promise<ILibraryLeftAt | undefined> =>
    ipcRenderer.invoke(LIBRARY_LEFT_AT_CHANNEL),
  /**
   * Each channel of an output with more than two, measured by the engine since
   * the last time it was asked: nothing where nothing new was heard, and null
   * for an output of two or an engine that does not measure them. Null as the
   * output says nobody is looking any more.
   */
  readEngineChannels: (
    endpoint: string | null,
  ): Promise<IChannelLevel[] | null | undefined> =>
    ipcRenderer.invoke(ENGINE_CHANNELS_CHANNEL, endpoint),
  readEnginePreamp: (
    endpoint: string,
  ): Promise<import('../../common/enginePreamp').IEnginePreamp | undefined> =>
    ipcRenderer.invoke('engine-preamp', endpoint),
  readDspEngineAnalysis: (
    endpoint: string | null,
  ): Promise<IEngineAnalysis | null | undefined> =>
    ipcRenderer.invoke(ENGINE_ANALYSIS_CHANNEL, endpoint),
  /**
   * Open or close the capture of the sound before FluidEQ processes it, for
   * Smart EQ. Resolves true once the capture is delivering to the window's
   * `source` port; false where Windows cannot provide one.
   */
  setRawSourceCapture: (enabled: boolean): Promise<boolean> =>
    ipcRenderer.invoke('raw-source-capture', enabled),
  /** The capture above stopped by itself: the helper died or Windows took
   * the stream. The measurement it fed is over, not merely quiet. */
  onRawSourceLost: (listener: () => void): (() => void) => {
    const wrapped = () => listener();
    ipcRenderer.on('raw-source-lost', wrapped);
    return () => {
      ipcRenderer.removeListener('raw-source-lost', wrapped);
    };
  },
  appProcesses,
  appProcessesClosed,
  gamePrograms,
  watchGames,
  chooseGameProgram,
  showGameToast,
  holdGameProcess,
  readEngineKey,
  setEngineKey,

  getDspHostStatus,
  startDspHost,
  stopDspHost,
  openDspHostDevice,
  closeDspHostDevice,
  applyDspHostSnapshot,
  setDspHostParameter,
  applyDspHostChain,
  loadDspHostDeck,
  loadDspHostDeckFor,
  playDspHost,
  pauseDspHost,
  selectDspHostDeck,
  unloadDspHostDeck,
  seekDspHostDeck,
  crossfadeDspHost,
  setDspHostCrossfadeTable,
  setDspHostTrackGains,
  setDspHostNoiseProfile,
  readDspDenoiseModelState,
  downloadDspDenoiseModel,
  cancelDspDenoiseModel,
  setDspHostVolume,
  supportsDspHostLayers,
  loadDspHostLayer,
  setDspHostDeckGain,
  setDspHostLayerGain,
  setDspHostAnalysis,
  onDspHostAnalysis,
  setDspHostChannels,
  onDspHostChannels,
  onDspHostTelemetry,
  onDspHostState,
  onDspHostDiagnostic,
};
