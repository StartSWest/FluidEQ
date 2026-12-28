/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * Which config directory FluidEQ writes to: Equalizer APO's, resolved from the
 * registry, or the FluidEQ Engine's own directory under `%ProgramData%`. Both
 * write the same `config.txt` -> `fluideq.txt` -> per-device layout, so
 * everything downstream of `getConfigPath` stays identical either way.
 */
export type TAudioEngine = 'fluid' | 'apo';

export const AUDIO_ENGINES: readonly TAudioEngine[] = ['fluid', 'apo'];

/**
 * In the app's data folder — `%APPDATA%\fluideq-app` installed, where setup
 * writes it too, and `%APPDATA%\FluidEQ` under `pnpm dev`. See
 * `audioEngineStore.ts`.
 */
export const AUDIO_ENGINE_FILENAME = 'audio-engine.json';

/** The FluidEQ Engine's APO (Audio Processing Object) COM class id. */
export const FLUID_ENGINE_CLSID = '{B7E2C4D1-5A8F-4C3E-9D2B-6F1A0C8E7D34}';

/** The system-wide DSP rack's settings file, written beside the engine's config. */
export const FLUID_ENGINE_DSP_FILENAME = 'fluideq-dsp.txt';

/** Which song is playing, for the engine's live leveling — `songProgramme.ts`. */
export const FLUID_ENGINE_PROGRAMME_FILENAME = 'fluideq-programme.txt';

/** Which second outputs the engine plays from which output — `outputSplit.ts`. */
export const FLUID_ENGINE_SPLIT_FILENAME = 'fluideq-split.txt';

/**
 * What a run that ends in restarting Windows audio came back with — "Restart
 * Windows audio" itself, and the engine update, which restarts audio onto the
 * new engine. Facts only, no sentences: the main process has no dictionary,
 * and its English sentence under a translated headline read "could not be
 * restarted" twice, once in each language. `detail` is the helper's own
 * diagnosis, shown as-is under the translated line, the way the engine dialog
 * shows its failures.
 */
export interface IAudioRestartOutcome {
  ok: boolean;
  /** The Windows permission prompt was shown and answered no. */
  declined: boolean;
  detail?: string;
  /** A repair with nothing more it could try on that output. */
  nothingLeft?: boolean;
}

/**
 * `engine: null` means "never chosen" — first launch before the dialog or the
 * installer has answered, or before Equalizer APO was found already
 * installed. It is a distinct state from either engine name: code that means
 * "no preference yet" must not collapse it into a default silently, because
 * that default is exactly what the first-run migration is responsible for
 * choosing.
 */
export interface IAudioEnginePreference {
  version: 1;
  engine: TAudioEngine | null;
}

/**
 * One effect registered on an output, as the setup helper read it.
 *
 * `slot` is where Windows would run it — the three modern slots, or the
 * legacy pair it reads only when those are absent — and `from` says whether
 * it came from the list Windows reads, the old single value beside it, or
 * the legacy value. `name` is what its installer registered it as, or empty.
 */
export interface IEndpointEffect {
  slot: 'sfx' | 'mfx' | 'efx' | 'lfx' | 'gfx';
  from: 'list' | 'single' | 'legacy';
  clsid: string;
  name: string;
}

/**
 * A place the engine can be registered on an output, newest to oldest: the
 * three lists, the same three as one class id each, then the pre-8.1 pair.
 */
export type TEngineSlotName =
  | 'efx'
  | 'mfx'
  | 'sfx'
  | 'efx-single'
  | 'mfx-single'
  | 'sfx-single'
  | 'gfx'
  | 'lfx';

export interface IFluidEngineEndpoint {
  guid: string;
  attached: boolean;
  backupExists: boolean;
  /**
   * Whether Windows has a key for the device's effects at all
   * (`FxProperties`). A device whose driver registers none has no such key,
   * and Windows guards it: an attach there was refused with "Access denied"
   * (issue 114). For the bug report. Absent from an older helper.
   */
  effectsKey?: boolean;
  /**
   * Everything in the output's effect slots, in the order Windows runs
   * them, and how many of the three modern slots hold nothing. Absent from
   * an older helper. A sound card that filled all three is a machine where
   * this engine had to be added beside somebody's effect, and which slot it
   * landed in is the question on a machine where it is attached and never
   * heard.
   */
  effects?: IEndpointEffect[];
  emptySlots?: number;
  /**
   * Which slot this engine sits in on the output, when it is attached: the
   * endpoint, mode or stream effect lists, or one of the two pre-8.1 single
   * values. Absent from an older helper. This is the one thing the app can
   * change about an output where the engine is attached and Windows never
   * creates it — which slot a driver builds is not written down anywhere,
   * so the app tries them newest to oldest (`engineOutputRepair.ts`).
   */
  slot?: TEngineSlotName;
  /**
   * True when that slot has no processing modes value beside it, so Windows
   * never reaches the engine there — and attaching into the same slot again
   * writes it (`engineOutputRepair.ts`). Every helper before 2.0.1 attached
   * to the single values without one: a Sound BlasterX G6 had the engine in
   * its EFX value, attached on every reading and never once created. Absent
   * from an older helper.
   */
  modeMissing?: boolean;
  /**
   * Every slot this output has already been put in, oldest first, as the
   * helper remembers it. Absent from an older helper. Where the engine is
   * now says only how far down the ladder it got; which rungs were tried is
   * a different question the moment a rung is added to the middle of it.
   */
  slotsTried?: TEngineSlotName[];
  /**
   * The rungs another program's effect holds on this output, which the
   * helper's own planner would refuse — the slot ladder steps past them
   * (`nextSlot`) instead of spending a Windows prompt on a refusal. Absent
   * from an older helper.
   */
  slotsHeld?: TEngineSlotName[];
  /**
   * What Windows runs on the endpoint, by its rules (`effects_run`), each
   * effect named. Absent from a helper before the own-effects switch: a
   * microphone's from 2026-11, an output's from 2026-12.
   */
  runs?: IOwnEffect[];
  /**
   * Its own effects — its maker's, and Windows' — were taken off by FluidEQ
   * at the listener's press, and a record keeps them.
   */
  ownEffectsOff?: boolean;
  /** What that switch took off, from the record. */
  ownEffectsTaken?: IOwnEffect[];
  /**
   * Set only by an install: on the endpoints `--attach-all` could not attach,
   * and on the outputs the engine was already on that it could not give
   * their processing mode — an explicit `attach <guid>` reports its one
   * failure as the command's own `error` instead. Kept per endpoint so a
   * partial install still names which outputs need a retry rather than
   * folding into one opaque failure.
   */
  error?: string;
}

export interface IFluidEngineStatus {
  installed: boolean;
  dllPath?: string;
  dllVersion?: string;
  configDir?: string;
  endpoints: IFluidEngineEndpoint[];
  /**
   * Whether Windows is set to load effects it has not signed itself
   * (`DisableProtectedAudioDG`). Nothing keeps it: a feature update, a
   * driver's installer or a "repair audio" tool can clear it, and from then
   * on Windows refuses to load this engine on every output while everything
   * else still reports it as installed and attached.
   */
  unsignedAllowed?: boolean;
  /**
   * Whether the C++ runtime the engine needs sits beside it. Windows looks
   * for it in the engine's own folder and in its own, never in ours.
   */
  runtimeBeside?: boolean;
  /** Whether the engine has ever run on this machine — it keeps its own log. */
  everRan?: boolean;
  /**
   * Whether the account the engine runs as may write in its own folder.
   *
   * Without it the engine loads into a folder it can neither read a
   * configuration from nor write a status to, and passes every output through
   * in silence — which from outside looks exactly like an engine Windows
   * never created.
   */
  serviceCanWrite?: boolean;
  /**
   * Whether this helper can switch an output's own effects off and back
   * (`suspend-output-effects`, `restore-output-effects`). True only when the
   * helper says so.
   *
   * An output's `runs` cannot stand in for it: helpers from before those
   * commands report `runs` for outputs as well, and the Output card's switch
   * was once offered over one of them — every press failed.
   */
  outputOwnEffects?: boolean;
  /**
   * The microphones, apart from the outputs (`status`'s `microphones` list):
   * nothing that reads `endpoints` as the outputs may meet one. Absent from a
   * helper older than mic support.
   */
  microphones?: IFluidEngineMicrophone[];
  /** Why the helper could not list them, where it could not. */
  microphonesError?: string;
}

/**
 * Where Windows runs an endpoint's effect, by the slot it reads it from: on
 * each app's stream (SFX, or the old LFX), on one processing mode such as
 * calls or films (MFX), or on everything the endpoint carries (EFX, or the
 * old GFX).
 */
export type TOwnEffectKind = 'stream' | 'mode' | 'endpoint';
/** The same, under the name the Mic tab's code was written with. */
export type TMicEffectKind = TOwnEffectKind;

/**
 * One effect a microphone or an output runs, as the setup helper names it
 * from everything Windows keeps about its class id (`setup/apo_names.h`).
 * Everything past `name` is absent from a helper before 2026-11-25, which
 * named the class from `HKCR\CLSID` alone and called every Windows 11
 * effects component unnamed.
 */
export interface IOwnEffect {
  clsid: string;
  /** Empty only where Windows has no name for it anywhere. */
  name: string;
  /** Who made it: the driver's provider, the DLL's company or copyright. */
  maker?: string;
  /** What else Windows calls it, when that says something the name does not. */
  description?: string;
  /** The DLL's file name, and its version. */
  file?: string;
  version?: string;
  /** Microsoft made it: part of Windows. */
  windows?: boolean;
  kind?: TOwnEffectKind;
}
/** The same, under the name the Mic tab's code was written with. */
export type IMicEffect = IOwnEffect;

/** A microphone as the setup helper reports it: an endpoint with a name. */
export interface IFluidEngineMicrophone extends IFluidEngineEndpoint {
  name: string;
}

export interface IAudioEngineStatus {
  engine: TAudioEngine | null;
  apo: { installed: boolean };
  fluid: IFluidEngineStatus;
  fluidSupported: boolean;
  /**
   * The FluidEQ Engine on this PC is not the one this app carries, compared
   * by content (`src/main/engineUpdate.ts`), and this app has the files to
   * put its own in place. False whenever that cannot be established.
   */
  fluidUpdateReady: boolean;
}

/**
 * What became of a system-wide DSP rack snapshot.
 *
 * Four answers rather than a boolean because three of them are "not written"
 * for entirely different reasons, and the page that shows the rack has to say
 * which: `'not-fluid'` is a supported configuration to explain (the rack runs
 * in the Library player instead), `'not-installed'` is an engine that is
 * chosen but missing, and `'rejected'` is a payload that never should have
 * been sent at all — a bug in the window, not a state a user can be in.
 */
export type TSystemDspChainResult =
  'written' | 'not-fluid' | 'not-installed' | 'rejected' | 'update-required';

/** Guards a value read off disk before it is trusted as an engine name. */
export const isAudioEngine = (value: unknown): value is TAudioEngine =>
  typeof value === 'string' &&
  (AUDIO_ENGINES as readonly string[]).includes(value);
