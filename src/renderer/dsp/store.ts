/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/
import { useSyncExternalStore } from 'react';
import type {
  IEqualizerSnapshot,
  IOutputDspEdit,
  IOutputEditor,
} from '../../common/outputSettings';
import { readOutputEditor } from '../utils/outputEditor';
import { withoutMonitors } from '../../common/dsp/monitors';
import { presetToneOf } from '../../common/dsp/presetTone';
import { setDspSourcePlayback } from './sourceAnalysis';
import {
  IRackHeld,
  TRackStep,
  rackAfter,
  rackApplied,
  rackLent,
  rackLoanEnded,
} from './rackSteps';

import {
  DSP_DEFAULTS,
  IDspSettings,
  clampDspSettings,
} from '../../common/dsp/chain';
import {
  appendPresetTone,
  encodeChainSettings,
  IPresetTone,
} from '../../common/dsp/chainWire';
import { readPresetTone, updatePresetTone } from './presetToneStore';
import { sendSystemDspChain } from './systemChain';
import {
  IRackGate,
  engineRunsRack,
  rackFor,
  readRackGate,
  updateRackGate,
} from './rackPlacement';

export {
  readDspBandAmounts,
  readDspBandLevels,
  readDspBassForgeBands,
  readDspBassPunchActivity,
  readDspChannelPeaks,
  readDspCorrelation,
  readDspDimensionGuard,
  readDspExciterBands,
  readDspExciterOrganic,
  readDspLoudness,
  readDspMaximizerReduction,
  readDspPeak,
  readDspScatter,
  setDspBandAmounts,
  setDspBandLevels,
  setDspBassForgeBands,
  setDspBassPunchActivity,
  setDspChannelPeaks,
  setDspCorrelation,
  setDspDimensionGuard,
  setDspExciterActivity,
  setDspLoudness,
  setDspMaximizerReduction,
  setDspPeak,
  setDspScatter,
} from './telemetryStore';
export * from './meterStore';

/**
 * Where the DSP settings live, and why they live outside React state.
 *
 * Two components need them and neither can own them. The panel is rendered by
 * `App`; the engine has to run where the `<audio>` element is, which is inside
 * `LibraryPlayerContext`. Lifting the state to a common ancestor would mean
 * re-rendering the whole player tree on every knob turn, and passing it down
 * would mean threading it through components that have nothing to do with it.
 *
 * Deliberately NOT part of `IState`. `IState` is what gets rendered into
 * Equalizer APO's config, and nothing here reaches APO — this is a Web Audio
 * graph on FluidEQ's own player. Putting it there would make every knob turn
 * rewrite a config file and force APO to reload, for a setting APO never reads.
 */
const STORAGE_KEY = 'fluideq.dsp.v1';

/**
 * Isolate is dropped HERE, on the way out of storage, and nowhere else.
 *
 * It belongs to this one moment: a monitoring mode that survived a restart
 * would have the rack playing harmonics only, with the control that did it two
 * tabs away. But it was first written into `clampDspSettings`, which looked
 * like the same thing and is not — that runs on every patch AND on every
 * message to the worklet, so the flag was stripped between the button and the
 * audio and the mode could never do anything at all.
 *
 * The lesson is the one the sanitiser's own name gives: it exists to make an
 * untrusted blob safe, and "should not persist" is a fact about storage rather
 * than about validity.
 */
const readStored = (): IDspSettings => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return DSP_DEFAULTS;
    }
    return withoutMonitors(clampDspSettings(JSON.parse(stored)));
  } catch {
    // Unreadable or unparseable storage is the same answer as no storage;
    // clamping already covers a blob written by a different build.
    return DSP_DEFAULTS;
  }
};

/**
 * Whether the chain is running, and — crucially — whether it ever tried.
 *
 * Three states rather than a boolean, because the boolean version shipped and
 * lied. `LibraryPlayerProvider` only mounts once the user has opened the
 * Library (`hasOpenedLibrary` in `App.tsx`), and the engine lives inside it,
 * so opening the DSP tab first means the engine has not run at all. With one
 * flag that is indistinguishable from a failure, and the panel told people
 * audio processing "could not start on this machine" when nothing had been
 * attempted and the machine was fine.
 */
export type TDspEngineState = 'idle' | 'running' | 'failed';

/**
 * The rate the audio graph runs at, once there is one.
 *
 * 48 kHz until the engine says otherwise, because that is what Windows shared
 * mode almost always gives and it has to be *something* for the EQ curve to be
 * drawn against before playback has begun. The curve is drawn from filter
 * coefficients, and coefficients depend on this — so a wrong value here shows
 * up as a response that does not match what will be heard.
 */
const ASSUMED_SAMPLE_RATE = 48_000;

let settings: IDspSettings = DSP_DEFAULTS;
let loaded = false;
let engineState: TDspEngineState = 'idle';
let sampleRate = ASSUMED_SAMPLE_RATE;

/**
 * The C++ engine is the only one that processes audio. There is no switch.
 *
 * The TypeScript chain stayed through the migration so the two could be
 * compared on the same material. It earned that overlap: the parity corpus held
 * the native chain to it sample for sample. The final 2,085 fixtures are frozen
 * in the native tests, and the TypeScript processors themselves are gone.
 * There is no switch, second audible path, or fallback: nothing TypeScript
 * touches the audio any more.
 *
 * No fallback in particular is a decision rather than an omission. A chain that
 * quietly did something different when the host failed to start is a user
 * hearing the wrong engine and being told nothing — so a failure is shown
 * instead. See `readDspNativeState`.
 */

const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * The rack, to the engine that runs it on every output — switched off at the
 * root whenever it belongs somewhere else (`rackPlacement.ts`): in the
 * Library player while that plays, or nowhere while the engine is off.
 *
 * The only sender. The player's host used to send the same array on every
 * push of its own, which was one of the two halves of the rack running twice.
 * The send is de-duplicated inside `systemChain.ts`.
 */
const pushSystemChain = (persist = false): void => {
  const target = readOutputEditor().editor;
  if (!target) {
    return;
  }
  const rack = rackFor(readDspSettings(), engineRunsRack(readRackGate()));
  // A rack switched off at the root carries no curve: nothing limits through
  // it, and the engine reloads every output on each write it sees.
  const line = encodeChainSettings(rack);
  sendSystemDspChain(
    rack.enabled ? appendPresetTone(line, readPresetTone()) : line,
    rackEditOf(target, heldRack(), persist),
  );
};

/** The rack as main is told it: what plays, and what is written down. */
const rackEditOf = (
  target: IOutputEditor,
  held: IRackHeld,
  persist: boolean,
): IOutputDspEdit => {
  legacySettings = legacySettings ?? readStored();
  return {
    deviceId: target.device.id,
    generation: target.generation,
    settings: held.settings,
    legacySettings,
    savedSettings:
      persist || held.own ? (held.own ?? held.settings) : undefined,
  };
};

/**
 * The rack edit this store sends main once `steps` are taken, worked out
 * before they are: for a message that changes the Preset layer to carry
 * with it (`SET_VOICING`, `APPLY_SONG_SOUND`), so the curve and the rack
 * reach the engine in one write. Sent apart, the new curve played under the
 * old rack for 90 to 480 ms (engine.log, 2026-12-14).
 *
 * Take the steps after the message is answered, as before: the store then
 * sends this same rack, which main has already written, so nothing new
 * reaches the engine; a step that changed meanwhile is sent then.
 */
export const dspEditAfter = (
  ...steps: TRackStep[]
): IOutputDspEdit | undefined => {
  const target = readOutputEditor().editor;
  return target
    ? rackEditOf(target, steps.reduce(rackAfter, heldRack()), true)
    : undefined;
};

let outputKey = '';
/** Which output the rack here is for, and which opening of it. */
export const readDspOutputKey = (): string => outputKey;
let legacySettings: IDspSettings | undefined;
const outputRacks = new Map<string, IDspSettings>();
const outputTones = new Map<string, IPresetTone | undefined>();

export const readPlaybackDspSettings = (): IDspSettings => {
  const { editor, main } = readOutputEditor();
  if (!main || editor?.device.id === main.id) {
    return readDspSettings();
  }
  return outputRacks.get(main.id) ?? DSP_DEFAULTS;
};
export const usePlaybackDspSettings = (): IDspSettings =>
  useSyncExternalStore(
    subscribe,
    readPlaybackDspSettings,
    readPlaybackDspSettings,
  );

export const readPlaybackPresetTone = (): IPresetTone | undefined => {
  const { editor, main } = readOutputEditor();
  return !main || editor?.device.id === main.id
    ? readPresetTone()
    : outputTones.get(main.id);
};
export const usePlaybackPresetTone = (): IPresetTone | undefined =>
  useSyncExternalStore(
    subscribe,
    readPlaybackPresetTone,
    readPlaybackPresetTone,
  );

/** Loading an editor must never publish its predecessor's rack to this output. */
export const adoptOutputDsp = (state: IEqualizerSnapshot): void => {
  const target = state.outputEditor;
  if (!target) {
    return;
  }
  let playbackChanged = false;
  if (state.playbackOutput && state.playbackState) {
    const { id } = state.playbackOutput;
    if (state.playbackState.dsp) {
      const next = clampDspSettings(state.playbackState.dsp);
      if (JSON.stringify(outputRacks.get(id)) !== JSON.stringify(next)) {
        outputRacks.set(id, next);
        playbackChanged = true;
      }
    }
    const tone = presetToneOf(state.playbackState, {
      eq:
        readRackGate().engine === 'fluid' &&
        state.playbackState.trebleDesigns?.eq !== 'classic',
      curves:
        readRackGate().engine === 'fluid' &&
        state.playbackState.trebleDesigns?.curves !== 'classic',
    });
    if (JSON.stringify(outputTones.get(id)) !== JSON.stringify(tone)) {
      outputTones.set(id, tone);
      playbackChanged = true;
    }
  }
  const key = `${target.device.id}:${target.generation}`;
  if (key === outputKey) {
    if (playbackChanged) {
      emit();
    }
    return;
  }
  const first = outputKey === '';
  outputKey = key;
  ownRack = state.ownedDsp ? clampDspSettings(state.ownedDsp) : undefined;
  settings = clampDspSettings(
    state.dsp ?? (first ? readStored() : DSP_DEFAULTS),
  );
  outputRacks.set(target.device.id, settings);
  loaded = true;
  updatePresetTone(undefined);
  emit();
  if (first || !state.dsp) {
    pushSystemChain(!state.dsp);
  }
};

/**
 * The curve the Preset layer plays after the rack (`presetToneStore.ts`),
 * and the engine's copy of the rack sent again with it. The player's copy
 * follows through `usePlaybackPresetTone`.
 */
export const setDspPresetTone = (next: IPresetTone | undefined): void => {
  const id = readOutputEditor().editor?.device.id;
  if (id) {
    outputTones.set(id, next);
  }
  if (updatePresetTone(next)) {
    emit();
    pushSystemChain();
  }
};

/**
 * Tell the rack where it may run, and send the engine what that leaves it.
 *
 * Called by the shell with the engine, FluidEQ's switch and whether the engine
 * is off, and by the Library player with whether it is playing. The player's
 * own copy follows the same gate through `useRackGate`.
 */
export const setDspRackGate = (patch: Partial<IRackGate>): void => {
  const changed = updateRackGate(patch);
  if (
    patch.libraryAudible !== undefined ||
    patch.sendingRawAudio !== undefined
  ) {
    const gate = readRackGate();
    setDspSourcePlayback({
      libraryAudible: gate.libraryAudible,
      sendingRawAudio: gate.sendingRawAudio,
    });
  }
  if (changed) {
    pushSystemChain();
  }
};

/**
 * Send the rack as it currently stands, whether or not it just changed.
 *
 * For the moment the window learns it is running under FluidEQ Engine. The
 * rack file does not survive between sessions — quitting FluidEQ removes it,
 * so nothing keeps processing once the app is gone — and an engine only just
 * switched to has never had one, so without this the engine would run no rack
 * until the user happened to touch a control. The send is de-duplicated, so
 * calling this when nothing has moved costs one array comparison.
 */
export const publishSystemDspChain = (): void => {
  pushSystemChain();
};

/**
 * The current settings, loaded from storage on first read.
 *
 * Lazily rather than at module load: this module is imported by the player,
 * which is constructed before the renderer has necessarily settled, and a
 * `localStorage` read at import time is a side effect on an import.
 */
export const readDspSettings = (): IDspSettings => {
  if (!loaded) {
    settings = readStored();
    loaded = true;
  }
  return settings;
};

/**
 * Apply settings now. Audible immediately, not written to disk.
 *
 * Split from persistence for the same reason the volume fader is: a vertical
 * slider dragged across its range fires a change per step, and
 * `localStorage.setItem` is synchronous. The sound has to follow the pointer,
 * so the saving gets out of its way and happens once, on release.
 */
export const applyDspSettings = (next: IDspSettings): void => {
  // While a song's rack is lent, what is written down is the listener's own
  // (`ownRack`), and the stages that are the listener's and no preset's go
  // into it as they are set: switched on during a lent song, the Normalizer,
  // the Crossfade and the Master were heard, never saved, and came back off
  // at every reload (Ivan, 2026-12-06: "why normalizer and crossfade keep
  // disabling ... and master, those are independent of presets").
  holdRack(rackApplied(heldRack(), next));
};

const heldRack = (): IRackHeld => ({
  settings: readDspSettings(),
  own: ownRack,
});

/** A rack the store now holds, heard and sent. */
const holdRack = (held: IRackHeld): void => {
  settings = held.settings;
  ownRack = held.own;
  const id = readOutputEditor().editor?.device.id;
  if (id) {
    outputRacks.set(id, settings);
  }
  loaded = true;
  emit();
  pushSystemChain();
};

/**
 * The listener's own rack while a song's preset is lent to it
 * (`songSoundSession.ts`), and what is written down meanwhile: a song's rack
 * never outlives its song, not even through an app that ends while it plays.
 * Main keeps the preset's curve the same way (`songSoundLoan.ts`).
 */
let ownRack: IDspSettings | undefined;

const persistListeners = new Set<() => void>();

/**
 * Told each time a rack is written down: a choice the listener made, as
 * against a sound only being tried. A shared preset being tried listens
 * (`usePeopleTrial`): once something is chosen meanwhile, the trial has
 * nothing left to put back, or it would undo the choice when it ends.
 */
export const onDspPersisted = (listener: () => void): (() => void) => {
  persistListeners.add(listener);
  return () => {
    persistListeners.delete(listener);
  };
};

/** Write whatever is currently applied. Called when a gesture ends. */
export const persistDspSettings = (): void => {
  pushSystemChain(true);
  persistListeners.forEach((listener) => listener());
};

/**
 * Play a song's rack. The listener's own is kept aside the first time; a
 * song following a song keeps the rack the first one took.
 */
export const lendDspSettings = (next: IDspSettings): void => {
  holdRack(rackLent(heldRack(), next));
};

/** Whether a song's rack is playing in place of the listener's own. */
export const isDspLent = (): boolean => ownRack !== undefined;

/**
 * End a loan: the listener's own rack back on (`restore`), or what plays kept
 * as theirs; written down either way.
 */
export const endDspLoan = (restore: boolean): void => {
  if (!ownRack) {
    return;
  }
  const after = rackLoanEnded(heldRack(), restore);
  if (restore) {
    holdRack(after);
  } else {
    ownRack = after.own;
  }
  persistDspSettings();
};

/** Game mode is an output preference, independent of the selected sound. */
export const setGameMode = (enabled: boolean): void => {
  applyDspSettings({ ...readDspSettings(), gameMode: enabled });
  persistDspSettings();
};

/** Apply and persist in one step, for a control with no drag to protect. */

/** Reported by the engine. Only it may move this off `idle`. */
export const setDspEngineState = (next: TDspEngineState): void => {
  if (next === engineState) {
    return;
  }
  engineState = next;
  emit();
};

export const readDspEngineState = (): TDspEngineState => engineState;

/** Reported by the engine once its context exists. */
export const setDspSampleRate = (next: number): void => {
  if (!Number.isFinite(next) || next <= 0 || next === sampleRate) {
    return;
  }
  sampleRate = next;
  emit();
};

export const readDspSampleRate = (): number => sampleRate;

export const useDspSampleRate = (): number =>
  useSyncExternalStore(subscribe, readDspSampleRate, readDspSampleRate);

/**
 * Whether the native engine is actually carrying the audio right now.
 *
 * A host that fails to spawn, a platform with no device backend compiled in, or
 * a binary missing from the package all mean the same thing: nothing native is
 * running. The media elements are muted only after this reaches `engaged`.
 * Otherwise browser playback stays audible and the rack is visibly unavailable
 * instead of becoming a silent failure.
 *
 * Three states rather than a boolean, for exactly the reason `TDspEngineState`
 * above has three: the boolean version cannot tell "has not tried yet" from
 * "tried and failed". The engine lives inside `LibraryPlayerProvider`, which
 * only mounts once the Library has been opened, so before that there is no host
 * and no failure either — and a warning shown then would be a warning about
 * nothing, on a machine that is fine. That precise bug has already shipped once
 * in this file.
 */
export type TDspNativeState = 'idle' | 'engaged' | 'failed';

let nativeState: TDspNativeState = 'idle';

export const setDspNativeState = (next: TDspNativeState): void => {
  if (next === nativeState) {
    return;
  }
  nativeState = next;
  emit();
};

export const readDspNativeState = (): TDspNativeState => nativeState;

/**
 * Which endpoint the host is currently playing to, as a counter.
 *
 * Bumped whenever the host reopens the device — following the default output
 * to a new endpoint, or recovering one that went away. It matters because a
 * reopen rebuilds the player, and a rebuilt player has no decks: the endpoint
 * is right and every deck is empty, so the device change is handled and the
 * music has still stopped.
 *
 * The renderer is the only side that knows what was playing and where, so this
 * is what tells it to cue that again.
 */
let nativeDeviceGeneration = 0;

export const setDspNativeDeviceGeneration = (next: number): void => {
  if (!Number.isInteger(next) || next === nativeDeviceGeneration) {
    return;
  }
  nativeDeviceGeneration = next;
  emit();
};

export const readDspNativeDeviceGeneration = (): number =>
  nativeDeviceGeneration;

/** What the engine making the sound says about where it is. */
export interface IDspNativeTransport {
  /** False until a deck has been loaded, so nothing reads a position of zero
   * as "the track is at its beginning" while there is no track. */
  hasSource: boolean;
  positionSeconds: number;
  /** Zero when the decoder could not say, which is legal for some streams. */
  durationSeconds: number;
  /** The deck reached the end of its file, which is end-of-track. */
  ended: boolean;
}

const IDLE_TRANSPORT: IDspNativeTransport = {
  hasSource: false,
  positionSeconds: 0,
  durationSeconds: 0,
  ended: false,
};

/**
 * The transport, from the host rather than from a second decoder.
 *
 * The seek bar and end-of-track used to come from a muted `<audio>` element
 * decoding every track a second time purely to have a clock. Two clocks that
 * could disagree, and did: a deck cued at the position the PREVIOUS track had
 * reached played from the middle while the bar read zero, because each was
 * telling the truth about a different player.
 *
 * Published from telemetry, which already arrives about forty times a second.
 */
let nativeTransport: IDspNativeTransport = IDLE_TRANSPORT;
/** Where the deck was when it was last heard to be empty. */
let lostAtSeconds: number | undefined;

/**
 * Where the host was playing before its decks came up empty: a host started
 * again after a crash, or its device opened again, says so in the same frame
 * that says it is a new one, and the song was put back where the host had
 * first taken it, most often at its beginning.
 */
export const readDspNativeLostPosition = (): number | undefined =>
  lostAtSeconds;

export const setDspNativeTransport = (next: IDspNativeTransport): void => {
  const current = nativeTransport;
  if (
    current.hasSource === next.hasSource &&
    current.ended === next.ended &&
    current.positionSeconds === next.positionSeconds &&
    current.durationSeconds === next.durationSeconds
  ) {
    return;
  }
  if (next.hasSource) {
    lostAtSeconds = undefined;
  } else if (current.hasSource) {
    lostAtSeconds = current.positionSeconds;
  }
  nativeTransport = next;
  emit();
};

/**
 * A deck has the track — said by the mirror, a frame before telemetry says it.
 *
 * `hasSource` is what the player means by "the host is the engine playing
 * this", and every guard built on it runs at element speed while the fact
 * itself arrived at telemetry speed. The gap is small and it was fatal: the
 * mirror pauses the elements the instant a deck is loaded and selected, the
 * element fires `pause`, and `onPause` asked this question one frame too
 * early — got `false`, read a deliberate stand-down as the listener pressing
 * pause, and set `isPlaying` false. That flag gates the native engine, so the
 * engine tore itself down 120 ms after engaging, every single track.
 *
 * The load, select and play were all acknowledged by the host before this is
 * called, so the deck genuinely holds the file: every telemetry frame that
 * follows agrees, and nothing here can flap.
 */
export const claimDspNativeSource = (positionSeconds: number): void => {
  if (nativeTransport.hasSource) {
    return;
  }
  // Carrying the position the deck was cued to, because the bar switches to
  // the host's clock on the same tick this flag turns true. Left at the stored
  // zero, a rack engaged mid-track showed 0:00 until the first frame arrived.
  setDspNativeTransport({
    ...nativeTransport,
    hasSource: true,
    positionSeconds,
  });
};

export const readDspNativeTransport = (): IDspNativeTransport =>
  nativeTransport;

/** Forgotten when the engine lets go, so nothing reads a stale position. */
export const clearDspNativeTransport = (): void => {
  setDspNativeTransport(IDLE_TRANSPORT);
};

export const useDspNativeDeviceGeneration = (): number =>
  useSyncExternalStore(
    subscribe,
    readDspNativeDeviceGeneration,
    readDspNativeDeviceGeneration,
  );

export const useDspNativeState = (): TDspNativeState =>
  useSyncExternalStore(subscribe, readDspNativeState, readDspNativeState);

/**
 * Safe to return by reference: `setDspNativeTransport` compares every field
 * and keeps the previous object when nothing moved, so `useSyncExternalStore`
 * is not handed a new identity forty times a second for a position that has
 * not changed.
 */
export const useDspNativeTransport = (): IDspNativeTransport =>
  useSyncExternalStore(
    subscribe,
    readDspNativeTransport,
    readDspNativeTransport,
  );

/** The one question the worklet asks: is something else making the sound? */
export const readDspNativeEngaged = (): boolean => nativeState === 'engaged';

/**
 * Which of the phase block’s three views is showing, if any.
 *
 * Its own storage key rather than a DSP setting: nothing here reaches the
 * audio, and putting a display preference in the chain would make choosing a
 * view rebuild filters.
 */
export type TPhaseView = 'off' | 'needle' | 'scope';

const PHASE_VIEW_KEY = 'fluideq.dsp.phaseView';

const readStoredPhaseView = (): TPhaseView => {
  try {
    const stored = window.localStorage.getItem(PHASE_VIEW_KEY);
    return stored === 'off' || stored === 'scope' ? stored : 'needle';
  } catch {
    return 'needle';
  }
};

let phaseView: TPhaseView | undefined;

export const readDspPhaseView = (): TPhaseView => {
  if (phaseView === undefined) {
    phaseView = readStoredPhaseView();
  }
  return phaseView;
};

export const setDspPhaseView = (next: TPhaseView): void => {
  phaseView = next;
  try {
    window.localStorage.setItem(PHASE_VIEW_KEY, next);
  } catch {
    // A full or disabled store costs the preference, not the session.
  }
  emit();
};

export const useDspPhaseView = (): TPhaseView =>
  useSyncExternalStore(subscribe, readDspPhaseView, readDspPhaseView);

export const useDspSettings = (): IDspSettings =>
  useSyncExternalStore(subscribe, readDspSettings, readDspSettings);

export const useDspEngineState = (): TDspEngineState =>
  useSyncExternalStore(subscribe, readDspEngineState, readDspEngineState);
