/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The renderer's only way to reach the native DSP host.
 *
 * Main owns the executable and the renderer never sees its path — not as an
 * argument, not in a reply. A channel that accepted one would be a channel for
 * running any program on the machine, and the renderer is the half of this app
 * that loads remote content.
 *
 * Everything arriving here is validated even though the renderer already
 * clamped it. That is not distrust of our own code: `clampDspSettings` runs in
 * a process that also renders a web page, and the boundary between the two is
 * exactly where "already checked" stops being a fact and becomes an assumption.
 */
import { BrowserWindow, ipcMain } from 'electron';
import log from 'electron-log';
import { IDspDiagnosticEvent } from '../../common/dsp/diagnostics';
import {
  NATIVE_DSP_PARAMETERS,
  isNativeParameterId,
} from '../../common/dsp/nativeParameters';
import { isChainWirePayload } from '../../common/dsp/chainWire';
import { NOISE_PROFILE_WIRE_LENGTH } from '../../common/dsp/noiseProfile';
import {
  cancelDenoiseModelDownload,
  denoiseModelPath,
  downloadDenoiseModel,
  isDenoiseModelPresent,
  onnxRuntimeLibraryPath,
} from '../denoiseModel';
import { CROSSFADE_TABLE_POINTS } from '../../common/dsp/crossfadeShape';
import { findDspHostExecutable } from '../dspHost/hostPath';
import { DspHostSupervisor, TDspHostState } from '../dspHost/supervisor';
import { createDeckRelease, type TPutBack } from '../dspHost/deckRelease';
import createDeckOrders from '../dspHost/deckOrders';
import { createDspHostPublisher } from '../dspHost/windowPublisher';
import registerDspHostLayerIpc from './dspHostLayers';
import {
  IHostAnalysis,
  IHostStats,
  type IHostTelemetry,
} from '../dspHost/wire';
import { tellSongLines } from '../channelLine';
import {
  LIBRARY_PLAYS_ON_CHANNEL,
  PLAYING_DECK_CHANNEL,
  type ILibraryLeftAt,
  type IPlayingDeck,
} from '../../common/libraryPlaysOn';
import type { ILibraryTrack } from '../../common/library/types';
import type { ISourceAnalysisPublisher } from '../sourceAnalysis';
import createLibraryPlaysOn from '../libraryPlaysOn';
import { isAppAsleep, wakeApp } from '../windowPage';
import onWindowMessage from './windowMessages';

export interface IDspHostIpcDeps {
  getMainWindow: () => BrowserWindow | null;
  onVoiceModelChanged?: () => Promise<void>;
  /** Told of each song the Library goes on to with no page to tell it. */
  source?: Pick<ISourceAnalysisPublisher, 'goOnTo' | 'now'>;
  /** What only the window's page can do about a song (`libraryPlaysOn.ts`). */
  songNeedsPage?: (song: ILibraryTrack) => string | undefined;
}

/**
 * One host per app, built on first use and not before.
 *
 * Module state for the same reason the library index is: there is exactly one
 * of these per process, and threading it through every handler would be
 * ceremony around a singleton that is already a singleton.
 */
let supervisor: DspHostSupervisor | undefined;

/**
 * The decks as main told them to the host, and the song being heard taken
 * out of it for a tag write and put back (`deckRelease.ts`).
 */
const deckRelease = createDeckRelease(() => supervisor);
const { decks } = deckRelease;
const orders = createDeckOrders(() => supervisor, deckRelease);

/**
 * Whether the host is currently pushing audio at a device.
 *
 * Kept here because this is the only place main ever learns it: the transport
 * verbs pass through this module and the supervisor keeps no play state of its
 * own. The unattended updater reads it to decide whether restarting the app
 * would cut a song off mid-bar — the window being hidden into the tray says
 * nothing about that, since the host plays perfectly well with no window.
 */
let isHostPlaying = false;

/**
 * What the Library knows of its songs, told once by the Library, which
 * already reaches this module for its tag writes. A file or an id it does not
 * hold is played with nothing known of it.
 */
export interface IDspHostLibrary {
  /** `foldTrimDb` of the analysis of a file about to be played. */
  foldTrimOf: (file: string) => number | undefined;
  songOf: (trackId: string) => ILibraryTrack | undefined;
  /** Measures a song and keeps it; false for one that could not be. */
  measure: (song: ILibraryTrack, signal: AbortSignal) => Promise<boolean>;
  /** A song listened to while the window's page was not there to say so. */
  played: (trackId: string) => void;
}
let library: IDspHostLibrary = {
  foldTrimOf: () => undefined,
  songOf: () => undefined,
  measure: async () => false,
  played: () => undefined,
};
export const tellDspHostOfSongs = (songs: IDspHostLibrary): void => {
  library = songs;
};

let getPage: () => Electron.WebContents | undefined = () => undefined;
let source: IDspHostIpcDeps['source'];
let songNeedsPage: (song: ILibraryTrack) => string | undefined = () =>
  undefined;
/** Told of the song that plays with no page, and its clock (Share Audio). */
type THeardAsleep = (
  song: ILibraryTrack,
  positionMs: number,
  durationMs: number,
) => void;
let tellHeard: THeardAsleep = () => undefined;
export const followLibraryAsleep = (listener: THeardAsleep): void => {
  tellHeard = listener;
};
/** The Library with the window's page let go (`libraryPlaysOn.ts`). */
const playsOn = createLibraryPlaysOn({
  songOf: (trackId) => library.songOf(trackId),
  measure: (song, signal) => library.measure(song, signal),
  needsPage: (song) =>
    source === undefined
      ? 'the output cannot be told of the next one'
      : songNeedsPage(song),
  play: async (path, startMs, fade) => {
    if (fade?.table) {
      // Before the load, as the window gives it: a load into a fade still
      // running starts the new one with whatever shape is pending then.
      await supervisor?.setCrossfadeTable(fade.table);
    }
    const deck = await orders.loadFor('handoff', path, startMs / 1_000);
    if (deck === null) {
      return false;
    }
    if (fade) {
      return orders.crossfade(deck, fade.durationMs, fade.curve);
    }
    return (
      (await orders.select(deck)) &&
      (await supervisor?.setPlaying(true)) === true
    );
  },
  ready: async (path, startMs) => {
    await orders.loadFor('spare', path, startMs / 1_000);
  },
  again: async () => (await supervisor?.seekDeck(decks.heard, 0)) === true,
  tellSource: (song) => {
    source?.goOnTo(song.id, song.normalization).catch((error: unknown) => {
      log.warn(
        'The output could not be told of the Library’s next song',
        error,
      );
    });
  },
  source: () =>
    source?.now() ?? { version: 1, epoch: 0, libraryAudible: false },
  played: (trackId) => library.played(trackId),
  heard: (song, positionMs, durationMs) =>
    tellHeard(song, positionMs, durationMs),
  isHostPlaying: () => isDspHostPlaying(),
  heardPath: () => decks.paths[decks.heard],
  isAsleep: () => {
    const page = getPage();
    return page !== undefined && isAppAsleep(page);
  },
  wake: () => {
    const page = getPage();
    if (page) {
      wakeApp(page);
    }
  },
  log: (message) => log.info(message),
});
/** A Library song goes on without the page that is going, or has gone. */
export const isLibraryPlayingOn = (): boolean => playsOn.goesOn();
/** Where the Library stands, for a FluidEQ that closes with no page. */
export const libraryLeftAt = (): ILibraryLeftAt | undefined => playsOn.leftAt();
/** The host's last word: where its deck stands, and on which opening. */
let lastFrame: IHostTelemetry | undefined;

/** What the page had in the host ends with it, but a song that plays on. */
export const endPageOfDspHost = async (): Promise<void> => {
  if (playsOn.goesOn()) {
    log.info('The Library plays on without the window’s page.');
    return;
  }
  await shutdownDspHost();
};

/**
 * Another program has started, and one player at a time is on: the Library's
 * song gives way, as it does in the page while there is one
 * (`shouldYieldToSystem`), and the page is had back to a song that is paused.
 */
export const pauseLibraryAsleep = async (): Promise<void> => {
  const page = getPage();
  if (!playsOn.goesOn() || !page || !isAppAsleep(page)) {
    return;
  }
  isHostPlaying = false;
  await supervisor?.setPlaying(false);
  playsOn.stopped('another program started playing');
};

/**
 * Lets go of a file the host holds open so a tag write can replace it, and
 * answers what takes it back: the next track readied on the free deck, and
 * the song being heard, which pauses for the write and plays on from the
 * same second.
 */
export const releaseDspHostFile = async (
  filePath: string,
): Promise<TPutBack> => {
  const host = supervisor;
  return host
    ? deckRelease.release(host, filePath, isHostPlaying)
    : async () => undefined;
};

let rawSharing = false;
let rawLibrary = false;

/** Main enforces raw Library output before capture; renderer settings cannot
 * re-enable effects while sharing, including across host restarts. */
export const setDspHostRawSharing = async (enabled: boolean): Promise<void> => {
  rawSharing = enabled;
  if (
    supervisor &&
    !(await supervisor.setRawSharing(rawSharing || rawLibrary))
  ) {
    throw new Error('Could not change raw sharing on the Library engine.');
  }
};

/** Endpoint-owned Library processing bypasses the host without changing sharing. */
export const setDspHostRawLibrary = async (enabled: boolean): Promise<void> => {
  rawLibrary = enabled;
  if (
    supervisor &&
    !(await supervisor.setRawSharing(rawSharing || rawLibrary))
  ) {
    throw new Error(
      'Could not change output processing on the Library engine.',
    );
  }
};

export interface IDspHostStatus {
  state: TDspHostState | 'unavailable';
  handshake?: ReturnType<DspHostSupervisor['getHandshake']>;
  pid?: number;
  stderr: readonly string[];
}

const unavailable: IDspHostStatus = { state: 'unavailable', stderr: [] };

const statusOf = (): IDspHostStatus =>
  supervisor
    ? {
        state: supervisor.getState(),
        handshake: supervisor.getHandshake(),
        pid: supervisor.getPid(),
        stderr: supervisor.getStderrTail(),
      }
    : unavailable;

/** A finite number and nothing else. `NaN` is not a gain. */
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const registerDspHostIpc = ({
  getMainWindow,
  onVoiceModelChanged,
  source: toldOfSongs,
  songNeedsPage: needsPage = () => undefined,
}: IDspHostIpcDeps): void => {
  source = toldOfSongs;
  songNeedsPage = needsPage;
  // Telemetry has its own rule behind a minimised window, because the Library
  // player runs on it. See `windowPublisher`.
  const { publish, publishTelemetry } = createDspHostPublisher(getMainWindow);

  getPage = () => {
    const window = getMainWindow();
    return window && !window.isDestroyed() ? window.webContents : undefined;
  };
  onWindowMessage(LIBRARY_PLAYS_ON_CHANNEL, (event, arg: unknown) => {
    if (event.sender === getPage()) {
      playsOn.pageSaid(Array.isArray(arg) ? arg[0] : undefined);
    }
  });
  ipcMain.handle(
    PLAYING_DECK_CHANNEL,
    async (): Promise<IPlayingDeck | undefined> => {
      const moved = await playsOn.taken();
      const path = decks.paths[decks.heard];
      return path !== undefined &&
        lastFrame !== undefined &&
        supervisor?.getState() === 'ready'
        ? {
            path,
            deck: decks.heard,
            positionSeconds: lastFrame.deckPositionSeconds,
            isPlaying: isHostPlaying,
            deviceGeneration: lastFrame.deviceGeneration,
            ...(moved ? { moved } : {}),
          }
        : undefined;
    },
  );

  const ensureSupervisor = (): DspHostSupervisor | undefined => {
    if (supervisor) {
      return supervisor;
    }
    const executablePath = findDspHostExecutable();
    if (!executablePath) {
      // Not an error worth a dialog: a checkout that has never built the
      // native target is an ordinary state. Browser playback remains available
      // unchanged, and the renderer marks the DSP rack unavailable.
      log.info('dsp host: no executable found; native engine unavailable');
      return undefined;
    }
    supervisor = new DspHostSupervisor({
      executablePath,
      expectedParameterCount: NATIVE_DSP_PARAMETERS.length,
      foldTrimDb: (file) => library.foldTrimOf(file),
      onTelemetry: (telemetry) => {
        lastFrame = telemetry;
        publishTelemetry(deckRelease.windowTelemetry(telemetry));
        playsOn.heardFrame(telemetry);
      },
      /**
       * Forwarded raw, and only sent at all while the panel has asked for it.
       *
       * Twelve kilobytes about twenty-three times a second is the largest thing
       * on this channel by two orders of magnitude, which is exactly why the
       * host stays silent until `setAnalysis` turns it on.
       */
      onAnalysis: (analysis: IHostAnalysis) =>
        publish('dsp-host-analysis', analysis),
      onChannels: (channels) => {
        publish('dsp-host-channels', channels);
        tellSongLines(channels);
      },
      onStateChange: (state: TDspHostState) => {
        publish('dsp-host-state', state);
        if (state !== 'ready') {
          playsOn.stopped('its host is not there');
        }
      },
      onLifecycle: (event) => {
        const entry = { event: event.event, ...event.values };
        if (event.event === 'stderr') {
          const line = String(event.values.line ?? '').toLowerCase();
          if (/failed|could not|\berror\b|no default|unsupported/.test(line)) {
            log.warn('dsp host native', entry);
          } else {
            log.info('dsp host native', entry);
          }
        } else {
          log.info('dsp host lifecycle', entry);
        }
      },
      onDiagnostic: (event: IDspDiagnosticEvent) => {
        // Logged as well as forwarded. A window that has already gone is
        // exactly the case where the reason it went is worth keeping.
        switch (event.severity) {
          case 'debug':
            log.debug('dsp host diagnostic', event);
            break;
          case 'info':
            log.info('dsp host diagnostic', event);
            break;
          case 'warn':
            log.warn('dsp host diagnostic', event);
            break;
          default:
            log.error('dsp host diagnostic', event);
            break;
        }
        publish('dsp-host-diagnostic', event);
      },
    });
    return supervisor;
  };

  ipcMain.handle('dsp-host-status', (): IDspHostStatus => statusOf());

  ipcMain.handle('dsp-host-start', async (): Promise<IDspHostStatus> => {
    const host = ensureSupervisor();
    if (!host) {
      return unavailable;
    }
    await host.start();
    if (!(await host.setRawSharing(rawSharing || rawLibrary))) {
      throw new Error('Could not restore raw sharing on the Library engine.');
    }
    /*
     * A model downloaded in an earlier session has to be handed over here.
     *
     * Nothing else does it. `loadVoiceModel` was only ever called from the
     * download handler, so the model engaged exactly once — in the session it
     * was fetched — and every launch after that started with the file sitting
     * on disk, the card offering no download because it was present, and the
     * module reporting itself unavailable forever.
     */
    if (host.getState() === 'ready' && isDenoiseModelPresent()) {
      const runtime = onnxRuntimeLibraryPath();
      if (runtime) {
        try {
          await host.loadVoiceModel(denoiseModelPath(), runtime);
        } catch {
          // The stage reports itself unavailable, which is already correct.
        }
      }
    }
    return statusOf();
  });

  ipcMain.handle('dsp-host-stop', async (): Promise<IDspHostStatus> => {
    await supervisor?.stop();
    return statusOf();
  });

  ipcMain.handle('dsp-host-device-open', async (): Promise<boolean> => {
    if (!supervisor || supervisor.getState() !== 'ready') {
      return false;
    }
    try {
      return await supervisor.openDevice();
    } catch {
      // The supervisor has already reported why through its diagnostic
      // channel; a rejection here would only reach a `.catch` in the renderer
      // that could say nothing more specific.
      return false;
    }
  });

  ipcMain.handle('dsp-host-device-close', async (): Promise<boolean> => {
    if (!supervisor || supervisor.getState() !== 'ready') {
      return false;
    }
    try {
      return await supervisor.closeDevice();
    } catch {
      return false;
    }
  });

  ipcMain.handle(
    'dsp-host-snapshot',
    async (_event, values: unknown, revision: unknown): Promise<boolean> => {
      if (!supervisor || supervisor.getState() !== 'ready') {
        return false;
      }
      // Refused whole rather than repaired. A snapshot with one bad value is a
      // chain nobody chose, and guessing which value was meant is how a preset
      // silently becomes a different preset.
      if (
        !Array.isArray(values) ||
        values.length !== NATIVE_DSP_PARAMETERS.length ||
        !values.every(isFiniteNumber) ||
        !Number.isInteger(revision)
      ) {
        return false;
      }
      try {
        return await supervisor.applySnapshot(values, revision as number);
      } catch {
        return false;
      }
    },
  );

  /**
   * The whole chain, arrays included.
   *
   * Separate from `dsp-host-snapshot` because they carry different shapes: the
   * snapshot is the flat parameter table, and this is the one that can hold
   * sixty-four EQ bands. `isChainWirePayload` checks the length against the
   * band count the payload itself declares, so a truncated message is refused
   * rather than decoded into a shorter rack.
   */
  ipcMain.handle(
    'dsp-host-chain',
    async (_event, values: unknown): Promise<boolean> => {
      if (!supervisor || supervisor.getState() !== 'ready') {
        return false;
      }
      if (!isChainWirePayload(values)) {
        return false;
      }
      try {
        return await supervisor.applyChain(values);
      } catch {
        return false;
      }
    },
  );

  /**
   * The measured noise floor for the track now playing, or null to clear it.
   *
   * Validated here rather than trusted: the renderer is the only sender and
   * main the only forwarder, but the boundary is where a malformed message
   * stops, and "the only caller is ours" is a property of today's code rather
   * than of the channel. A wrong length reaching the host would be read as
   * band levels shifted into the hum partials.
   */
  ipcMain.handle(
    'dsp-host-noise-profile',
    async (_event, values: unknown): Promise<boolean> => {
      if (!supervisor || supervisor.getState() !== 'ready') {
        return false;
      }
      if (values === null || values === undefined) {
        try {
          return await supervisor.setNoiseProfile(undefined);
        } catch {
          return false;
        }
      }
      if (
        !Array.isArray(values) ||
        values.length !== NOISE_PROFILE_WIRE_LENGTH ||
        !values.every(
          (entry) => typeof entry === 'number' && Number.isFinite(entry),
        )
      ) {
        return false;
      }
      try {
        return await supervisor.setNoiseProfile(values);
      } catch {
        return false;
      }
    },
  );

  /**
   * Whether the Voice model is on disk, so the card can offer the download.
   *
   * Separate from loading it: the answer is wanted before the host is even
   * running, and it is what turns a switch that would do nothing into a
   * button that says what it needs.
   */
  ipcMain.handle('dsp-denoise-model-state', async (): Promise<boolean> =>
    isDenoiseModelPresent(),
  );

  /**
   * Fetch the model, then hand it and the runtime to the host.
   *
   * Both together, because neither is any use alone: a module pointed at a
   * model with no runtime is a control that reads as ready while doing
   * nothing. Progress goes back on its own channel so the card can show it
   * from the first second rather than after ten megabytes of silence.
   */
  /** The model's download stopped; its request answers false. */
  ipcMain.handle('dsp-denoise-model-cancel', (): void => {
    cancelDenoiseModelDownload();
  });

  ipcMain.handle(
    'dsp-denoise-model-download',
    async (event): Promise<boolean> => {
      const ok = await downloadDenoiseModel(({ received, total }) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send('dsp-denoise-model-progress', { received, total });
        }
      });
      if (!ok) {
        return false;
      }
      await onVoiceModelChanged?.().catch((error) => {
        log.error('Could not refresh output voice processing', error);
      });
      /*
       * The answer is about the FILE, not about the engine.
       *
       * This used to report false whenever the host was not running or the
       * runtime could not be found, reasoning that the card should not claim a
       * module the engine had not accepted. The effect was the opposite of
       * careful: the card reset itself to "missing" after a successful
       * ten-megabyte download, so the button looked like it had done nothing
       * and pressing it again re-ran the whole thing. Whether the ENGINE has
       * the model is a different fact, and the card already has that one live
       * from `voiceModelLoaded` in the meter frame.
       */
      const runtime = onnxRuntimeLibraryPath();
      if (runtime && supervisor && supervisor.getState() === 'ready') {
        try {
          await supervisor.loadVoiceModel(denoiseModelPath(), runtime);
        } catch {
          // Engaging can wait for the next start. The file is downloaded and
          // its hash verified, which is what was actually asked for.
        }
      }
      return true;
    },
  );

  /**
   * The Custom crossfade curve, as 128 gains: outgoing then incoming.
   *
   * Its own channel rather than a transport verb because the verb channel
   * carries four numbers and this is an array, and because a shape that
   * arrives truncated must be refused here rather than half-applied to a
   * fade the listener is in the middle of.
   */
  ipcMain.handle(
    'dsp-host-crossfade-table',
    async (_event, values: unknown): Promise<boolean> => {
      if (!supervisor || supervisor.getState() !== 'ready') {
        return false;
      }
      if (
        !Array.isArray(values) ||
        values.length !== CROSSFADE_TABLE_POINTS * 2 ||
        !values.every(isFiniteNumber)
      ) {
        return false;
      }
      try {
        return await supervisor.setCrossfadeTable(values);
      } catch {
        return false;
      }
    },
  );

  /**
   * The transport, as one channel with a verb rather than eight channels.
   *
   * Eight would each need their own validation and their own name in the
   * preload, for messages that differ only in which of two numbers matters.
   * The verb is checked against a closed list, so an unknown one is refused
   * here rather than reaching the host as a command it would have to reject.
   */
  ipcMain.handle(
    'dsp-host-transport',
    async (
      _event,
      verb: unknown,
      deck: unknown,
      value: unknown,
      extra: unknown,
    ): Promise<boolean> => {
      if (!supervisor || supervisor.getState() !== 'ready') {
        return false;
      }
      const slot = Number.isInteger(deck) ? (deck as number) : -1;
      if (slot < 0 || slot > 1) {
        return false;
      }
      // The song playing is out of the host for a tag write: a play, a
      // pause or a seek is kept for it coming back.
      const kept = deckRelease.intercept(
        typeof verb === 'string' ? verb : '',
        slot,
        value,
      );
      if (kept !== undefined) {
        if (verb === 'play' || verb === 'pause') {
          isHostPlaying = verb === 'play';
        }
        return kept;
      }
      try {
        switch (verb) {
          case 'play': {
            const applied = await supervisor.setPlaying(true);
            isHostPlaying = applied;
            return applied;
          }
          case 'pause':
            isHostPlaying = false;
            return await supervisor.setPlaying(false);
          case 'select':
            return await orders.select(slot === 0 ? 0 : 1);
          case 'unload':
            // An unload while playing is a stop by another name; the renderer
            // does not always pause first.
            isHostPlaying = false;
            decks.paths[slot === 0 ? 0 : 1] = undefined;
            // The host drops the next track it was asked to ready too.
            decks.spare = undefined;
            return await supervisor.unloadDeck(slot);
          case 'seek':
            return isFiniteNumber(value)
              ? await supervisor.seekDeck(slot, value)
              : false;
          case 'crossfade': {
            if (!isFiniteNumber(value) || !Number.isInteger(extra)) {
              return false;
            }
            return await orders.crossfade(
              slot === 0 ? 0 : 1,
              value,
              extra as number,
            );
          }
          case 'volume':
            // Clamped again in the host; a renderer is the half of this app
            // that loads remote content.
            return isFiniteNumber(value)
              ? await supervisor.setVolume(Math.min(1, Math.max(0, value)))
              : false;
          case 'analysis':
            // The panel mounting and unmounting, which is the only caller.
            return await supervisor.setAnalysis(value !== 0);
          case 'channels':
            // The meter under the outputs, while it is on screen.
            return await supervisor.setChannelLevels(value !== 0);
          case 'gains':
            return isFiniteNumber(value) && isFiniteNumber(extra)
              ? await supervisor.setTrackGains(value, extra, true)
              : false;
          // A deck's own gain and its layer's (`setDeckGain` in `wire.ts`),
          // clamped as the volume is.
          case 'deck-gain':
            return isFiniteNumber(value)
              ? await supervisor.setDeckGain(
                  slot,
                  Math.min(1, Math.max(0, value)),
                )
              : false;
          case 'layer-gain':
            return isFiniteNumber(value)
              ? await supervisor.setLayerGain(
                  slot,
                  Math.min(1, Math.max(0, value)),
                )
              : false;
          default:
            return false;
        }
      } catch {
        return false;
      }
    },
  );

  /**
   * A path, and the one channel that takes one.
   *
   * Main owns the executable and never accepts a path for it; this accepts a
   * path for a MEDIA file, which is a different thing and still needs saying:
   * the host opens it read-only through a decoder that knows two container
   * formats, and anything it cannot parse is refused rather than played as
   * silence.
   */
  ipcMain.handle(
    'dsp-host-load',
    async (_event, deck: unknown, mediaPath: unknown): Promise<boolean> => {
      if (!supervisor || supervisor.getState() !== 'ready') {
        return false;
      }
      const slot = Number.isInteger(deck) ? (deck as number) : -1;
      if (slot < 0 || slot > 1 || typeof mediaPath !== 'string' || !mediaPath) {
        return false;
      }
      try {
        deckRelease.noteLoad();
        const loaded = await supervisor.loadDeck(slot, mediaPath);
        decks.paths[slot === 0 ? 0 : 1] = loaded ? mediaPath : undefined;
        return loaded;
      } catch {
        return false;
      }
    },
  );

  /**
   * A file onto the deck the host chooses (`HOST_DECKS`): the track about to
   * be faded or cut to, answered with its deck, or the next track, which the
   * host readies when a deck is free. Null when there is no deck to name.
   */
  ipcMain.handle(
    'dsp-host-load-for',
    async (
      _event,
      purpose: unknown,
      mediaPath: unknown,
      startSeconds: unknown,
    ): Promise<number | null> => {
      if (!supervisor || supervisor.getState() !== 'ready') {
        return null;
      }
      if (
        (purpose !== 'handoff' && purpose !== 'spare') ||
        typeof mediaPath !== 'string' ||
        !mediaPath
      ) {
        return null;
      }
      const start =
        typeof startSeconds === 'number' &&
        Number.isFinite(startSeconds) &&
        startSeconds > 0
          ? startSeconds
          : 0;
      try {
        return await orders.loadFor(purpose, mediaPath, start);
      } catch {
        return null;
      }
    },
  );

  registerDspHostLayerIpc(() => supervisor);

  ipcMain.handle(
    'dsp-host-parameter',
    async (
      _event,
      parameterId: unknown,
      index: unknown,
      value: unknown,
      revision: unknown,
    ): Promise<boolean> => {
      if (!supervisor || supervisor.getState() !== 'ready') {
        return false;
      }
      if (
        typeof parameterId !== 'number' ||
        !isNativeParameterId(parameterId) ||
        !isFiniteNumber(value) ||
        !Number.isInteger(revision) ||
        (index !== undefined && !Number.isInteger(index))
      ) {
        return false;
      }
      try {
        const ack = await supervisor.setParameter(
          parameterId,
          index as number | undefined,
          value,
          revision as number,
        );
        return ack.status === 0;
      } catch {
        return false;
      }
    },
  );
};

/**
 * Take the host down with the app.
 *
 * A host left running holds an audio endpoint open, and an endpoint held by a
 * process whose parent has gone is one Windows only reclaims when it notices.
 * Called from `before-quit` rather than `will-quit`, because the shutdown is
 * asynchronous and `will-quit` is already too late to wait for anything.
 */
/**
 * The running host's process id, or undefined while it is not running.
 *
 * For the process list, which shows it alongside Electron's own — it is our
 * child rather than Electron's, so `getAppMetrics` has never heard of it and
 * Task Manager files it away from the FluidEQ group entirely.
 */
export const dspHostPid = (): number | undefined => supervisor?.getPid();

/**
 * What the host process costs, as the host itself measured it.
 *
 * The same list, and the one row Electron cannot fill in: `getAppMetrics`
 * covers Electron's children and this is a separate executable. Undefined
 * until its first sample arrives, which is within a frame of it starting.
 */
export const dspHostStats = (): IHostStats | undefined =>
  supervisor?.getStats();

/**
 * Is FluidEQ playing something right now?
 *
 * Answers false whenever the host is not up, so a crashed or not-yet-started
 * host reads as "nothing is playing" rather than as a reason to hold an update
 * back forever. The flag itself is set by the transport verbs above.
 */
export const isDspHostPlaying = (): boolean =>
  isHostPlaying && supervisor?.getState() === 'ready';

export const shutdownDspHost = async (): Promise<void> => {
  const host = supervisor;
  supervisor = undefined;
  isHostPlaying = false;
  lastFrame = undefined;
  await host?.stop();
};
