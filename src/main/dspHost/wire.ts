/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/
import decodeRoomReport from '../../common/dsp/roomReport';

/**
 * The binary frames the native host speaks, from this side.
 *
 * The layouts are fixed by `native/dsp-host/src/wire.h`, where a `static_assert`
 * holds each size. These numbers are the same numbers written a second time,
 * because a TypeScript decoder cannot ask a C compiler what `sizeof` returned —
 * so if one of those assertions ever fails, this file is what changes.
 *
 * Little-endian throughout. Every platform FluidEQ ships on is little-endian
 * and the frames are memcpy'd on the other side; a big-endian port would need
 * a byte-swap on the host, not a second code path here.
 */
import {
  ANALYSIS_BASS_FORGE_BANDS,
  ANALYSIS_BINS,
  ANALYSIS_DEESSER_BANDS,
  ANALYSIS_DEESSER_HEADER_BYTES,
  ANALYSIS_EQ_DETAIL_BINS,
  ANALYSIS_EQ_DETAIL_WINDOW,
  ANALYSIS_FOOTSTEPS_HEADER_BYTES,
  ANALYSIS_GAME_HEADER_BYTES,
  ANALYSIS_DYNAMICS_HEADER_BYTES,
  ANALYSIS_DYNAMICS_TAG,
  ANALYSIS_HEADER_BYTES,
  ANALYSIS_MAX_BANDS,
  ANALYSIS_SCOPE_PAIRS,
  ANALYSIS_STAGES,
  ANALYSIS_VOICE_HEADER_BYTES,
  ANALYSIS_VOICE_TAG,
} from '../../common/dsp/analysisWire';
import type {
  IHostAnalysis,
  IHostAnalysisDeEsser,
  IHostAnalysisFootsteps,
  IHostAnalysisDynamics,
  IHostAnalysisGame,
  IHostAnalysisVoice,
  TAnalysisStage,
} from '../../common/dsp/analysisWire';
import { CHAIN_PARAM_LEAD } from '../../common/dsp/chainWire';
import {
  IEngineLatency,
  TLatencyStage,
  normaliseEndpointGuid,
} from '../../common/engineHealth';
import { nameChannels, type ISongChannels } from '../../common/channelLevels';
import { CROSSFADE_TABLE_POINTS } from '../../common/dsp/crossfadeShape';
import {
  NOISE_PROFILE_BANDS,
  NOISE_PROFILE_WIRE_LENGTH,
} from '../../common/dsp/noiseProfile';

/**
 * Must match `FEQ_WIRE_PROTOCOL_VERSION`. Bump BOTH whenever a frame layout
 * changes, so a stale host is refused at the handshake with a legible reason
 * rather than desynchronising on its first frame of that kind.
 */
export const HOST_WIRE_PROTOCOL_VERSION = 11;

export const HANDSHAKE_BYTES = 104;
export const COMMAND_BYTES = 32;
export const ACK_BYTES = 32;
export const TELEMETRY_BYTES = 192;
export const STATS_BYTES = 24;
export const CHANNELS_BYTES = 112;

export const MAGIC_HANDSHAKE = 0x48514546;
export const MAGIC_COMMAND = 0x43514546;
export const MAGIC_ACK = 0x41514546;
export const MAGIC_TELEMETRY = 0x54514546;
export const MAGIC_ANALYSIS = 0x4e514546;
export const MAGIC_STATS = 0x53514546;
export const MAGIC_CHANNELS = 0x4c514546;

// The agreement about what these bytes mean lives in src/common, because the
// renderer needs it too and may not import from src/main. Re-exported so the
// host-side callers still have one place to look.
export {
  ANALYSIS_BASS_FORGE_BANDS,
  ANALYSIS_BINS,
  ANALYSIS_HEADER_BYTES,
  ANALYSIS_MAX_BANDS,
  ANALYSIS_SCOPE_PAIRS,
  ANALYSIS_STAGES,
} from '../../common/dsp/analysisWire';
export type {
  IHostAnalysis,
  TAnalysisStage,
} from '../../common/dsp/analysisWire';

export const HOST_COMMANDS = {
  hello: 1,
  start: 2,
  stop: 3,
  setParameter: 4,
  applySnapshot: 5,
  runOfflineBlocks: 6,
  shutdown: 7,
  setDiagnosticSignal: 8,
  /** The whole chain, bands included. See `encodeChainSettings`. */
  applyChain: 9,
  loadDeck: 10,
  unloadDeck: 11,
  setPlaying: 12,
  seekDeck: 13,
  selectDeck: 14,
  crossfade: 15,
  setTrackGains: 16,
  renderToFile: 17,
  setAnalysis: 18,
  setVolume: 19,
  setCrossfadeTable: 20,
  /**
   * The measured noise floor. A zero-length payload clears it.
   *
   * Its own command rather than part of the chain snapshot, for the same
   * reason `setTrackGains` is: it comes from analysis and changes once per
   * track, not once per knob-drag.
   */
  setNoiseProfile: 21,
  /** Model path, newline, runtime path, as UTF-8. Empty payload unloads. */
  loadVoiceModel: 22,
  setRawSharing: 23,
  /**
   * A deck's LAYER: a second file the deck plays in lockstep with its own,
   * each at a gain of its own — the Karaoke's backing track and its separated
   * voice, under two faders. The host side is `feq_player_load_layer` and its
   * neighbours in the native player (`player.h`), held by
   * `player_layer_test.cpp`; the contract is written down here too, beside
   * the numbers, so the two halves cannot be read apart.
   *
   * `setDeckGain` (24): `parameterIndex` the deck, `value` the linear gain of
   * the deck's own file, 0 to 1, gliding over 20 ms as the volume does. No
   * payload — and that is load-bearing: it is the command the app probes
   * with. A host that predates layers answers any command it does not know
   * UNSUPPORTED (`host_commands.cpp`, `default:`) and reads nothing after the
   * frame, so a payload-free probe leaves the stream in step. A probe with a
   * payload would desynchronise every host built before it.
   *
   * `loadLayer` (25): `parameterIndex` the deck, `parameterId` the byte length
   * of the UTF-8 path that follows; zero bytes takes the layer off. Sent only
   * to a host that answered `setDeckGain` APPLIED. The layer is decoded by the
   * deck's decoder thread into a read-ahead indexed by the DECK's own frame
   * counter, so a layer frame can only ever be mixed with the deck frame it
   * was decoded for: joined where the deck has reached (in over 20 ms) or
   * from the first frame of a load or seek still on its way; moved by every
   * SEEK_DECK of the deck in the same command; taken off by every LOAD_DECK or
   * UNLOAD_DECK of it, which also puts the two gains back to 1 and 0. The
   * audio thread sums `own * deckGain + layer * layerGain`. A layer frame not
   * decoded yet, past the layer's end or of a file that would not open is
   * silence for that frame, coming back in over 20 ms — the deck never waits
   * for its layer, and the two never part, which is the whole point of having
   * the host mix them rather than two players. Taken off or replaced, the
   * layer leaves over 20 ms. The deck's position, duration and state in
   * telemetry stay the deck's own file's.
   *
   * `setLayerGain` (26): `parameterIndex` the deck, `value` the layer's gain,
   * 0 to 1, gliding over 20 ms. No payload.
   */
  setDeckGain: 24,
  loadLayer: 25,
  setLayerGain: 26,
  /**
   * Whether the channels of a song with more than two are being shown:
   * `parameterId` non-zero to be sent them (`decodeChannels`). No payload, so
   * a host from before it answers UNSUPPORTED and stays in step, and one that
   * is never asked sends no frame an older app would not know.
   */
  setChannelLevels: 27,
} as const;

/** `parameterId` for `setDiagnosticSignal`; `value` carries the frequency. */
export const DIAGNOSTIC_SIGNALS = {
  silence: 0,
  sine: 1,
} as const;

export type THostCommand = (typeof HOST_COMMANDS)[keyof typeof HOST_COMMANDS];

/**
 * `loadDeck` with the deck left to the host (`FEQ_DECK_HANDOFF` and
 * `FEQ_DECK_SPARE` in wire.h), `value` being the position to cue it at, in
 * seconds.
 *
 * `handoff` is the track about to be faded or cut to, and the ack's
 * `sanitizedValue` is the deck the host put it on: the free one, or inside a
 * running fade the quieter one, which only the host can know. `spare` names
 * the next track, which the host readies on whichever deck is free once one
 * is, and acknowledges with -1.
 */
export const HOST_DECKS = {
  handoff: 2,
  spare: 3,
} as const;

export type THostDeckPurpose = keyof typeof HOST_DECKS;

export const HOST_STATUS = {
  applied: 0,
  rejected: 1,
  unsupported: 2,
} as const;

export interface IHostHandshake {
  protocolVersion: number;
  parameterSchemaVersion: number;
  abiVersion: number;
  parameterCount: number;
  /**
   * The host's `sizeof(FeqWireAnalysisFrame)`, which must equal
   * `ANALYSIS_HEADER_BYTES` or the stream cannot be sliced at all.
   *
   * Zero from a host built before the field existed, which is not a frame
   * size and is refused the same way any other mismatch is.
   */
  analysisFrameBytes: number;
  coreVersion: string;
  architecture: string;
  buildRevision: string;
  /** "wasapi-shared", or "unsupported" on a platform with no backend yet. */
  backend: string;
}

export interface IHostAck {
  status: number;
  requestId: number;
  acceptedRevision: number;
  appliedAtSampleFrame: number;
  sanitizedValue: number;
}

/**
 * What the host process costs, measured by the host process.
 *
 * Electron's `getAppMetrics` knows only Electron's own children and the host is
 * a separate executable, so this is the only place either number exists. It
 * arrives every half second of audio while something plays, and after any
 * work the host does with nothing playing — never on a clock of its own.
 */
export interface IHostStats {
  /** The same measure Electron reports for its own rows: the working set. */
  workingSetBytes: number;
  /**
   * CPU time the host has used since it started, in seconds — a running
   * total, so the process list fits a rate over whatever span it chooses, and
   * a host that has done nothing since its last sample reads as idle without
   * sending another.
   */
  cpuSeconds: number;
}

export interface IHostTelemetry {
  sequence: number;
  appliedRevision: number;
  framesProcessed: number;
  latencyFrames: number;
  processingLatency?: IEngineLatency;
  processingEndpoint?: string;
  /**
   * Which endpoint generation this frame belongs to.
   *
   * Changes when the host has reopened the device — following a default-output
   * change, or recovering one that went away. A reopen rebuilds the player, so
   * every deck is empty afterwards and only the renderer knows what to put back.
   */
  deviceGeneration: number;
  peak: [number, number];
  callbackP50Us: number;
  callbackP99Us: number;
  /** Device periods that went unserved. Only the device thread can see these. */
  xruns: number;
  drops: number;
  repairedSamples: number;
  sampleRate: number;
  channels: number;
  /**
   * The transport, from the engine that is actually playing it.
   *
   * The seek bar and the end of a track used to come from a muted `<audio>`
   * element decoding the same file a second time. Two clocks that could
   * disagree, and did.
   */
  activeDeck: number;
  /** 0 empty, 1 ready, 2 ended. Ended is end-of-track. */
  deckState: number;
  deckPositionSeconds: number;
  /** Zero when the decoder could not say, which is legal for some streams. */
  deckDurationSeconds: number;
}

/** A C `char[]` is NUL-padded, not NUL-terminated when it exactly fits. */
const readFixedString = (
  view: DataView,
  offset: number,
  length: number,
): string => {
  const bytes = new Uint8Array(view.buffer, view.byteOffset + offset, length);
  const end = bytes.indexOf(0);
  return Buffer.from(bytes.subarray(0, end < 0 ? length : end)).toString(
    'utf8',
  );
};

export const encodeCommand = (command: {
  command: THostCommand;
  requestId: number;
  settingsRevision?: number;
  parameterId?: number;
  parameterIndex?: number;
  value?: number;
}): Buffer => {
  const frame = Buffer.alloc(COMMAND_BYTES);
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  view.setUint32(0, MAGIC_COMMAND, true);
  view.setUint16(4, HOST_WIRE_PROTOCOL_VERSION, true);
  view.setUint16(6, command.command, true);
  view.setUint32(8, command.requestId, true);
  view.setUint32(12, command.settingsRevision ?? 0, true);
  view.setUint32(16, command.parameterId ?? 0, true);
  // -1 rather than 0 for "no index": 0 is band one, and a missing index that
  // decays to it silently edits the first band of the rack.
  view.setInt32(20, command.parameterIndex ?? -1, true);
  view.setFloat64(24, command.value ?? 0, true);
  return frame;
};

/** The doubles that follow an `applySnapshot` command, in table order. */
export const encodeSnapshotPayload = (values: readonly number[]): Buffer => {
  const payload = Buffer.alloc(values.length * 8);
  const view = new DataView(
    payload.buffer,
    payload.byteOffset,
    payload.byteLength,
  );
  values.forEach((value, at) => view.setFloat64(at * 8, value, true));
  return payload;
};

/**
 * The whole chain as a flat array of doubles, bands last.
 *
 * The same layout `chainParams` writes for the parity fixtures and
 * `feq_chain_settings_decode` reads at runtime. One layout rather than two: the
 * twenty-seven whole-chain fixtures push settings through that decoder against
 * the real worklet, so this is exercised by them rather than being a second
 * encoder that agrees with the first until a field is added to one of them.
 *
 * The lead is IMPORTED rather than restated. This file held its own copy at 69
 * through two bumps of the real one — 77, then 78 — and the drift went
 * unnoticed because the check below cannot fire: every
 * caller reaches it through the `dsp-host-chain` handler, which has already run
 * `isChainWirePayload` — that one checks the length exactly against the band
 * count the payload declares, so a floor of any value is strictly weaker than
 * what has already passed. A second authority that can never disagree out loud
 * is worse than none: it reads as a check while proving nothing.
 *
 * The floor stays because `encodeChainPayload` is exported and the next caller
 * may not come through that handler. It just no longer owns a number.
 */
export const encodeChainPayload = (values: readonly number[]): Buffer => {
  if (values.length < CHAIN_PARAM_LEAD) {
    throw new Error(
      `chain payload: ${values.length} values, expected at least ${CHAIN_PARAM_LEAD}`,
    );
  }
  return encodeSnapshotPayload(values);
};

/**
 * The Custom curve, as both sides sampled: outgoing first, then incoming.
 *
 * One payload rather than two commands because a half-applied shape is a fade
 * whose two decks were drawn against different curves, which is a level step
 * in the middle of the overlap.
 */
/**
 * The measured floor, whose length is fixed rather than declared.
 *
 * Unlike the chain snapshot there is exactly one array in here and its size is
 * a compile-time constant on both sides, so an exact check is possible and is
 * therefore what this does. `feq_wire` refuses any other length outright.
 */
export const encodeNoiseProfilePayload = (
  values: readonly number[],
): Buffer => {
  if (values.length !== NOISE_PROFILE_WIRE_LENGTH) {
    throw new Error(
      `noise profile: ${values.length} values, expected ${NOISE_PROFILE_WIRE_LENGTH}`,
    );
  }
  return encodeSnapshotPayload(values);
};

export const encodeCrossfadeTablePayload = (
  values: readonly number[],
): Buffer => {
  const expected = CROSSFADE_TABLE_POINTS * 2;
  if (values.length !== expected) {
    throw new Error(
      `crossfade table: ${values.length} values, expected ${expected}`,
    );
  }
  return encodeSnapshotPayload(values);
};

/**
 * `loadDeck`'s payload: the path as UTF-8, and for a song played under its own
 * level (`foldTrimDb` in the Library's analysis) a NUL and that many dB as a
 * double. Its byte length is the command's `parameterId`: a path with an accent
 * in it is longer in UTF-8 than in JavaScript, and the host reads bytes. A host
 * that predates the trim reads the payload whole and its path ends at the NUL.
 */
export const encodeDeckFilePayload = (path: string, foldTrimDb = 0): Buffer => {
  const name = Buffer.from(path, 'utf8');
  if (!(foldTrimDb < 0)) {
    return name;
  }
  const trim = Buffer.alloc(1 + Float64Array.BYTES_PER_ELEMENT);
  trim.writeDoubleLE(foldTrimDb, 1);
  return Buffer.concat([name, trim]);
};

/** Two doubles: the input gain and the master loudness gain, both in dB. */
export const encodeTrackGainsPayload = (
  inputGainDb: number,
  masterLoudnessGainDb: number,
): Buffer => encodeSnapshotPayload([inputGainDb, masterLoudnessGainDb]);

export const decodeHandshake = (frame: Buffer): IHostHandshake | undefined => {
  if (frame.length < HANDSHAKE_BYTES) {
    return undefined;
  }
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  if (view.getUint32(0, true) !== MAGIC_HANDSHAKE) {
    return undefined;
  }
  return {
    protocolVersion: view.getUint32(4, true),
    parameterSchemaVersion: view.getUint32(8, true),
    abiVersion: view.getUint32(12, true),
    parameterCount: view.getUint32(16, true),
    // Offset 20, the word that used to be reserved.
    analysisFrameBytes: view.getUint32(20, true),
    coreVersion: readFixedString(view, 24, 24),
    architecture: readFixedString(view, 48, 16),
    buildRevision: readFixedString(view, 64, 24),
    backend: readFixedString(view, 88, 16),
  };
};

export const decodeAck = (frame: Buffer): IHostAck | undefined => {
  if (frame.length < ACK_BYTES) {
    return undefined;
  }
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  if (view.getUint32(0, true) !== MAGIC_ACK) {
    return undefined;
  }
  return {
    status: view.getUint16(6, true),
    requestId: view.getUint32(8, true),
    acceptedRevision: view.getUint32(12, true),
    appliedAtSampleFrame: Number(view.getBigUint64(16, true)),
    sanitizedValue: view.getFloat64(24, true),
  };
};

export const decodeStats = (frame: Buffer): IHostStats | undefined => {
  if (frame.length < STATS_BYTES) {
    return undefined;
  }
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  if (view.getUint32(0, true) !== MAGIC_STATS) {
    return undefined;
  }
  return {
    // Offset 4 is the padding word that aligns the double at 16.
    workingSetBytes: Number(view.getBigUint64(8, true)),
    cpuSeconds: view.getFloat64(16, true),
  };
};

/** The most channels a frame names, `FEQ_WIRE_CHANNELS`. */
const WIRE_CHANNELS = 8;

/** Each channel of the song on the deck being heard; undefined for a frame
 * whose words are not levels. */
export const decodeChannels = (frame: Buffer): ISongChannels | undefined => {
  if (frame.length < CHANNELS_BYTES) {
    return undefined;
  }
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  const channels = view.getUint32(4, true);
  if (view.getUint32(0, true) !== MAGIC_CHANNELS || channels > WIRE_CHANNELS) {
    return undefined;
  }
  const at = (run: number, channel: number) =>
    16 + (run * WIRE_CHANNELS + channel) * 4;
  const speakers: number[] = [];
  const levels: { peak: number; rms: number }[] = [];
  for (let channel = 0; channel < channels; channel += 1) {
    const peak = view.getFloat32(at(1, channel), true);
    const rms = view.getFloat32(at(2, channel), true);
    if (!(peak >= 0) || !(rms >= 0)) {
      return undefined;
    }
    speakers.push(view.getUint32(at(0, channel), true));
    levels.push({ peak, rms });
  }
  return {
    levels: nameChannels(speakers, levels),
    isPlaying: view.getUint32(8, true) !== 0,
  };
};

const processingLatencyOf = (view: DataView): IEngineLatency | undefined => {
  const rate = view.getUint32(80, true);
  const frames = view.getUint32(112, true);
  if (rate < 8000 || rate > 384000 || frames === 0xffffffff) {
    return undefined;
  }
  // Eight delaying stages in the host's order. The eighth word, at 144, was
  // the final guard's look-ahead until the guard was removed on 2026-09-22,
  // and carries the De-esser's look-ahead since; the mask stays at 148.
  const delayed: TLatencyStage[] = [
    'linearEq',
    'restoration',
    'leveler',
    'room',
    'bassPunch',
    'maximizer',
    'headroom',
    'deEsser',
  ];
  // The bits of `feq_chain_active_stages`: the De-esser's and Footsteps'
  // appended, then the Knob EQ's and Dynamics', which add no delay and are
  // listed for being on, then Dialogue's.
  const active: TLatencyStage[] = [
    'leveler',
    'restoration',
    'exciter',
    'bassForge',
    'linearEq',
    'bassPunch',
    'room',
    'dimension',
    'maximizer',
    'headroom',
    'master',
    'deEsser',
    'footsteps',
    'knobEq',
    'dynamics',
    'dialogue',
  ];
  // The bits in the lower half; Dialogue's own delay in the upper, the frame
  // having no word left for it.
  const word = view.getUint32(148, true);
  const mask = word % 0x10000;
  const counts = [
    ...delayed.map((stage, index) => ({
      stage,
      frames: view.getUint32(116 + index * 4, true),
    })),
    {
      stage: 'dialogue' as TLatencyStage,
      frames: Math.floor(word / 0x10000),
    },
  ];
  if (counts.reduce((sum, part) => sum + part.frames, 0) !== frames) {
    return undefined;
  }
  const parts = active.flatMap((stage, index) => {
    const count = counts.find((part) => part.stage === stage)?.frames ?? 0;
    // eslint-disable-next-line no-bitwise -- This field is the native active-stage bitmask.
    const enabled = (mask & (1 << index)) !== 0;
    return count > 0 || enabled
      ? [{ stage, frames: count, active: enabled }]
      : [];
  });
  return { rate, frames, parts };
};

/** The De-esser's window, offsets 560 to 783 (`feq_wire_deesser_report`). */
const decodeDeEsser = (view: DataView): IHostAnalysisDeEsser => {
  const count = Math.min(view.getUint32(588, true), ANALYSIS_DEESSER_BANDS);
  const run = (from: number) =>
    Array.from({ length: count }, (_unused, band) =>
      view.getFloat32(from + band * 4, true),
    );
  return {
    reductionDb: view.getFloat32(560, true),
    frequencyHz: view.getFloat32(564, true),
    confidence: view.getFloat32(568, true),
    centre: view.getFloat32(572, true),
    shape: view.getFloat32(576, true),
    onset: view.getFloat32(580, true),
    sibilanceDb: view.getFloat32(584, true),
    bandHz: run(592),
    bandLevelDb: run(592 + ANALYSIS_DEESSER_BANDS * 4),
    bandThresholdDb: run(592 + ANALYSIS_DEESSER_BANDS * 8),
    bandCutDb: run(592 + ANALYSIS_DEESSER_BANDS * 12),
  };
};

/** Footsteps' window, offsets 784 to 811 (`feq_wire_footsteps_report`). */
const decodeFootsteps = (view: DataView): IHostAnalysisFootsteps => ({
  levelDb: view.getFloat32(784, true),
  cueDb: view.getFloat32(788, true),
  bedDb: view.getFloat32(792, true),
  liftDb: [
    view.getFloat32(796, true),
    view.getFloat32(800, true),
    view.getFloat32(804, true),
  ],
  calmDb: view.getFloat32(808, true),
});

/** The Game filter's window, offsets 816 to 835 (`feq_wire_footsteps_report`). */
const decodeGame = (view: DataView): IHostAnalysisGame => ({
  environmentDb: view.getFloat32(816, true),
  ambience: view.getFloat32(820, true),
  voice: view.getFloat32(824, true),
  voiceDb: view.getFloat32(828, true),
  duckDb: view.getFloat32(832, true),
});

/** The tagged current Dynamics readings, appended at offset 840. */
const decodeDynamics = (view: DataView): IHostAnalysisDynamics | undefined => {
  if (view.getUint32(840, true) !== ANALYSIS_DYNAMICS_TAG) {
    return undefined;
  }
  const active = view.getUint32(844, true);
  const levelDb: [number, number, number] = [
    view.getFloat32(848, true),
    view.getFloat32(852, true),
    view.getFloat32(856, true),
  ];
  const gainDb: [number, number, number] = [
    view.getFloat32(860, true),
    view.getFloat32(864, true),
    view.getFloat32(868, true),
  ];
  if (active > 1 || ![...levelDb, ...gainDb].every(Number.isFinite)) {
    return undefined;
  }
  return { active: active === 1, levelDb, gainDb };
};

/**
 * How many of the arrival tap's long-window bins follow the EQ tap's: 0 in a
 * header before the mic's readings, `undefined` for a header that cannot be
 * this build's (the tag missing, or a size this build never writes), which
 * refuses the frame as a bad EQ detail size does.
 */
const voiceDetailBinsOf = (
  header: Buffer,
  headerBytes: number,
): number | undefined => {
  if (headerBytes < ANALYSIS_VOICE_HEADER_BYTES) {
    return 0;
  }
  if (header.readUInt32LE(872) !== ANALYSIS_VOICE_TAG) {
    return undefined;
  }
  const window = header.readUInt32LE(888);
  const bins = header.readUInt32LE(892);
  if (window !== 0 && window !== ANALYSIS_EQ_DETAIL_WINDOW) {
    return undefined;
  }
  if (bins !== 0 && (window === 0 || bins !== ANALYSIS_EQ_DETAIL_BINS)) {
    return undefined;
  }
  return bins;
};

/**
 * A mic's gate, offsets 872 to 895, and from engine 1.33 Voice level's gain
 * and level at 896 and 900; the tag was checked with the length.
 */
const decodeVoice = (
  view: DataView,
  detail: Float32Array | undefined,
  headerBytes: number,
): IHostAnalysisVoice | undefined => {
  const active = view.getUint32(876, true);
  const gateLevelDb = view.getFloat32(880, true);
  const gateGainDb = view.getFloat32(884, true);
  const level =
    headerBytes >= ANALYSIS_HEADER_BYTES
      ? {
          levelGainDb: view.getFloat32(896, true),
          levelHeardDb: view.getFloat32(900, true),
        }
      : undefined;
  if (
    active > 1 ||
    !Number.isFinite(gateLevelDb) ||
    !Number.isFinite(gateGainDb) ||
    (level !== undefined &&
      (!Number.isFinite(level.levelGainDb) ||
        !Number.isFinite(level.levelHeardDb)))
  ) {
    return undefined;
  }
  return {
    active: active === 1,
    gateLevelDb,
    gateGainDb,
    ...(level ?? {}),
    ...(detail ? { detail } : {}),
  };
};

export const decodeTelemetry = (frame: Buffer): IHostTelemetry | undefined => {
  if (frame.length < TELEMETRY_BYTES) {
    return undefined;
  }
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  if (view.getUint32(0, true) !== MAGIC_TELEMETRY) {
    return undefined;
  }
  return {
    appliedRevision: view.getUint32(4, true),
    sequence: Number(view.getBigUint64(8, true)),
    framesProcessed: Number(view.getBigUint64(16, true)),
    latencyFrames: view.getUint32(24, true),
    processingLatency: processingLatencyOf(view),
    processingEndpoint: normaliseEndpointGuid(readFixedString(view, 152, 40)),
    // Offset 28, the field that used to be reserved. Bumped by the host on
    // every endpoint reopen; see `device_generation` in wire.h.
    deviceGeneration: view.getUint32(28, true),
    peak: [view.getFloat32(32, true), view.getFloat32(36, true)],
    callbackP50Us: view.getFloat64(40, true),
    callbackP99Us: view.getFloat64(48, true),
    xruns: Number(view.getBigUint64(56, true)),
    drops: Number(view.getBigUint64(64, true)),
    repairedSamples: Number(view.getBigUint64(72, true)),
    sampleRate: view.getUint32(80, true),
    channels: view.getUint32(84, true),
    activeDeck: view.getUint32(88, true),
    deckState: view.getUint32(92, true),
    // 96, not 92: the two doubles are eight-aligned, so the compiler leaves no
    // gap here only because the two words above it fill one.
    deckPositionSeconds: view.getFloat64(96, true),
    deckDurationSeconds: view.getFloat64(104, true),
  };
};

/**
 * How many bytes the frame starting here occupies, or 0 if it is unknown.
 *
 * The stream carries four different frame kinds at four different lengths,
 * so a reader cannot slice on a fixed stride. It reads the magic first and is
 * told how far the next one begins — and an unrecognised magic means the
 * stream has desynchronised, which is a fault to report rather than a byte to
 * skip past hoping to resynchronise on the next one.
 */
export const frameLengthFor = (magic: number): number => {
  switch (magic) {
    case MAGIC_HANDSHAKE:
      return HANDSHAKE_BYTES;
    case MAGIC_ACK:
      return ACK_BYTES;
    case MAGIC_TELEMETRY:
      return TELEMETRY_BYTES;
    case MAGIC_STATS:
      return STATS_BYTES;
    case MAGIC_CHANNELS:
      return CHANNELS_BYTES;
    case MAGIC_ANALYSIS:
      // The header only. Its own fields say what follows, so the reader asks
      // `analysisFrameLength` once it holds this much.
      return ANALYSIS_HEADER_BYTES;
    default:
      return 0;
  }
};

/**
 * The full length of an analysis frame, read from its own header.
 *
 * Returns 0 when the header does not describe something this build can read —
 * a different bin count, an impossible stage bit, a payload beyond any sane
 * size. Zero means "refuse the stream" rather than "skip this frame", and that
 * is deliberate: the length is how the reader finds the next frame at all, so
 * a header that cannot be trusted has already lost the stream. Guessing would
 * turn one bad frame into every later frame being misread as audio.
 */
export const analysisFrameLength = (
  header: Buffer,
  headerBytes: number = ANALYSIS_HEADER_BYTES,
): number => {
  if (header.length < headerBytes) {
    return 0;
  }
  const stageMask = header.readUInt32LE(8);
  const bins = header.readUInt32LE(12);
  const pairs = header.readUInt32LE(16);
  const bands = header.readUInt32LE(20);
  if (bins !== ANALYSIS_BINS) {
    return 0;
  }
  if (pairs !== 0 && pairs !== ANALYSIS_SCOPE_PAIRS) {
    return 0;
  }
  // stage_mask IS a bit field on the wire; spelling a mask test as
  // arithmetic hides what it is.
  // eslint-disable-next-line no-bitwise
  if (stageMask >= 1 << ANALYSIS_STAGES.length) {
    return 0;
  }
  if (bands > ANALYSIS_MAX_BANDS) {
    return 0;
  }
  // The EQ tap's long window: zero from every writer before it, and only
  // ever the one size and count from a writer that has it.
  const detailWindow = header.readUInt32LE(84);
  const detailBins = header.readUInt32LE(88);
  if (detailWindow !== 0 && detailWindow !== ANALYSIS_EQ_DETAIL_WINDOW) {
    return 0;
  }
  if (
    detailBins !== 0 &&
    (detailWindow === 0 || detailBins !== ANALYSIS_EQ_DETAIL_BINS)
  ) {
    return 0;
  }
  const voiceBins = voiceDetailBinsOf(header, headerBytes);
  if (voiceBins === undefined) {
    return 0;
  }
  let present = 0;
  for (let stage = 0; stage < ANALYSIS_STAGES.length; stage += 1) {
    // stage_mask IS a bit field on the wire; spelling a mask test as
    // arithmetic hides what it is.
    // eslint-disable-next-line no-bitwise
    if ((stageMask & (1 << stage)) !== 0) {
      present += 1;
    }
  }
  return (
    headerBytes +
    present * bins * Float32Array.BYTES_PER_ELEMENT +
    pairs * 2 * Float32Array.BYTES_PER_ELEMENT +
    bands * 2 * Float32Array.BYTES_PER_ELEMENT +
    detailBins * Float32Array.BYTES_PER_ELEMENT +
    voiceBins * Float32Array.BYTES_PER_ELEMENT
  );
};

/**
 * One analysis frame. `headerBytes` is the header the writer was built with:
 * the Library host's is always this build's, an engine before the rest of
 * the Game filter (`ENGINE_GAME_SINCE`) writes the 816 bytes before it, one
 * before Footsteps (`ENGINE_FOOTSTEPS_SINCE`) the 784 before those, and one before
 * the De-esser (`ENGINE_DEESSER_SINCE`) the 560 before those, which
 * `engineAnalysis.ts` tries in turn when this build's does not fit.
 */
export const decodeAnalysis = (
  frame: Buffer,
  headerBytes: number = ANALYSIS_HEADER_BYTES,
): IHostAnalysis | undefined => {
  if (frame.length < headerBytes) {
    return undefined;
  }
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  if (view.getUint32(0, true) !== MAGIC_ANALYSIS) {
    return undefined;
  }
  const stageMask = view.getUint32(8, true);
  const bins = view.getUint32(12, true);
  const pairs = view.getUint32(16, true);
  const bands = view.getUint32(20, true);
  if (frame.length !== analysisFrameLength(frame, headerBytes)) {
    return undefined;
  }

  const spectra: Partial<Record<TAnalysisStage, Float32Array>> = {};
  let at = headerBytes;
  ANALYSIS_STAGES.forEach((stage, index) => {
    // stage_mask IS a bit field on the wire; spelling a mask test as
    // arithmetic hides what it is.
    // eslint-disable-next-line no-bitwise
    if ((stageMask & (1 << index)) === 0) {
      return;
    }
    /**
     * Copied out rather than viewed in place.
     *
     * `frame` is a subarray of the transport's pending buffer, which is
     * reassigned and concatenated as the next chunk arrives. A `Float32Array`
     * over it would be a view onto bytes that are about to become a different
     * frame — the values would change under the renderer between one animation
     * frame and the next, which reads as noise in the spectrum.
     */
    const bytes = bins * Float32Array.BYTES_PER_ELEMENT;
    const copy = new Float32Array(bins);
    Buffer.from(frame.subarray(at, at + bytes)).copy(
      Buffer.from(copy.buffer, copy.byteOffset, bytes),
    );
    spectra[stage] = copy;
    at += bytes;
  });

  let scatter: Float32Array | undefined;
  if (pairs > 0) {
    const bytes = pairs * 2 * Float32Array.BYTES_PER_ELEMENT;
    scatter = new Float32Array(pairs * 2);
    Buffer.from(frame.subarray(at, at + bytes)).copy(
      Buffer.from(scatter.buffer, scatter.byteOffset, bytes),
    );
    at += bytes;
  }

  /**
   * Forge's two runs, read out of the header before the payload is walked.
   *
   * 320 is where the header ended once Denoise's forty floor bands followed
   * its six words, and 352 is eight floats past it. Both runs are the same
   * kind of number in the same units, so an offset four bytes out here does
   * not throw and does not look wrong — it draws the dry band against a
   * shifted copy of itself, which is a picture of a stage doing nothing on
   * material where it is working hard.
   */
  const bassForgeInputDb: number[] = [];
  const bassForgeOutputDb: number[] = [];
  for (let band = 0; band < ANALYSIS_BASS_FORGE_BANDS; band += 1) {
    bassForgeInputDb.push(view.getFloat32(320 + band * 4, true));
    bassForgeOutputDb.push(view.getFloat32(352 + band * 4, true));
  }

  // Amounts then levels, each  long, in the order the host wrote them.
  const bandAmounts: number[] = [];
  const bandLevels: number[] = [];
  for (let band = 0; band < bands; band += 1) {
    bandAmounts.push(view.getFloat32(at + band * 4, true));
  }
  at += bands * 4;
  for (let band = 0; band < bands; band += 1) {
    bandLevels.push(view.getFloat32(at + band * 4, true));
  }
  at += bands * 4;

  // The EQ tap's long window, copied out for the reason the spectra are.
  const detailWindow = view.getUint32(84, true);
  const detailBins = view.getUint32(88, true);
  let detail: Float32Array | undefined;
  if (detailBins > 0) {
    const bytes = detailBins * Float32Array.BYTES_PER_ELEMENT;
    detail = new Float32Array(detailBins);
    Buffer.from(frame.subarray(at, at + bytes)).copy(
      Buffer.from(detail.buffer, detail.byteOffset, bytes),
    );
    at += bytes;
  }
  // A mic's arrival tap's long window, after the EQ tap's, copied out too.
  const voiceBins = voiceDetailBinsOf(frame, headerBytes) ?? 0;
  let voiceDetail: Float32Array | undefined;
  if (voiceBins > 0) {
    const bytes = voiceBins * Float32Array.BYTES_PER_ELEMENT;
    voiceDetail = new Float32Array(voiceBins);
    Buffer.from(frame.subarray(at, at + bytes)).copy(
      Buffer.from(voiceDetail.buffer, voiceDetail.byteOffset, bytes),
    );
  }

  return {
    room: decodeRoomReport(
      view.getUint32(116, true),
      view.getFloat32(396, true),
    ),
    sequence: view.getUint32(4, true),
    spectra,
    scatter,
    correlation: view.getFloat64(24, true),
    peaks: [view.getFloat32(32, true), view.getFloat32(36, true)] as const,
    // Offsets 40 through 52: three band contributions then the organic mix.
    exciterBands: [
      view.getFloat32(40, true),
      view.getFloat32(44, true),
      view.getFloat32(48, true),
    ],
    exciterOrganic: view.getFloat32(52, true),
    // Offset 56; 60 is the padding that keeps the struct eight-byte aligned.
    maximizerReductionDb: view.getFloat32(56, true),
    dimensionGuard: view.getFloat32(60, true),
    master: {
      autoHeadroomReductionDb: view.getFloat32(64, true),
      autoHeadroomTruePeakDb: view.getFloat32(68, true),
    },
    // Offsets 72 through 92 were the final guard's six readings until the
    // guard was removed on 2026-09-22; the offsets after them stay where they
    // were. 84 and 88 carry the EQ tap's long window now (read above); the
    // other four are zeros nothing reads.
    normalizer: {
      inputPeaks: [view.getFloat32(96, true), view.getFloat32(100, true)],
      outputPeaks: [view.getFloat32(104, true), view.getFloat32(108, true)],
      appliedGainDb: view.getFloat32(112, true),
    },
    // Offset 116 is `reserved_tail`, the float that was padding the struct to
    // eight-byte alignment before these four followed it.
    loudness: {
      momentaryLufs: view.getFloat32(120, true),
      shortTermLufs: view.getFloat32(124, true),
      integratedLufs: view.getFloat32(128, true),
      rangeLu: view.getFloat32(132, true),
    },
    // Denoise came after Master loudness and so sits after it, at 136 rather
    // than the 120 it was written against. Appending is the rule here and not
    // a preference: the guards below are `length < ANALYSIS_HEADER_BYTES`, a
    // floor rather than an exact check, so a field placed above an existing
    // one does not fail — it reads whatever has moved into the old offset and
    // hands the panel a plausible number.
    denoise: {
      reductionDb: view.getFloat32(136, true),
      noiseFloorDb: view.getFloat32(140, true),
      clicksRepaired: view.getUint32(144, true),
      voiceUnderruns: view.getUint32(148, true),
      // 160 onward: forty floats of live floor, one per profile band.
      floorBandsDb: Array.from({ length: NOISE_PROFILE_BANDS }, (_unused, at) =>
        view.getFloat32(160 + at * 4, true),
      ),
      // Appended after the complete 400-byte v5 header. These are the gains
      // the audio received, not a curve reverse-engineered from the controls.
      hissReductionBandsDb: Array.from(
        { length: NOISE_PROFILE_BANDS },
        (_unused, at) => view.getFloat32(400 + at * 4, true),
      ),
      profileReady: view.getUint32(152, true) !== 0,
      voiceModelLoaded: view.getUint32(156, true) !== 0,
    },
    // Offsets 320 through 383, read above. Appended after Denoise's floor
    // bands for the same reason Denoise was appended after Master loudness: a
    // field inserted above an existing one moves every offset below it, and
    // floats decode into floats without complaint. This branch landed after
    // the floor bands, so it is these offsets that moved and not theirs.
    bassForge: { inputDb: bassForgeInputDb, outputDb: bassForgeOutputDb },
    // 384, 388, 392; 396 is the pad that keeps the frame eight-byte aligned.
    bassPunch: {
      transientGainDb: view.getFloat32(384, true),
      sustainGainDb: view.getFloat32(388, true),
      duckGainDb: view.getFloat32(392, true),
    },
    // Appended after the complete 560-byte header, and only in a frame that
    // has it: an engine before the De-esser has nothing to say about it.
    ...(headerBytes >= ANALYSIS_DEESSER_HEADER_BYTES
      ? { deEsser: decodeDeEsser(view) }
      : {}),
    // After the 784 bytes that end with the De-esser, from an engine that has
    // Footsteps.
    ...(headerBytes >= ANALYSIS_FOOTSTEPS_HEADER_BYTES
      ? { footsteps: decodeFootsteps(view) }
      : {}),
    // After the 816 bytes that end with Footsteps, from an engine that runs
    // the whole Game filter.
    ...(headerBytes >= ANALYSIS_GAME_HEADER_BYTES
      ? { game: decodeGame(view) }
      : {}),
    ...(headerBytes >= ANALYSIS_DYNAMICS_HEADER_BYTES
      ? { dynamics: decodeDynamics(view) }
      : {}),
    // After the 872 bytes that end with Dynamics, from an engine that reads
    // a mic's gate and its voice as it arrives.
    ...(headerBytes >= ANALYSIS_VOICE_HEADER_BYTES
      ? { voice: decodeVoice(view, voiceDetail, headerBytes) }
      : {}),
    // From a writer whose EQ spectrum is the live one; offsets 84 and 88 were
    // two of the retired guard's zeros, which is what every writer before
    // still sends.
    ...(detailWindow > 0 ? { eqLive: { detailWindow, detail } } : {}),
    bandAmounts,
    bandLevels,
  };
};
