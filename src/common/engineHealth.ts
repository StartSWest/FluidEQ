/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the FluidEQ Engine says it is doing on each output.
 *
 * The engine runs inside Windows' audio service, where nothing it does can
 * reach this window: it used to report only to its own log, so an engine
 * Windows never loaded, a convolution file it could not read and an EQ that
 * was working all looked the same from here. It now writes one small file per
 * output (`native/system-apo/src/status_file.h`), which main reads
 * (`src/main/engineHealth.ts`) and the window turns into a notice when the
 * engine is failing (`src/renderer/audio/engineTrouble.ts`).
 */

/**
 * What the engine was asked for and is not running, as the codes it writes.
 * A code this list does not know — an engine newer than this app — is still
 * shown, as something else that is not running.
 */
export const ENGINE_PROBLEMS = [
  'convolution',
  'graphic-eq',
  'eq-phase',
  'dsp-rack',
  'reload-failed',
  'unwatched',
] as const;

export type TEngineProblem = (typeof ENGINE_PROBLEMS)[number];

export const isEngineProblem = (code: string): code is TEngineProblem =>
  (ENGINE_PROBLEMS as readonly string[]).includes(code);

export interface IEngineOutputHealth {
  sourceAnalysis?: import('./dsp/sourceAnalysis').IEngineSourceAnalysis;
  /** `{GUID}`, upper-case — `normaliseEndpointGuid`. */
  endpoint: string;
  /**
   * Windows has this output's audio going through the engine right now. Read
   * as false as well when the audio process that wrote it is gone: a file
   * left by an audio service that has since restarted describes nothing.
   */
  locked: boolean;
  /** And the engine is changing it, rather than passing it through. */
  processing: boolean;
  /**
   * The engine can see FluidEQ running. False while this window is open
   * means the line between the two is down, and the EQ with it.
   */
  owner: boolean;
  /** `TEngineProblem` codes, or codes from an engine newer than this app. */
  problems: string[];
  /**
   * The engine's own sentence for why it is passing this output through —
   * "FluidEQ is not running", "no config.txt in the configuration directory",
   * and three more (`watcher_log.cpp`). Empty while it is processing.
   *
   * Written by the engine since the first status file and thrown away by the
   * app until 1.7.1, which is why a machine where the engine was attached and
   * silent produced a bug report that could not say why. It is English, from
   * the engine, so it is logged and reported rather than shown: the window
   * says what it means in the user's own language (`engineTrouble.ts`).
   */
  reason?: string;
  /**
   * The last named song live leveling finished on this output, from an
   * engine new enough to level by song. Absent otherwise.
   */
  lastSong?: IFinishedSong;
  /**
   * Sound has actually reached the engine on this output since Windows built
   * its chain — from an engine that counts it (`ENGINE_CARRIED_SINCE`).
   *
   * False while something is playing there is the one state every other
   * field calls healthy and a listener calls broken: Windows created the
   * engine in one of the output's effect slots and plays through a chain
   * that slot is not in, so `locked`, `processing` and `owner` are all true
   * and the EQ does nothing. Absent from an older engine, which says
   * nothing either way and must not be read as false.
   */
  carried?: boolean;
  /**
   * How many channels the stream Windows locked has, from an engine that
   * has the room (1.8 and up). Absent from older engines.
   */
  channels?: number;
  /**
   * What the room does with them — `off`, `no-head`, `no-recording` (a
   * recorded room whose recording is not there, 1.41), `front-stage`, `music`
   * (a stereo stream upmixed to the whole ring), `5.1`,
   * `7.1`, `on` — in the engine's words; the card's chip translates. Absent
   * from older engines.
   */
  room?: TRoomState;
  /**
   * The delay this output's audio has, as the engine measures it: the frames
   * it adds, at `rate`, and what each stage contributes (only those that add
   * anything — see `LATENCY_STAGES`). What the DSP and EQ pages show as the
   * lag. Absent from an engine older than game mode; nothing (0, no parts)
   * while the engine passes the sound through.
   */
  latency?: IEngineLatency;
  /**
   * Game mode: the Gaming chain on the rack, or the Games voicing — and only
   * while the engine is processing the output.
   */
  gameMode?: boolean;
  /**
   * This output is a second output the engine plays straight from another
   * output's engine (`ENGINE_SPLIT_SINCE`, `src/main/secondOutputRoute.ts`).
   * Absent on every other output and from older engines.
   */
  split?: IEngineSplit;
  /**
   * How long the engine's blocks take here, as of its last status write —
   * from an engine that times them (1.23), once a block has been timed.
   * Reported, never acted on: whether a machine keeps up is the report's
   * question, not the window's.
   */
  load?: IEngineLoad;
}

export interface IEngineSplit {
  /** The output it plays, `{GUID}` upper-case. */
  from: string;
  /** `waiting` until the main output has sound to give it. */
  state: 'waiting' | 'playing';
  /** The split reader's processing buffer, before this output's curves. */
  lagMs: number;
  /** Main's DSP already in the shared audio (engine 1.18+). */
  sourceDspMs?: number;
  /** This receiver's own curves, excluding its unused rack (engine 1.18+). */
  outputEqMs?: number;
  /** Times the main output's sound was not there in time, since it began. */
  underruns: number;
}

/**
 * How long the engine takes over Windows' audio blocks on one output, against
 * the time each block lasts (`native/system-apo/src/block_timing.h`). A call
 * that takes longer than its block is heard as gaps; GitHub issue 30's sound
 * cut in and out as Exciter bands were added, and no report could say
 * whether the engine had been too slow for that machine.
 */
export interface IEngineLoad {
  /** Blocks timed since Windows built the output's chain. */
  blocks: number;
  /** Of those, the ones that took more than half their own time. */
  overHalf: number;
  /** The slowest block's call, and how long that block lasts. */
  slowestMs: number;
  periodMs: number;
  /**
   * Only where a voice cleaner runs (a mic): the blocks its worker did not
   * deliver in time this stream, each played at the cleaner's last level
   * rather than cleaned, and the hops ahead it works with. Absent from an
   * output, and from an engine before these were written.
   */
  voiceLate?: number;
  voiceHops?: number;
}

/**
 * The engine's names for the stages that can delay an output's audio, in
 * the order the sound meets them.
 */
export const LATENCY_STAGES = [
  'leveler',
  'restoration',
  'deEsser',
  'dialogue',
  'exciter',
  'bassForge',
  'linearEq',
  'knobEq',
  'footsteps',
  'bassPunch',
  'room',
  'dimension',
  'dynamics',
  'maximizer',
  'headroom',
  'master',
  'eqPhase',
  'driver',
  'headset',
  'curve',
  'smart',
  'curvePhase',
  'convolution',
  'curves',
  'guard',
  'filters',
  'preamp',
] as const;

export type TLatencyStage = (typeof LATENCY_STAGES)[number];

export interface IEngineLatency {
  /** The stream's rate, which the frames below are frames of. */
  rate: number;
  /** Every stage together: what `GetLatency` hands Windows. */
  frames: number;
  /** The stages that add anything, in the order the audio meets them. */
  parts: { stage: TLatencyStage; frames: number; active?: boolean }[];
}

export const ROOM_STATES = [
  'off',
  'no-head',
  'no-recording',
  'front-stage',
  'music',
  '5.1',
  '7.1',
  'on',
] as const;

export type TRoomState = (typeof ROOM_STATES)[number];

export const isRoomState = (value: unknown): value is TRoomState =>
  typeof value === 'string' &&
  (ROOM_STATES as readonly string[]).includes(value);

/** What live leveling learned about one song — see `songLevels.ts`. */
export interface IFinishedSong {
  /** The app's own sixteen-hex-digit identity for the song. */
  id: string;
  /** The loudest settled short-term loudness heard, in LUFS. */
  levelLufs: number;
  /** The loudest true peak heard, in dBTP. */
  peakDb: number;
  /** Seconds of music the level was learned from. */
  seconds: number;
}

export interface IEngineHealth {
  outputs: IEngineOutputHealth[];
}

export const NO_ENGINE_HEALTH: IEngineHealth = { outputs: [] };

/** Asked by the window; answered with a fresh read. */
export const ENGINE_HEALTH_CHANNEL = 'engine-health';
/** Pushed to the window whenever what the engine says changes. */
export const ENGINE_HEALTH_CHANGED_CHANNEL = 'engine-health-changed';

/**
 * One spelling for an endpoint id, whichever side wrote it. The engine writes
 * what Windows hands it; the device list comes from a different API and
 * nothing promises the two agree on case or braces.
 */
export const normaliseEndpointGuid = (guid: string): string =>
  `{${guid
    .trim()
    .replace(/^\{|\}$/g, '')
    .toUpperCase()}}`;

/**
 * The first engine version that writes a status for every output it runs —
 * the binary version of `native/system-apo/src/engine.rc`, as the setup
 * helper reports it for the installed DLL (`dllVersion`).
 */
export const ENGINE_STATUS_SINCE: readonly [number, number] = [1, 1];

/**
 * The first engine version whose status says whether sound has reached it —
 * `IEngineOutputHealth.carried`.
 *
 * Its own gate rather than `ENGINE_STATUS_SINCE`, because the two answer
 * different questions: an engine from 1.1 writes statuses and can be
 * trusted about being locked, while only 1.9 can be trusted about a missing
 * `carried` meaning no audio has come rather than an engine that never says.
 */
export const ENGINE_CARRIED_SINCE: readonly [number, number] = [1, 9];

/** Whether `dllVersion` is at or past `since`; false when it cannot be read. */
export const engineAtLeast = (
  dllVersion: string | undefined,
  since: readonly [number, number],
): boolean => {
  const match = /^(\d+)\.(\d+)(?:\.\d+){0,2}$/.exec(dllVersion?.trim() ?? '');
  if (!match) {
    return false;
  }
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return major > since[0] || (major === since[0] && minor >= since[1]);
};

/**
 * Whether the installed engine writes status files, so that one missing
 * while sound plays means the engine is not running there.
 *
 * Without this, an engine from before status files existed — still installed
 * on a machine whose app was updated, or left in place by a `pnpm dev` that
 * started before the engine changed — was reported as not running on every
 * output it was audibly running, because it had never written a status and
 * never would. A version that cannot be read is treated the same way: the
 * notice has to be sure before it says the EQ is off.
 */
export const engineReportsStatus = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_STATUS_SINCE);

/**
 * Whether the installed engine says when sound reaches it, so `carried`
 * being false means no audio has come rather than an engine that never says.
 */
export const engineReportsCarried = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_CARRIED_SINCE);

/**
 * The first engine that shares raw source audio across Windows audio
 * processes. Earlier splits only connected endpoints inside one audiodg
 * process; treating them as generally available could leave a receiver
 * silently waiting forever. Older engines retain the helper copy path.
 */
export const ENGINE_SPLIT_SINCE: readonly [number, number] = [1, 20];

/**
 * The first engine that plays a band on the channels its `Channel:` line
 * names. Every one before read the line and played the band on both ears, so
 * a band kept to one ear would be heard on both with nothing to say so.
 */
export const ENGINE_CHANNELS_SINCE: readonly [number, number] = [1, 21];
export const engineKeepsEars = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_CHANNELS_SINCE);

/**
 * The DSP rack's EQ plays a band on the ear it names (`FeqChainEqBand::ear`,
 * carried in the band's switch word). An engine before reads the word as on
 * and plays the band on both ears; the Library's host is built with the app
 * and always has it.
 */
export const ENGINE_RACK_EARS_SINCE: readonly [number, number] = [1, 22];
export const engineRackKeepsEars = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_RACK_EARS_SINCE);

/**
 * The first engine that runs the De-esser (`deesser.h`). An older one reads
 * its words — the retired compressor's — and plays the rack without it, so
 * the page says the engine needs updating rather than letting the dials
 * look broken. The Library's host is built with the app and always has it.
 */
export const ENGINE_DEESSER_SINCE: readonly [number, number] = [1, 23];
export const engineRunsDeEsser = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_DEESSER_SINCE);

/**
 * The first engine that runs Footsteps (`footsteps.h`). Its settings ride a
 * trailer an older engine refuses whole, so main takes the trailer off for
 * one (`withoutFootsteps`) and the page says the engine needs updating. The
 * Library's host is built with the app and always has it.
 */
export const ENGINE_FOOTSTEPS_SINCE: readonly [number, number] = [1, 25];
export const engineRunsFootsteps = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_FOOTSTEPS_SINCE);

/**
 * The first engine that runs the whole Game filter — Environment, Dialogue
 * and Heavy beside the lift — from the trailer's schema 2, which 1.25
 * refuses whole; for that engine main writes the lift alone
 * (`asFootstepsAlone`) and the page says the rest needs the update.
 */
export const ENGINE_GAME_SINCE: readonly [number, number] = [1, 26];
export const engineRunsGame = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_GAME_SINCE);

/**
 * Dynamics, the upward and downward compressor, from its own DYNA trailer.
 * An older engine refuses a line carrying it and bypasses the whole rack, so
 * the app takes the trailer off for one (`withoutDynamics`).
 */
export const ENGINE_DYNAMICS_SINCE: readonly [number, number] = [1, 27];
export const engineRunsDynamics = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_DYNAMICS_SINCE);
/** The next engine adds measurements only; the audio algorithm is unchanged. */
export const ENGINE_DYNAMICS_METERS_SINCE: readonly [number, number] = [1, 28];
export const engineReportsDynamics = (
  dllVersion: string | undefined,
): boolean => engineAtLeast(dllVersion, ENGINE_DYNAMICS_METERS_SINCE);

/**
 * A microphone's Voice stage, from its own VOIC trailer, and the voice
 * cleaner's low-lag margin. An older engine refuses a line carrying the
 * trailer and bypasses the whole rack, so the app takes it off for one
 * (`withoutVoice`).
 */
export const ENGINE_VOICE_SINCE: readonly [number, number] = [1, 31];
export const engineRunsVoice = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_VOICE_SINCE);

/**
 * A mic's voice as it arrives and as the cleaner hears it, and its gate's own
 * level and gain: the Mic tab's Low cut, Noise cancelling and Gate pictures.
 * Readings only; an older engine's frames decode without them.
 */
export const ENGINE_VOICE_METERS_SINCE: readonly [number, number] = [1, 32];
/**
 * Voice level on a mic: the Voice trailer's schema 2, which an engine
 * before it refuses with the whole rack, so the app writes schema 1 for one.
 */
export const ENGINE_VOICE_LEVEL_SINCE: readonly [number, number] = [1, 33];
export const engineRunsVoiceLevel = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_VOICE_LEVEL_SINCE);

/**
 * A mic's Reverb: a trailer an engine before it refuses with the whole
 * rack, so the app takes it off for one.
 */
export const ENGINE_REVERB_SINCE: readonly [number, number] = [1, 33];
export const engineRunsReverb = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_REVERB_SINCE);

/**
 * The knob EQ, from its own KNOB trailer. An older engine refuses a line
 * carrying it and bypasses the whole rack, so the app takes the trailer off
 * for one (`withoutKnobEq`). 1.35, where the trailer gained Isolate: 1.34
 * read the trailer without it and was in no release.
 */
export const ENGINE_KNOB_EQ_SINCE: readonly [number, number] = [1, 35];
export const engineRunsKnobEq = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_KNOB_EQ_SINCE);

/**
 * Each band's own Saturation, from its DRIV trailer, and the stage's dial
 * played as Saturation rather than the Fuzz. An older engine refuses a line
 * carrying the trailer and bypasses the whole rack, so the app takes it off
 * for one (`withoutBandDrive`); its stage dial plays the Fuzz it had.
 */
export const ENGINE_BAND_DRIVE_SINCE: readonly [number, number] = [1, 37];
export const engineRunsBandDrive = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_BAND_DRIVE_SINCE);

/**
 * Dialogue, from its own DIAL trailer: a film's voices held over its blasts.
 * An older engine refuses a line carrying the trailer and bypasses the whole
 * rack, so the app takes it off for one (`withoutDialogue`), and the page
 * says the engine needs updating instead of showing dials that do nothing.
 */
export const ENGINE_DIALOGUE_SINCE: readonly [number, number] = [1, 38];
export const engineRunsDialogue = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_DIALOGUE_SINCE);

/**
 * Each channel of an output with more than two, measured by the engine and read
 * by the meter under the outputs. An older one is not asked, and its 5.1 or 7.1
 * output keeps the meter of left and right.
 */
export const ENGINE_CHANNEL_LEVELS_SINCE: readonly [number, number] = [1, 44];
export const engineMeasuresChannels = (
  dllVersion: string | undefined,
): boolean => engineAtLeast(dllVersion, ENGINE_CHANNEL_LEVELS_SINCE);

/** Versioned Room commands and truthful comparison telemetry. */
export const ENGINE_ROOM_SINCE: readonly [number, number] = [1, 11];
export const engineSupportsRoomUpgrade = (
  dllVersion: string | undefined,
): boolean => engineAtLeast(dllVersion, ENGINE_ROOM_SINCE);
/** The first released engine with Game mode and full processing delay parts. */
export const ENGINE_GAME_MODE_SINCE: readonly [number, number] = [1, 10];

export const engineSupportsGameMode = (
  dllVersion: string | undefined,
  reportedGameMode?: boolean,
): boolean =>
  // Development engines shipped this capability before their version changed.
  // Both true and false prove the field is supported; absent proves nothing.
  typeof reportedGameMode === 'boolean' ||
  engineAtLeast(dllVersion, ENGINE_GAME_MODE_SINCE);
