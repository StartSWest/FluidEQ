/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * "The engine is installed and I hear no EQ" — the section of a bug report
 * that answers it.
 *
 * This existed because a report could not. A machine with the FluidEQ Engine
 * installed, attached and chosen, playing through an output with no EQ on it,
 * produced a report whose whole audio content was `Audio engine: FluidEQ
 * Engine` and a hundred and twenty lines about the Library's playback host.
 * Everything that would have said which of the five possible failures it was
 * — Windows never loaded the effect, Windows is set to skip effects on that
 * output, the engine loaded and cannot see FluidEQ, the engine loaded and was
 * given nothing to do, the engine is running and the sound is fine — was
 * either never asked or read and thrown away.
 *
 * Three sources, because no single one of them can tell those apart:
 *  - Windows, through the device list: which output is playing, whether it
 *    can host effects at all, whether its enhancements are switched on.
 *  - The setup helper: whether the engine is installed, which build, and
 *    which outputs it is attached to.
 *  - The engine itself, through its per-output status: whether Windows is
 *    running it, whether it is changing the sound, whether it can see
 *    FluidEQ, and its own sentence for why it is passing through.
 *
 * Kept free of Electron and of `fs` so the wording can be tested.
 */

import type { IAudioDevice } from './constants';
import type {
  IEndpointEffect,
  IFluidEngineEndpoint,
  IFluidEngineMicrophone,
  IFluidEngineStatus,
  TAudioEngine,
} from './audioEngine';
import {
  normaliseEndpointGuid,
  type IEngineHealth,
  type IEngineLoad,
  type IEngineOutputHealth,
} from './engineHealth';

export interface IEngineReportFacts {
  engine: TAudioEngine | null;
  /** Every active output, as Windows describes it. */
  devices: readonly IAudioDevice[];
  /** The setup helper's answer, or undefined where it could not be asked. */
  fluid?: IFluidEngineStatus;
  /** What the engine has written about each output it is loaded on. */
  health: IEngineHealth;
}

const yesNo = (value: boolean | null | undefined): string => {
  if (value === true) {
    return 'yes';
  }
  return value === false ? 'no' : 'unknown';
};

/**
 * "slowest block 6.05 ms of its 11.00 ms (55%), 1 of 102 over half" — the
 * engine log's own words (`describe_timing` in `block_timing.cpp`), so the
 * two halves of a report read alike. A block that takes longer than its own
 * time is a gap the listener hears.
 */
const describeLoad = (load: IEngineLoad): string => {
  // The engine log's own words (`describe_timing`), only where a cleaner ran.
  const voice =
    load.voiceLate !== undefined && load.voiceHops !== undefined
      ? `, voice cleaner ${load.voiceLate} late (${load.voiceHops} ${
          load.voiceHops === 1 ? 'hop' : 'hops'
        } ahead)`
      : '';
  return (
    `slowest block ${load.slowestMs.toFixed(2)} ms of its ` +
    `${load.periodMs.toFixed(2)} ms ` +
    `(${Math.round((load.slowestMs / load.periodMs) * 100)}%), ` +
    `${load.overHalf} of ${load.blocks} over half${voice}`
  );
};

/** What the engine says from inside a device it has been loaded on. */
const describeEngineStatus = (status: IEngineOutputHealth): string =>
  `Windows is running it=${yesNo(status.locked)}, ` +
  `changing the sound=${yesNo(status.processing)}, ` +
  `sees FluidEQ=${yesNo(status.owner)}` +
  `${status.reason ? `, passing through: ${status.reason}` : ''}` +
  `${status.problems.length ? `, problems: ${status.problems.join(', ')}` : ''}`;

const statusOf = (
  guid: string,
  health: IEngineHealth,
): IEngineOutputHealth | undefined =>
  health.outputs.find(
    (output) =>
      normaliseEndpointGuid(output.endpoint) === normaliseEndpointGuid(guid),
  );

/**
 * One output, in four lines: who it is, what Windows allows on it, whether
 * the engine is on it, and what the engine says from inside it.
 */
const describeOutput = (
  device: IAudioDevice,
  facts: IEngineReportFacts,
): string[] => {
  const guid = normaliseEndpointGuid(device.guid);
  const attached = facts.fluid?.endpoints.find(
    (endpoint) => normaliseEndpointGuid(endpoint.guid) === guid,
  );
  const status = statusOf(guid, facts.health);

  const engineLine = status
    ? describeEngineStatus(status)
    : // No file is a fact, not a gap: the engine writes one the moment
      // Windows loads it on an output, before any audio passes.
      'never loaded on this output (no status written)';

  return [
    `- ${device.name}${device.isDefault ? ' (playing now)' : ''}`,
    `  Windows: effects possible=${yesNo(device.canHostEffects)}, ` +
      `enhancements on=${yesNo(device.effectsEnabled)}` +
      `${device.sampleRate ? `, ${device.sampleRate} Hz` : ''}` +
      `${device.channels ? `, ${device.channels} channels` : ''}`,
    `  Attached: FluidEQ Engine=${yesNo(
      attached ? attached.attached : device.isFluidEngineAttached,
    )}, Equalizer APO=${yesNo(device.isEqualizerApoAttached)}`,
    ...(attached?.effects ? [describeSlots(attached)] : []),
    `  Engine says: ${engineLine}`,
    ...(status?.load ? [`  Engine load: ${describeLoad(status.load)}`] : []),
  ];
};

/**
 * Who sits in which effect slot, and how many are free.
 *
 * `SFX: THX Spatial Audio · MFX: THX Spatial Audio · EFX: FluidEQ Engine —
 * 0 of 3 slots free; old single values: SFX: Equalizer APO, EFX: Equalizer
 * APO`. The lists are what Windows runs, in order; the old values are shown
 * apart because Windows ignores them wherever a list exists — which is how
 * an engine reported as attached beside a registered Equalizer APO was the
 * only one of the two actually running.
 */
const describeSlots = (endpoint: IFluidEngineEndpoint): string => {
  const label = (effect: IEndpointEffect) => effect.name || effect.clsid;
  const inLists = (['sfx', 'mfx', 'efx'] as const).map((slot) => {
    const held = (endpoint.effects ?? [])
      .filter((effect) => effect.slot === slot && effect.from === 'list')
      .map(label);
    return `${slot.toUpperCase()}: ${held.length ? held.join(' → ') : '(empty)'}`;
  });
  const elsewhere = (endpoint.effects ?? [])
    .filter((effect) => effect.from !== 'list')
    .map((effect) => `${effect.slot.toUpperCase()}: ${label(effect)}`);
  const free =
    endpoint.emptySlots === undefined
      ? ''
      : ` — ${endpoint.emptySlots} of 3 slots free`;
  // The one fact about the engine's own slot that decides whether Windows
  // reaches it at all, and that no list of who sits where can show.
  const mode = endpoint.modeMissing
    ? `; the engine's slot (${endpoint.slot ?? 'unknown'}) has no processing ` +
      'mode, so Windows never reaches it'
    : '';
  // A device with none is one Windows guards: the key has to be made before
  // an effect can go on it, and "Access denied" there is about that.
  const key =
    endpoint.effectsKey === undefined
      ? ''
      : `; has an effects key in Windows=${yesNo(endpoint.effectsKey)}`;
  return (
    `  Slots: ${inLists.join(' · ')}${free}` +
    `${elsewhere.length ? `; old single values: ${elsewhere.join(', ')}` : ''}${mode}${key}`
  );
};

/**
 * One microphone. Its id with its name, because the setup log beside this
 * section names a device by nothing else: a report whose log said an attach
 * to one id was refused could not say which microphone that was.
 *
 * The engine is on a microphone only where somebody put it, so one without
 * it says nothing about having never been loaded there.
 */
const describeMicrophone = (
  microphone: IFluidEngineMicrophone,
  health: IEngineHealth,
): string[] => {
  const status = statusOf(microphone.guid, health);
  const engineLine = status
    ? describeEngineStatus(status)
    : 'never loaded on this microphone (no status written)';
  return [
    `- ${microphone.name || '(no name)'} ${microphone.guid}`,
    `  Attached: FluidEQ Engine=${yesNo(microphone.attached)}`,
    ...(microphone.effects ? [describeSlots(microphone)] : []),
    ...(status || microphone.attached ? [`  Engine says: ${engineLine}`] : []),
    ...(status?.load ? [`  Engine load: ${describeLoad(status.load)}`] : []),
  ];
};

const describeMicrophones = (facts: IEngineReportFacts): string[] => {
  const { microphones, microphonesError } = facts.fluid ?? {};
  if (microphonesError) {
    return [`Microphones: could not be listed (${microphonesError})`];
  }
  if (!microphones) {
    return ['Microphones: unknown'];
  }
  if (!microphones.length) {
    return ['Microphones: none Windows would list'];
  }
  return [
    'Microphones:',
    ...microphones.flatMap((each) => describeMicrophone(each, facts.health)),
  ];
};

/**
 * The whole section, as plain text for the report's code fence.
 *
 * Under Equalizer APO this is still worth having — which outputs APO is on is
 * the same first question — but the engine's own lines say nothing, because
 * Equalizer APO reports nothing about itself.
 */
export const describeAudioEngine = (facts: IEngineReportFacts): string => {
  const { engine, devices, fluid } = facts;
  const header = [
    `Engine in use: ${engine ?? 'none chosen'}`,
    `FluidEQ Engine installed: ${yesNo(fluid?.installed)}` +
      `${fluid?.dllVersion ? ` (build ${fluid.dllVersion})` : ''}`,
    // The three that decide whether Windows will load it at all. An engine
    // installed and attached on every output and never once created is what
    // these answer, and every one of them can turn false long after setup.
    `Windows allows it to load: ${yesNo(fluid?.unsignedAllowed)}, ` +
      `runtime beside it: ${yesNo(fluid?.runtimeBeside)}, ` +
      `can write its own folder: ${yesNo(fluid?.serviceCanWrite)}, ` +
      `has ever run here: ${yesNo(fluid?.everRan)}`,
  ];
  if (fluid?.configDir) {
    header.push(`Engine configuration: ${fluid.configDir}`);
  }
  const outputs = devices.length
    ? [
        'Outputs:',
        ...devices.flatMap((device) => describeOutput(device, facts)),
      ]
    : ['Outputs: none Windows would list'];
  return [...header, ...outputs, ...describeMicrophones(facts)].join('\n');
};

export default describeAudioEngine;
