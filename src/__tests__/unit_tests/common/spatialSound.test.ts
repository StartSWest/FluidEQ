/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Windows' spatial sound as the Output card names it (Ivan, 2026-12-02:
 * "make sure this work for any headset or cases not just for razer", "just
 * try to securely read them and show them with name as standard windows
 * format").
 *
 * Three things are held here. Any format counts as on, whoever made it: what
 * says so is its id, never a list of ours. The name is Windows' own word for
 * the format, put into words — a format a later Windows adds is named with no
 * change here. And nothing but such a word is ever handed to the card: what
 * the output list sends is text from a script, so anything that is not a
 * plain identifier is no name at all.
 */

import { inWords, spatialSoundOn } from 'common/spatialSound';

const ATMOS_ID = '{1459AC38-3875-49BF-BB59-0FE80F4D395D}';
const SOME_ID = '{0A1B2C3D-4E5F-4A6B-8C7D-9E0F1A2B3C4D}';

describe("Windows' spatial sound on an output", () => {
  it('is off or unread without a format id, whatever name came with it', () => {
    const named = 'DolbyAtmosForHeadphones';
    expect(spatialSoundOn(undefined)).toBeUndefined();
    // An output list from before the reading existed.
    expect(spatialSoundOn({})).toBeUndefined();
    // Windows did not answer for this output.
    expect(
      spatialSoundOn({ spatialSound: null, spatialSoundName: named }),
    ).toBeUndefined();
    // Windows answered: off.
    expect(
      spatialSoundOn({ spatialSound: '', spatialSoundName: named }),
    ).toBeUndefined();
    expect(
      spatialSoundOn({ spatialSound: '  ', spatialSoundName: named }),
    ).toBeUndefined();
    // Control: the same name with an id beside it.
    expect(
      spatialSoundOn({ spatialSound: ATMOS_ID, spatialSoundName: named }),
    ).toEqual({ name: 'Dolby Atmos for Headphones' });
  });

  it("spells the formats whose names Windows' identifier cannot carry", () => {
    const nameOf = (identifier: string) =>
      spatialSoundOn({ spatialSound: SOME_ID, spatialSoundName: identifier })
        ?.name;
    expect(nameOf('WindowsSonic')).toBe('Windows Sonic for Headphones');
    expect(nameOf('DolbyAtmosForHeadphones')).toBe(
      'Dolby Atmos for Headphones',
    );
    expect(nameOf('DolbyAtmosForSpeakers')).toBe(
      'Dolby Atmos for built-in speakers',
    );
    expect(nameOf('DolbyAtmosForHomeTheater')).toBe(
      'Dolby Atmos for home theater',
    );
    // A colon no identifier holds.
    expect(nameOf('DTSHeadphoneX')).toBe('DTS Headphone:X');
    expect(nameOf('DTSXUltra')).toBe('DTS:X Ultra');
    expect(nameOf('DTSXForHomeTheater')).toBe('DTS:X for home theater');
  });

  it('names a format a later Windows adds, from its identifier alone', () => {
    expect(
      spatialSoundOn({
        spatialSound: SOME_ID,
        spatialSoundName: 'SomeMakerSurroundForHeadphones',
      }),
    ).toEqual({ name: 'Some Maker Surround for Headphones' });
  });

  it('is on with no name where Windows published none for the format', () => {
    const on = (spatialSoundName?: string | null) =>
      spatialSoundOn({ spatialSound: SOME_ID, spatialSoundName });
    expect(on()).toEqual({ name: undefined });
    expect(on(null)).toEqual({ name: undefined });
    expect(on('')).toEqual({ name: undefined });
  });

  it('takes nothing but a plain identifier for a name', () => {
    const nameOf = (identifier: string) =>
      spatialSoundOn({ spatialSound: SOME_ID, spatialSoundName: identifier })
        ?.name;
    expect(nameOf('<img src=x onerror=alert(1)>')).toBeUndefined();
    expect(nameOf('Dolby Atmos')).toBeUndefined();
    expect(nameOf('Dolby\nAtmos')).toBeUndefined();
    expect(nameOf('3DAudio')).toBeUndefined();
    expect(nameOf('Sonic_For-Headphones')).toBeUndefined();
    // Sixty-four letters and figures at most.
    expect(nameOf(`A${'b'.repeat(64)}`)).toBeUndefined();
    // Controls: the longest one taken, and the format still reads as on.
    expect(nameOf(`A${'b'.repeat(63)}`)).toBe(`A${'b'.repeat(63)}`);
    expect(
      spatialSoundOn({
        spatialSound: SOME_ID,
        spatialSoundName: 'Dolby Atmos',
      }),
    ).toEqual({ name: undefined });
  });

  it('names a format by a word every object answers to, as a word', () => {
    // The table of spellings was an object, which answers `constructor` and
    // `toString` with functions of its own: the card was handed a function
    // for a name.
    const nameOf = (identifier: string) =>
      spatialSoundOn({ spatialSound: SOME_ID, spatialSoundName: identifier })
        ?.name;
    expect(nameOf('constructor')).toBe('constructor');
    expect(nameOf('toString')).toBe('to String');
    expect(nameOf('hasOwnProperty')).toBe('has Own Property');
  });
});

describe('an identifier put into words', () => {
  it('parts the words and keeps "for" a small word inside a name', () => {
    expect(inWords('DolbyAtmosForHeadphones')).toBe(
      'Dolby Atmos for Headphones',
    );
    expect(inWords('WindowsSonic')).toBe('Windows Sonic');
    // Only between words: a name that starts with it keeps its capital, and
    // a longer word that starts with it is left whole.
    expect(inWords('ForceFeedbackForGaming')).toBe('Force Feedback for Gaming');
    expect(inWords('SoundForge')).toBe('Sound Forge');
  });

  it('keeps a run of capitals whole', () => {
    expect(inWords('DTSHeadphoneX')).toBe('DTS Headphone X');
    expect(inWords('THXSpatialAudio')).toBe('THX Spatial Audio');
    expect(inWords('DTS')).toBe('DTS');
  });

  it('leaves a figure with the letters round it', () => {
    expect(inWords('Auro3DForHeadphones')).toBe('Auro3D for Headphones');
    expect(inWords('Sound360')).toBe('Sound360');
  });

  it('leaves a single word as it is', () => {
    expect(inWords('Sonic')).toBe('Sonic');
  });
});
