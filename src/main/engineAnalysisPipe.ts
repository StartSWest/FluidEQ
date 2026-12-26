/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/
import fs from 'fs';
import net from 'net';
import path from 'path';
import { ipcMain, WebContents } from 'electron';
import log from 'electron-log';
import { normaliseEndpointGuid } from '../common/engineHealth';
import {
  ENGINE_ANALYSIS_CHANNEL,
  IEngineAnalysis,
} from '../common/dsp/engineAnalysis';
import decodeEngineAnalysis from './dspHost/engineAnalysis';
import {
  answerChannelReads,
  createEngineChannelReads,
  type IChannelSource,
  type IOutputChannels,
} from './engineChannelReads';
import { readChannelsAnswer } from './engineChannels';
import { ANALYSIS_MAX_FRAME_BYTES } from '../common/dsp/analysisWire';
import {
  ENGINE_PREAMP_CHANNEL,
  ENGINE_PREAMP_MAX_DB,
  ENGINE_PREAMP_MIN_DB,
  IEnginePreamp,
} from '../common/enginePreamp';
import { linuxEngineRoot } from './linux/linuxEngineFiles';

const PIPE = '\\\\.\\pipe\\FluidEQ-Engine-Analysis';
/**
 * Linux: in the user's runtime folder, else the engine's — the engine's own
 * rule (`analysis_link_linux.cpp`). A socket path is limited to 107 bytes,
 * which the runtime folder never comes near.
 */
const linuxAnalysisSocketPath = () =>
  process.env.XDG_RUNTIME_DIR?.startsWith('/')
    ? path.join(process.env.XDG_RUNTIME_DIR, 'fluideq-analysis.sock')
    : path.join(linuxEngineRoot(), 'analysis.sock');
const MAX_FRAME = ANALYSIS_MAX_FRAME_BYTES;
const GUID = /^\{?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\}?$/i;
/** "FEQS", the process-stats reply's magic in `analysis_link.cpp`. */
const STATS_MAGIC = 0x53514546;
const STATS_SIZE = 24;

/** What the process hosting the FluidEQ Engine costs, as it measured itself. */
export interface IEngineProcessStats {
  pid: number;
  workingSetBytes: number;
  cpuSeconds: number;
}

/**
 * A frame (1), the preamp (2) or each channel's level (4); the stats request (3)
 * has its own slot.
 */
type TCommand = 1 | 2 | 4;
/** Nobody looks at the channels any more. The engine answers nothing to it. */
const CHANNELS_LET_GO = 5;

interface ISource extends IChannelSource {
  socket: net.Socket;
  endpoint?: string;
  rate: number;
  pending: boolean;
  enabled: boolean;
  active: boolean;
  latest?: IEngineAnalysis;
  supportsPreamp?: boolean;
  preampPending?: boolean;
  preamp?: IEnginePreamp;
  /** An out-of-range preamp reading has been logged for this connection. */
  preampRefused?: boolean;
  /** Said by the handshake: this engine answers the process-stats request. */
  supportsStats?: boolean;
  statsPending?: boolean;
  /** Stats asked for while another request was on the wire. */
  statsQueued?: boolean;
  /** Everyone waiting for this connection's next stats answer. */
  statsWaiters: ((stats: IEngineProcessStats | undefined) => void)[];
  channelsPending?: boolean;
  /**
   * Asked for while another request was on the wire, each once and in the
   * order they were asked: three things ask, and with one place for them all
   * the last to ask kept the other two waiting for good.
   */
  queued: Set<TCommand>;
}

/** Every engine connection: the DSP page reads them, and `measureEngineProcesses`. */
const sources = new Set<ISource>();

/** One request on the wire; each connection carries one at a time. */
const send = (source: ISource, command: TCommand | 3) => {
  source.pending = true;
  source.preampPending = command === 2;
  source.statsPending = command === 3;
  source.channelsPending = command === 4;
  if (command === 1) {
    source.enabled = true;
  }
  source.socket.write(Buffer.from([command]));
};

const requestFrame = (source: ISource, command: TCommand) => {
  if (source.pending) {
    let inFlight: TCommand | 3 = 1;
    if (source.preampPending) {
      inFlight = 2;
    } else if (source.statsPending) {
      inFlight = 3;
    } else if (source.channelsPending) {
      inFlight = 4;
    }
    if (inFlight !== command) {
      source.queued.add(command);
    }
    return;
  }
  send(source, command);
};

const channelReads = createEngineChannelReads(sources, {
  ask: (source) => requestFrame(source, 4),
  letGo: (source) => {
    source.queued.delete(4);
    source.socket.write(Buffer.from([CHANNELS_LET_GO]));
  },
});

/** Each channel of an output, for the window and for a line of its own. */
export const outputChannels: IOutputChannels = {
  leave: channelReads.leave,
  take: (asker, endpoint) => {
    if (GUID.test(endpoint)) {
      return channelReads.take(asker, normaliseEndpointGuid(endpoint));
    }
    channelReads.leave(asker);
    return null;
  },
};

/**
 * Asked in a slot of its own, so a frame or a preamp request already waiting
 * can never push it out. It used to share their one slot and was simply not
 * sent when the DSP page had a frame queued, which left whoever was waiting
 * on the number with the answer to some earlier question.
 */
const requestStats = (source: ISource) => {
  if (source.statsPending || source.statsQueued) {
    return;
  }
  if (source.pending) {
    source.statsQueued = true;
    return;
  }
  send(source, 3);
};

/**
 * What the processes the FluidEQ Engine runs in have cost up to now, one
 * entry per process, answered by each of them when asked.
 *
 * NOW, NOT AT THE PREVIOUS QUESTION. This used to hand back whatever the
 * engine had said the last time it was asked and ask again for next time, so
 * every reading of audiodg's processor time was the one taken at the reading
 * before. The performance log books the difference between two readings to
 * what was on screen between them, which put each stretch's audio service
 * time in the stretch after it: in a 2.4.0 report a 168.9-minute stretch with
 * music playing showed none at all, and the 0.6 minutes after it 1862% of one
 * core — the whole 168.9 minutes, divided by 36 seconds. Over the report as a
 * whole audiodg had used about a quarter of a core.
 *
 * The engine answers on its own thread from lock-free meter reads
 * (`analysis_link.cpp`), so the wait is milliseconds; a connection that
 * closes answers with nothing and is left out.
 *
 * Every output the engine runs on holds a connection, and on an ordinary
 * machine they all live in the one audiodg.exe — so the answers are keyed by
 * process id, or the same audio service would be listed, and its memory
 * added to the total, once per output. Only a connection whose handshake said
 * it can answer is asked: an older engine reads the question as "meters off"
 * and never replies, which would hold that connection's one request slot —
 * the DSP page's measurements with it — and this wait, for good.
 */
export const measureEngineProcesses = async (): Promise<
  IEngineProcessStats[]
> => {
  const answers = await Promise.all(
    [...sources]
      .filter((source) => source.endpoint !== undefined && source.supportsStats)
      .map(
        (source) =>
          new Promise<IEngineProcessStats | undefined>((resolve) => {
            source.statsWaiters.push(resolve);
            requestStats(source);
          }),
      ),
  );
  const byPid = new Map<number, IEngineProcessStats>();
  answers.forEach((stats) => {
    const known = stats ? byPid.get(stats.pid) : undefined;
    if (stats && (!known || stats.cpuSeconds > known.cpuSeconds)) {
      byPid.set(stats.pid, stats);
    }
  });
  return [...byPid.values()];
};

/** Hands one answer, or none, to everyone waiting on this connection. */
const answerStats = (
  source: ISource,
  stats: IEngineProcessStats | undefined,
) => {
  source.statsWaiters.splice(0).forEach((resolve) => resolve(stats));
};

// Pull only while the DSP surface is painting. A single outstanding request
// per endpoint bounds both IPC traffic and the pipe's queue under backpressure.
const startEngineAnalysisPipe = (
  getWindow: () => { webContents: WebContents } | null,
): Promise<void> => {
  // Linux's engine speaks the same protocol over a local socket.
  if (process.platform !== 'win32' && process.platform !== 'linux') {
    return Promise.resolve();
  }
  ipcMain.handle(ENGINE_PREAMP_CHANNEL, (event, endpoint: unknown) => {
    if (
      event.sender !== getWindow()?.webContents ||
      typeof endpoint !== 'string' ||
      !GUID.test(endpoint)
    ) {
      return undefined;
    }
    const target = normaliseEndpointGuid(endpoint);
    let result: IEnginePreamp | undefined;
    sources.forEach((source) => {
      if (source.endpoint !== target || !source.supportsPreamp) {
        return;
      }
      if (
        source.preamp &&
        (!result ||
          (source.preamp.active &&
            (!result.active || source.preamp.gainDb < result.gainDb)))
      ) {
        result = source.preamp;
      }
      requestFrame(source, 2);
    });
    return result;
  });
  answerChannelReads(getWindow, outputChannels);
  let wanted: string | undefined;
  let owner: WebContents | undefined;
  const disable = () => {
    wanted = undefined;
    sources.forEach((source) => {
      if (source.enabled) {
        source.socket.write(Buffer.from([0]));
      }
      source.enabled = false;
      source.active = false;
      source.latest = undefined;
      source.queued.delete(1);
    });
  };
  ipcMain.handle(ENGINE_ANALYSIS_CHANNEL, (event, endpoint: unknown) => {
    if (event.sender !== getWindow()?.webContents) {
      return undefined;
    }
    if (owner !== event.sender) {
      owner = event.sender;
      owner.once('destroyed', disable);
      owner.on('render-process-gone', disable);
      owner.on('did-start-loading', disable);
    }
    if (endpoint === null) {
      disable();
      return undefined;
    }
    if (typeof endpoint !== 'string' || !GUID.test(endpoint)) {
      return undefined;
    }
    const next = normaliseEndpointGuid(endpoint);
    if (wanted !== next) {
      disable();
    }
    wanted = next;
    let result: IEngineAnalysis | undefined;
    let connected = false;
    sources.forEach((source) => {
      if (source.endpoint !== wanted) {
        return;
      }
      connected = connected || source.active;
      // Some drivers instantiate more than one APO on an endpoint. Prefer
      // the stream carrying signal rather than letting an idle one blank it.
      if (
        source.latest &&
        (!result ||
          Math.max(...source.latest.frame.peaks) >
            Math.max(...result.frame.peaks))
      ) {
        result = source.latest;
      }
      source.latest = undefined;
      requestFrame(source, 1);
    });
    return connected ? result : null;
  });

  const server = net.createServer((socket) => {
    const source: ISource = {
      socket,
      rate: 0,
      pending: false,
      enabled: false,
      active: false,
      statsWaiters: [],
      queued: new Set(),
      channels: new Map(),
    };
    sources.add(source);
    let buffered = Buffer.alloc(0);
    socket.on('data', (data: Buffer) => {
      buffered = Buffer.concat([buffered, data]);
      if (buffered.length > MAX_FRAME + 48) {
        socket.destroy();
        return;
      }
      if (source.endpoint === undefined) {
        if (buffered.length < 44) {
          return;
        }
        const endpoint = buffered
          .subarray(0, 40)
          .toString('ascii')
          .replace(/\0.*$/, '');
        const rate = buffered.readUInt32LE(40);
        if (!GUID.test(endpoint) || rate < 8_000 || rate > 384_000) {
          socket.destroy();
          return;
        }
        source.endpoint = normaliseEndpointGuid(endpoint);
        // A bit per thing the engine can answer, in the byte after the GUID's
        // terminator (`analysis_link.cpp`). Engines before 1.8 send exactly 1.
        const capabilities = buffered[39];
        source.supportsPreamp = capabilities % 2 === 1;
        source.supportsStats = Math.floor(capabilities / 2) % 2 === 1;
        source.supportsChannels = Math.floor(capabilities / 4) % 2 === 1;
        source.rate = rate;
        buffered = buffered.subarray(44);
      }
      while (buffered.length >= 4) {
        const size = buffered.readUInt32LE(0);
        if (source.preampPending) {
          if (size !== 12) {
            socket.destroy();
            return;
          }
          if (buffered.length < 16) {
            return;
          }
          if (buffered.readUInt32LE(4) !== 0x50414546) {
            socket.destroy();
            return;
          }
          const gainDb = buffered.readFloatLE(8);
          const flags = buffered.readUInt32LE(12);
          // A well-framed reply whose numbers are out of range is left out,
          // not taken as a broken stream: this connection also carries the
          // DSP page's readings, and closing it over the preamp blanked every
          // stage's graph while Punch held the level over 0 dB
          // (`ENGINE_PREAMP_MAX_DB`). Only a wrong size or magic loses the
          // framing, and only those close it.
          if (
            Number.isFinite(gainDb) &&
            gainDb >= ENGINE_PREAMP_MIN_DB &&
            gainDb <= ENGINE_PREAMP_MAX_DB &&
            flags <= 3
          ) {
            source.preamp = {
              gainDb,
              enabled: flags % 2 === 1,
              active: flags >= 2,
            };
          } else if (!source.preampRefused) {
            source.preampRefused = true;
            log.warn('FluidEQ Engine preamp reading out of range, left out', {
              endpoint: source.endpoint,
              gainDb,
              flags,
            });
          }
          source.preampPending = false;
          source.pending = false;
          buffered = buffered.subarray(16);
        } else if (source.statsPending) {
          if (size !== STATS_SIZE) {
            socket.destroy();
            return;
          }
          if (buffered.length < STATS_SIZE + 4) {
            return;
          }
          const pid = buffered.readUInt32LE(8);
          const workingSetBytes = Number(buffered.readBigUInt64LE(12));
          // CPU time arrives in the 100 ns ticks `GetProcessTimes` counts in.
          const cpuSeconds = Number(buffered.readBigUInt64LE(20)) / 1e7;
          if (buffered.readUInt32LE(4) !== STATS_MAGIC || pid === 0) {
            socket.destroy();
            return;
          }
          source.statsPending = false;
          source.pending = false;
          buffered = buffered.subarray(STATS_SIZE + 4);
          answerStats(source, { pid, workingSetBytes, cpuSeconds });
        } else if (source.channelsPending) {
          const answer = readChannelsAnswer(buffered);
          if (answer === 'broken') {
            socket.destroy();
            return;
          }
          if (answer === 'partial') {
            return;
          }
          if (answer.levels) {
            channelReads.heard(source, answer.levels);
          }
          source.channelsPending = false;
          source.pending = false;
          buffered = buffered.subarray(size + 4);
        } else if (size === 0xffffffff && source.pending) {
          source.pending = false;
          source.active = false;
          source.latest = undefined;
          buffered = buffered.subarray(4);
        } else {
          if (size > MAX_FRAME || !source.pending) {
            socket.destroy();
            return;
          }
          if (buffered.length < size + 4) {
            return;
          }
          source.pending = false;
          source.active = true;
          if (size > 0) {
            const payload = buffered.subarray(4, size + 4);
            const frame = decodeEngineAnalysis(payload);
            if (!frame) {
              socket.destroy();
              return;
            }
            if (source.enabled && source.endpoint === wanted) {
              source.latest = { sampleRate: source.rate, frame };
            }
          }
          buffered = buffered.subarray(size + 4);
        }
        // Stats first: somebody is waiting on them, and a frame asked a
        // millisecond later is still the DSP page's next frame.
        if (!source.pending && source.statsQueued) {
          source.statsQueued = false;
          send(source, 3);
        } else if (!source.pending) {
          const [command] = source.queued;
          if (command !== undefined) {
            source.queued.delete(command);
            requestFrame(source, command);
          }
        }
      }
    });
    socket.on('error', (error) => {
      log.warn('FluidEQ Engine display connection failed', error.message);
    });
    socket.on('close', () => {
      sources.delete(source);
      answerStats(source, undefined);
    });
  });
  return new Promise((resolve) => {
    server.on('error', (error) => {
      log.warn('FluidEQ Engine display pipe could not start', error.message);
      resolve();
    });
    // audiodg.exe runs as LOCAL SERVICE. Its display connection must be able
    // to write measurements; the default Windows pipe ACL grants only reads.
    // This pipe accepts bounded analysis records and sends only demand bytes.
    if (process.platform === 'linux') {
      // Linux: the engine is this user's own process, so the socket stays
      // private to the user. One left by an earlier run that ended without
      // closing it would refuse the bind, and nothing else serves this name.
      const socketPath = linuxAnalysisSocketPath();
      fs.mkdirSync(path.dirname(socketPath), { recursive: true });
      fs.rmSync(socketPath, { force: true });
      server.listen({ path: socketPath }, resolve);
      return;
    }
    server.listen(
      { path: PIPE, readableAll: true, writableAll: true },
      resolve,
    );
  });
};

export default startEngineAnalysisPipe;
