/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A preset edited while it plays keeps playing as edited when the next song
 * asks for the same preset (Ivan, 2026-12-09: "as long as is the preset even
 * if modified the next song from that album or any other that uses same
 * preset should keep same modified version playing on instead of resetting
 * to root one"). Every next track of an album set to a preset used to load
 * that preset afresh, so "Disco (custom)" went back to Disco at each song.
 */

import { DSP_DEFAULTS, type IDspSettings } from 'common/dsp/chain';
import type { IAudioDevice } from 'common/profileTypes';
import type { IOutputEditor } from 'common/outputSettings';
import type { ISongSound } from 'common/songSound';
import {
  playingPresetKept,
  putSongSoundOn,
} from 'renderer/audio/songSoundPutOn';
import { resolveDspPreset } from 'renderer/dsp/dspPresetCatalog';
import {
  applyDspSettings,
  endDspLoan,
  isDspLent,
  readDspSettings,
} from 'renderer/dsp/store';
import { applySongSound } from 'renderer/utils/songSoundApi';

jest.mock('renderer/utils/songSoundApi', () => ({
  applySongSound: jest.fn(),
}));

const PRESET = 'pop';
const OTHER = 'rock';

const target: IOutputEditor = {
  device: { id: 'headset' } as IAudioDevice,
  generation: 1,
};
const host = {
  isCurrent: () => true,
  isApo: () => false,
  refresh: () => Promise.resolve(),
};
const songAsking = (presetId: string): ISongSound => ({
  presetId,
  filters: {},
});

const factory = (id: string): IDspSettings => {
  const rack = resolveDspPreset(id, DSP_DEFAULTS);
  if (!rack) {
    throw new Error(`no factory preset ${id}`);
  }
  return rack;
};

/** The preset as the listener left it after a tweak: its EQ switched. */
const edited = (rack: IDspSettings): IDspSettings => ({
  ...rack,
  eq: { ...rack.eq, enabled: !rack.eq.enabled },
});

beforeEach(() => {
  jest.mocked(applySongSound).mockResolvedValue({ filters: {} });
  endDspLoan(false);
  applyDspSettings({ ...DSP_DEFAULTS, presetId: OTHER });
});

describe('a preset edited while a song plays it', () => {
  it('keeps playing as edited when the next song asks for the same preset', async () => {
    // The album's first song lends the preset; the listener tweaks it.
    await putSongSoundOn(songAsking(PRESET), true, target, host, {
      presetOnly: true,
    });
    applyDspSettings(edited(readDspSettings()));
    const tweaked = readDspSettings();
    // Control: the tweak is a real difference from the preset.
    expect(tweaked.eq.enabled).not.toBe(factory(PRESET).eq.enabled);

    // The next song of the album asks for the same preset.
    await putSongSoundOn(songAsking(PRESET), true, target, host, {
      presetOnly: true,
    });
    expect(readDspSettings()).toEqual(tweaked);
  });

  it('keeps it too when the next song’s sound is a whole one on that preset', async () => {
    await putSongSoundOn(songAsking(PRESET), true, target, host);
    applyDspSettings(edited(readDspSettings()));
    const tweaked = readDspSettings();
    await putSongSoundOn(
      {
        presetId: PRESET,
        filters: {},
        tone: { bass: 2, mid: 0, treble: 0, tilt: 0 },
      },
      true,
      target,
      host,
    );
    expect(readDspSettings()).toEqual(tweaked);
  });

  it('gives way to a song that asks for another preset', async () => {
    await putSongSoundOn(songAsking(PRESET), true, target, host);
    applyDspSettings(edited(readDspSettings()));
    await putSongSoundOn(songAsking(OTHER), true, target, host);
    expect(readDspSettings().presetId).toBe(OTHER);
    expect(readDspSettings().eq.enabled).toBe(factory(OTHER).eq.enabled);
  });

  it('never reaches the listener’s own rack: the hand-back puts theirs back', async () => {
    const own = readDspSettings();
    await putSongSoundOn(songAsking(PRESET), true, target, host);
    applyDspSettings(edited(readDspSettings()));
    await putSongSoundOn(songAsking(PRESET), true, target, host);
    expect(isDspLent()).toBe(true);
    await putSongSoundOn(songAsking(own.presetId), false, target, host);
    expect(readDspSettings()).toEqual(own);
    expect(isDspLent()).toBe(false);
  });
});

describe('which rack is kept', () => {
  const playing = edited(factory(PRESET));

  it('is the playing rack when lent and on the asked preset', () => {
    expect(playingPresetKept(songAsking(PRESET), true, playing)).toBe(playing);
  });

  it('is the playing rack when it is a changed version of the asked preset', () => {
    // Tune with AI's draft of the preset plays under an id of its own, and a
    // rack changed by hand under none: either is still that preset, changed.
    const draft = { ...playing, presetId: 'user-chain:tune-draft' };
    expect(playingPresetKept(songAsking(PRESET), true, draft, PRESET)).toBe(
      draft,
    );
    // The control: with no word of where it came from, the preset is loaded.
    expect(playingPresetKept(songAsking(PRESET), true, draft)).toBe(undefined);
    // A version of another preset gives way to the one the song asks for.
    expect(playingPresetKept(songAsking(PRESET), true, draft, OTHER)).toBe(
      undefined,
    );
  });

  it('is none for a hand-back, another preset, None, or a rack held off', () => {
    expect(playingPresetKept(songAsking(PRESET), false, playing)).toBe(
      undefined,
    );
    expect(playingPresetKept(songAsking(OTHER), true, playing)).toBe(undefined);
    expect(playingPresetKept(songAsking('none'), true, playing)).toBe(
      undefined,
    );
    expect(
      playingPresetKept(songAsking(PRESET), true, {
        ...playing,
        enabled: false,
      }),
    ).toBe(undefined);
  });
});
