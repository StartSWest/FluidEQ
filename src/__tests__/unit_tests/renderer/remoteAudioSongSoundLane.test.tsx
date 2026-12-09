/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Share Audio page says when a song travels with its sound (Ivan,
 * 2026-12-09: "also show in the shared audio page if the song is
 * transmiting a preset"): on the row of the computer whose song arrives
 * with one, which sound and whether it plays here or this computer's own
 * does; on this computer's row, the sound its own song goes out with. Each
 * beside the same page with no sound, which says nothing.
 */

import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import { DSP_DEFAULTS } from 'common/dsp/chain';
import type { ILinkedSongSound } from 'common/remoteSongSound';
import { remoteSongIdentity } from 'common/songIdentity';
import type { ISongSoundNow } from 'renderer/audio/songSoundNowOf';
import RemoteAudioGroup from 'renderer/remoteAudio/RemoteAudioGroup';
import type { ISongSoundToSend } from 'renderer/remoteAudio/useSongSoundToSend';
import {
  remoteAudioLink,
  remoteAudioValue,
} from '../../utils/remoteAudioValue';

let mockNow: ISongSoundNow = {
  isPlaying: false,
  canSave: false,
  isChanged: false,
};
let mockSent: ISongSoundToSend | undefined;

jest.mock('renderer/audio/songSoundSession', () => ({
  useSongSoundNow: () => mockNow,
}));
jest.mock('renderer/remoteAudio/useSongSoundToSend', () => ({
  useSentSongSound: () => mockSent,
}));
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key, locale: 'en' }),
}));

const playing = {
  title: 'Mean',
  artist: 'Lisa McHugh',
  library: { album: 'Wildfire', albumArtist: 'Lisa McHugh' },
  isPlaying: true,
  positionMs: 1,
  durationMs: 2,
  canNext: false,
  canPrevious: false,
  canStep: false,
  canStop: false,
};

const sound: ILinkedSongSound = {
  key: 'k2',
  kind: 'album',
  sound: { presetId: 'user-chain:linked-k2' },
  preset: {
    id: 'user-chain:linked-k2',
    name: 'Warm Vinyl',
    settings: DSP_DEFAULTS,
  },
};

const page = (linkedSound?: ILinkedSongSound) =>
  render(
    <RemoteAudioGroup
      remote={remoteAudioValue({
        sending: true,
        links: [
          remoteAudioLink({
            receiving: true,
            nowPlaying: playing,
            ...(linkedSound ? { linkedSound } : {}),
          }),
        ],
      })}
    />,
  );

const yoga = () => within(screen.getByRole('article', { name: 'SWEST-YOGA' }));

beforeEach(() => {
  mockNow = { isPlaying: false, canSave: false, isChanged: false };
  mockSent = undefined;
});

describe('the row of a computer whose song arrives with its sound', () => {
  it('names the sound and whose it is over there', () => {
    page(sound);
    expect(yoga().getByText('remoteAudio.sound.inAlbum')).toBeInTheDocument();
    expect(yoga().getByText('Warm Vinyl')).toBeInTheDocument();
    // Not the song Auto EQ decides for here: nothing said about playing.
    expect(
      yoga().queryByText('remoteAudio.sound.playsHere'),
    ).not.toBeInTheDocument();
    expect(
      yoga().queryByText('remoteAudio.sound.ownPlays'),
    ).not.toBeInTheDocument();
  });

  it('says it plays here when Auto EQ put it on', () => {
    mockNow = {
      identity: remoteSongIdentity('SWEST-YOGA', playing),
      owner: 'linked',
      isPlaying: true,
      canSave: true,
      isChanged: false,
    };
    page(sound);
    expect(yoga().getByText('remoteAudio.sound.playsHere')).toBeInTheDocument();
  });

  it('says this computer’s own plays when it keeps one', () => {
    mockNow = {
      identity: remoteSongIdentity('SWEST-YOGA', playing),
      owner: 'album',
      isPlaying: true,
      canSave: true,
      isChanged: false,
    };
    page(sound);
    expect(yoga().getByText('remoteAudio.sound.ownPlays')).toBeInTheDocument();
    expect(
      yoga().queryByText('remoteAudio.sound.playsHere'),
    ).not.toBeInTheDocument();
  });

  it('control: a song with no sound sent says nothing of one', () => {
    page();
    expect(
      yoga().queryByText('remoteAudio.sound.inAlbum'),
    ).not.toBeInTheDocument();
    expect(
      yoga().queryByText('remoteAudio.sound.inSong'),
    ).not.toBeInTheDocument();
  });
});

describe('this computer’s row', () => {
  const thisComputer = () =>
    within(
      screen
        .getByText('remoteAudio.link.thisComputer')
        .closest('article') as HTMLElement,
    );

  it('says its song goes out with its sound', () => {
    mockSent = {
      identityKey: 'song',
      key: 'k1',
      kind: 'song',
      content: { sound: { presetId: 'none' } },
    };
    page();
    expect(
      thisComputer().getByText('remoteAudio.sound.outSong'),
    ).toBeInTheDocument();
    expect(thisComputer().getByText('dsp.preset.none')).toBeInTheDocument();
  });

  it('control: says nothing while its song goes out without one', () => {
    page();
    expect(
      thisComputer().queryByText('remoteAudio.sound.outSong'),
    ).not.toBeInTheDocument();
    expect(
      thisComputer().queryByText('remoteAudio.sound.outAlbum'),
    ).not.toBeInTheDocument();
  });
});
