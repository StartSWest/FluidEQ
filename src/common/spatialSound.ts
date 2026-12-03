/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Windows' spatial sound, as the output list reports it.
 *
 * Many headsets ship no effect of their own in Windows at all: their box
 * holds a Dolby Atmos or DTS Headphone:X licence, and the effect is Windows'
 * spatial sound with that format chosen. It runs on the output beside
 * whichever engine is in use, and it is a setting of the output, not an
 * entry in its effect lists — so the own-effects switch neither lists it nor
 * takes it off. Windows lets a format be set by the app that owns it and by
 * nobody else (`SpatialAudioDeviceConfiguration.SetDefaultSpatialAudioFormatAsync`:
 * "The caller must be the app that owns this spatial audio format"), so all
 * this app can do is name it and open the page that has it.
 *
 * Any format is reported, whoever made it: what says one is on is its id
 * being anything but empty. Its name is Windows' own, read from the running
 * Windows by the output list (`windows-audio-devices.ps1`) as the identifier
 * Windows publishes — `DolbyAtmosForHeadphones` — and spelled out here.
 * `SPELLED` holds only the names whose spelling the identifier cannot carry
 * (a colon, a lower-case word); an identifier a later Windows adds is put
 * into words by `inWords`, and a format with no identifier at all gets the
 * card's own general name.
 */

import type { IAudioDevice } from './profileTypes';

// A map, not an object: an identifier is any word Windows publishes, and an
// object answers `constructor` or `toString` with a function of its own,
// which would have been handed to the card as the format's name.
const SPELLED: ReadonlyMap<string, string> = new Map([
  ['WindowsSonic', 'Windows Sonic for Headphones'],
  ['DolbyAtmosForHeadphones', 'Dolby Atmos for Headphones'],
  ['DolbyAtmosForSpeakers', 'Dolby Atmos for built-in speakers'],
  ['DolbyAtmosForHomeTheater', 'Dolby Atmos for home theater'],
  ['DTSHeadphoneX', 'DTS Headphone:X'],
  ['DTSXUltra', 'DTS:X Ultra'],
  ['DTSXForHomeTheater', 'DTS:X for home theater'],
]);

/** What an identifier may be made of: nothing else is ever put on screen. */
const IDENTIFIER = /^[A-Za-z][A-Za-z0-9]{0,63}$/;

/**
 * `DolbyAtmosForHeadphones` as "Dolby Atmos for Headphones": a space before
 * each word, a run of capitals kept whole (`DTS`), a figure left with the
 * letters round it (`3D`), and "For" as the word it is inside a name.
 */
export const inWords = (identifier: string): string =>
  identifier
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/ For /g, ' for ');

export interface ISpatialSound {
  /** The format's name; `undefined` for one Windows has no name for. */
  name: string | undefined;
}

/**
 * The spatial sound that is on for an output, or `undefined` while it is off
 * or Windows did not answer: nothing is said about an output nobody could
 * read.
 */
export const spatialSoundOn = (
  device: Pick<IAudioDevice, 'spatialSound' | 'spatialSoundName'> | undefined,
): ISpatialSound | undefined => {
  const reading = device?.spatialSound;
  if (typeof reading !== 'string' || reading.trim() === '') {
    return undefined;
  }
  const identifier = device?.spatialSoundName;
  if (typeof identifier !== 'string' || !IDENTIFIER.test(identifier)) {
    return { name: undefined };
  }
  return { name: SPELLED.get(identifier) ?? inWords(identifier) };
};
