/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A tuning's draft line while another record plays (Ivan, 2026-12-19, with
 * another album playing: "Oyes tu sonido de antes · The Very Best Of Gloria
 * Estefan" over Gloria Estefan's tab). Any sound that was not the draft was
 * called the sound from before, and the line stood on every tab. Now it says
 * what plays only where that is so, and on another record the draft waits,
 * unsaved, on its own tab.
 */
import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import type { IDspSettings } from 'common/dsp/chain';
import {
  SOUND_DRAFT_ID,
  type ISoundBefore,
  type TSoundKept,
} from 'common/soundChat/soundChat';
import {
  soundChatKeyOf,
  soundRecordOfPin,
} from 'common/soundChat/soundChatKeys';
import { albumPinId, type ISoundPin } from 'common/soundChat/soundPins';
import type { ISongIdentity } from 'common/songIdentity';
import { DSP_DEFAULTS } from 'common/dsp/chainDefaults';
import { SoundDraftLine } from 'renderer/soundChat/SoundChatParts';
import { SoundDraftAgain } from 'renderer/soundChat/SoundDraftActions';
import {
  keepSoundPlaying,
  setSoundHearing,
  setSoundKeepFor,
  setSoundOutputTurn,
  showSoundTuning,
  soundTuningFor,
} from 'renderer/soundChat/soundChatStore';
import soundHeard from 'renderer/soundChat/soundHeard';
import { recordPlaying } from 'renderer/soundChat/useRecordPlaying';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));
jest.mock('renderer/utils/FluidEqContext', () => ({
  useFluidEqLayers: () => ({}),
}));
let mockRack = { presetId: 'pop' } as IDspSettings;
jest.mock('renderer/dsp/store', () => ({
  useDspSettings: () => mockRack,
  readDspSettings: () => mockRack,
}));
let mockIdentity: ISongIdentity | undefined;
jest.mock('renderer/audio/nowPlayingIdentity', () => ({
  useNowPlayingIdentity: () => ({ identity: mockIdentity, isPlaying: true }),
}));
jest.mock('renderer/dsp/dspPresetCatalog', () => ({
  ...jest.requireActual('renderer/dsp/dspPresetCatalog'),
  resolveDspPresetCurve: () => undefined,
}));
jest.mock('renderer/library/player/libraryPlayRequests', () => ({
  requestLibraryPlay: () => undefined,
  useCanRequestLibraryPlay: () => true,
}));

const GLORIA_KEY = 'the very best of gloria estefan\u001fgloria estefan';
const GLORIA_NAME = 'The Very Best Of Gloria Estefan - Gloria Estefan';
const gloria: ISoundPin = {
  kind: 'album',
  name: GLORIA_NAME,
  id: albumPinId(GLORIA_KEY),
};
const OTHER_KEY = 'abbey road\u001fthe beatles';
const other: ISoundPin = {
  kind: 'album',
  name: 'Abbey Road - The Beatles',
  id: albumPinId(OTHER_KEY),
};
const gloriaTab = soundChatKeyOf(soundRecordOfPin(gloria));
const otherTab = soundChatKeyOf(soundRecordOfPin(other));

const before = {
  settings: { presetId: 'rock' },
  layer: { profileId: '', intensity: 1 },
} as unknown as ISoundBefore;
const draft: TSoundKept = {
  kind: 'draft',
  profile: {
    name: GLORIA_NAME,
    settings: { presetId: SOUND_DRAFT_ID } as IDspSettings,
  },
  before,
};

const playing = (albumKey: string): ISongIdentity => ({
  key: `library:t-${albumKey.length}`,
  title: 'A song',
  source: 'library',
  albumKey,
});

/** Gloria's draft kept, its tuning holding the output, the pane on `front`. */
const keepGloriasDraft = (front: string) => {
  act(() => {
    soundTuningFor(gloria);
    soundTuningFor(other);
    showSoundTuning(front);
    keepSoundPlaying(draft, false);
    // As after a reload of the window: what made the draft is not known,
    // its tab is, by the tuning holding the output with it.
    setSoundKeepFor(undefined);
    setSoundOutputTurn({
      holder: { key: gloriaTab, name: GLORIA_NAME, why: 'draft' },
      waiting: [],
    });
  });
};

describe('what the rack playing is beside a kept draft', () => {
  it('is another sound when another album put its own on', () => {
    expect(soundHeard({ presetId: 'pop' } as IDspSettings, before)).toBe(
      'other',
    );
  });

  it('is the sound from before when the chat started from that chain', () => {
    // Control: the claim is still made where it is so.
    expect(soundHeard({ presetId: 'rock' } as IDspSettings, before)).toBe(
      'before',
    );
    expect(
      soundHeard({ presetId: SOUND_DRAFT_ID } as IDspSettings, before),
    ).toBe('draft');
  });
});

describe('whether a tuning record is the one playing', () => {
  const album = { kind: 'album', key: GLORIA_KEY, name: GLORIA_NAME } as const;
  it('tells its own album from another one', () => {
    expect(recordPlaying(album, playing(GLORIA_KEY), undefined)).toBe('here');
    expect(recordPlaying(album, playing(OTHER_KEY), undefined)).toBe('away');
    expect(recordPlaying(album, undefined, undefined)).toBe('none');
  });

  it('says nothing of a set before its songs are read', () => {
    const set = { kind: 'songs', setId: 's1', name: 'Mix' } as const;
    const song = { ...playing(OTHER_KEY), key: 'library:t9' };
    expect(recordPlaying(set, song, undefined)).toBe('here');
    expect(recordPlaying(set, song, new Set(['t1']))).toBe('away');
    expect(recordPlaying(set, song, new Set(['t9']))).toBe('here');
  });
});

describe("a tuning's draft line while another album plays", () => {
  beforeEach(() => {
    mockRack = { presetId: 'pop' } as IDspSettings;
    mockIdentity = playing(OTHER_KEY);
  });

  it('is gone from the other tabs, and claims nothing', () => {
    keepGloriasDraft(otherTab);
    act(() => setSoundHearing('other'));
    const { container } = render(<SoundDraftLine />);
    expect(container).toBeEmptyDOMElement();
  });

  it('waits on its own tab as a draft not saved, with its Keep', () => {
    keepGloriasDraft(gloriaTab);
    act(() => setSoundHearing('other'));
    render(<SoundDraftLine />);
    expect(screen.getByText('soundChat.draft.unsaved')).toBeInTheDocument();
    expect(screen.queryByText('soundChat.draft.before')).toBeNull();
    const keep = screen.getByRole('button', {
      name: /soundChat\.draft\.keepAlbum$/,
    });
    // Kept for Gloria's album, by its tab, and not held back until heard.
    expect(keep).toBeEnabled();
    expect(keep).toHaveAttribute(
      'title',
      `${GLORIA_NAME}: soundChat.draft.keepAlbumHint`,
    );
  });

  it('no longer says the sound from before plays over another album', () => {
    mockRack = { presetId: 'rock' } as IDspSettings;
    keepGloriasDraft(otherTab);
    act(() => setSoundHearing('before'));
    const { container } = render(<SoundDraftLine />);
    expect(container).toBeEmptyDOMElement();
  });

  it('says the sound from before while its own album plays', () => {
    // Control: the same draft and sound, with Gloria's album playing.
    mockRack = { presetId: 'rock' } as IDspSettings;
    mockIdentity = playing(GLORIA_KEY);
    keepGloriasDraft(otherTab);
    act(() => setSoundHearing('before'));
    render(<SoundDraftLine />);
    expect(screen.getByText('soundChat.draft.before')).toBeInTheDocument();
  });

  it('says the draft plays wherever it does, kept for its own album', () => {
    mockRack = { presetId: SOUND_DRAFT_ID } as IDspSettings;
    keepGloriasDraft(otherTab);
    act(() => setSoundHearing('draft'));
    render(<SoundDraftLine />);
    expect(screen.getByText('soundChat.draft.playing')).toBeInTheDocument();
    // Keep on the other album's tab is still for Gloria's album: the box's
    // pins are the shown tab's, and gave that album the draft.
    expect(
      screen.getByRole('button', { name: /soundChat\.draft\.keepAlbum$/ }),
    ).toHaveAttribute('title', `${GLORIA_NAME}: soundChat.draft.keepAlbumHint`);
  });
});

describe("an earlier draft's card while its sound plays", () => {
  // The draft with a firmer de-esser, kept for Jose Jose's album: it plays
  // as the album's own preset, under the album's preset id, with the
  // listener's own Normalizer still on.
  const firmer = {
    ...DSP_DEFAULTS,
    presetId: SOUND_DRAFT_ID,
    deEsser: { ...DSP_DEFAULTS.deEsser, enabled: true, sensitivity: 0.75 },
  };
  const profile = { name: 'Lo Mejor De Jose Jose', settings: firmer };

  it('says it plays, and offers nothing to put on', () => {
    mockRack = {
      ...firmer,
      presetId: 'user-chain:rec-album-jose',
      normalizer: {
        ...firmer.normalizer,
        targetLufs: firmer.normalizer.targetLufs - 4,
      },
    };
    render(<SoundDraftAgain profile={profile} />);
    expect(screen.getByText('soundChat.draft.onNow')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /soundChat\.draft\.playThis$/ }),
    ).toBeNull();
  });

  it("says it plays over the listener's own surround, Treble and Room", () => {
    // As a saved chain plays (`savedChainOver`): the member's own surround
    // and EQ Treble, and their Room switched off under a chain without one.
    // Jose Jose's card said "Play this one" over its own sound (2026-12-20).
    mockRack = {
      ...firmer,
      presetId: 'user-chain:rec-album-jose',
      surround: {
        ...firmer.surround,
        allChannels: !firmer.surround.allChannels,
      },
      eq: {
        ...firmer.eq,
        treble: firmer.eq.treble === 'precise' ? 'classic' : 'precise',
      },
      room: {
        ...firmer.room,
        enabled: false,
        ambienceMix: firmer.room.ambienceMix + 0.2,
      },
    };
    render(<SoundDraftAgain profile={profile} />);
    expect(screen.getByText('soundChat.draft.onNow')).toBeInTheDocument();
  });

  it('offers to put it on while another sound plays', () => {
    // Control: the same card, the de-esser playing as it was before.
    mockRack = { ...DSP_DEFAULTS, presetId: 'user-chain:rec-album-jose' };
    render(<SoundDraftAgain profile={profile} />);
    expect(
      screen.getByRole('button', { name: /soundChat\.draft\.playThis$/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText('soundChat.draft.onNow')).toBeNull();
  });
});
