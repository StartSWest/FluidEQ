/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Tune with AI follows the song that is playing, whatever plays it (Ivan,
 * 2026-12-11: "make sure to start a new chat if the song is not the same.
 * This is not from the library, it is karaoke ..."): the DSP bar's key opens
 * that song's conversation or starts one, the draft is named after the song,
 * and Keep for this song works for a Karaoke song and another program's.
 */
import type { IStudioChat } from 'common/studioChat';
import { buildSongIdentity, type ISongIdentity } from 'common/songIdentity';
import type { ISoundProfile } from 'common/soundChat/soundChat';
import { withPins, type ISoundPin } from 'common/soundChat/soundPins';
import pinsOfMessage from 'common/soundChat/soundPinsRead';
import { playingPinOf, songOfPin } from 'common/soundChat/soundPlaying';
import { tunePlaying } from 'renderer/soundChat/soundChatOpen';
import { startAskedSoundChat } from 'renderer/soundChat/soundChatResume';
import {
  askSoundChatFor,
  readSoundChat,
} from 'renderer/soundChat/soundChatStore';
import {
  recordNameOfPins,
  soundDraftNaming,
} from 'renderer/soundChat/soundDraftName';
import {
  keepSoundDraftFor,
  soundKeepTarget,
} from 'renderer/soundChat/soundKeep';
import {
  newStudioChat,
  openPastStudioChat,
  sendToStudioChat,
} from 'renderer/studio/chat/studioChatStore';
import { putRecordPreset } from 'renderer/dsp/recordPresets';
import { saveSongSound } from 'renderer/utils/songSoundApi';

jest.mock('renderer/studio/chat/studioChatStore', () => ({
  newStudioChat: jest.fn(async () => undefined),
  openPastStudioChat: jest.fn(async () => undefined),
  sendToStudioChat: jest.fn(async () => undefined),
}));
jest.mock('renderer/soundChat/soundSound', () => ({
  playSoundBefore: jest.fn(async () => undefined),
}));
jest.mock('renderer/dsp/recordPresets', () => ({
  putRecordPreset: jest.fn(async () => ({
    preset: { id: 'user-chain:rec-s-1', name: 'Furry Old Lobster' },
    beside: true,
  })),
}));
jest.mock('renderer/dsp/userDspPresets', () => ({
  removeUserDspPreset: jest.fn(async () => undefined),
}));
jest.mock('renderer/audio/songSoundSession', () => ({
  readSongSoundParts: () => ({ songs: true, albums: true }),
  songSoundPicked: jest.fn(),
}));
jest.mock('renderer/utils/songSoundApi', () => ({
  saveSongSound: jest.fn(async () => undefined),
  pickLibrarySongSounds: jest.fn(async () => undefined),
  setAlbumSound: jest.fn(async () => undefined),
}));

const must = (identity: ISongIdentity | undefined): ISongIdentity => {
  if (!identity) {
    throw new Error('No identity');
  }
  return identity;
};

/** Ivan's screenshot: the Karaoke playing its own files. */
const lobster = must(
  buildSongIdentity(
    'karaoke',
    'furry old lobster-4812345-1733900000000',
    'Furry Old Lobster',
    'Jonathan Coulton',
  ),
);
const monkey = must(
  buildSongIdentity(
    'karaoke',
    'code monkey-3912345-1733800000000',
    'Code Monkey',
    'Jonathan Coulton',
  ),
);
const onSpotify = must(
  buildSongIdentity('system', 'Spotify.exe', 'Still Alive', 'Jonathan Coulton'),
);
const inLibrary = must(
  buildSongIdentity('library', 't7', 'Rolling star', 'YUI'),
);

const chatOf = (texts: string[], busy = false): IStudioChat =>
  ({
    projectId: 'sound',
    busy,
    queued: [],
    entries: texts.map((text, at) => ({ kind: 'me', id: `m${at}`, text })),
  }) as unknown as IStudioChat;

const words = { opening: 'tune it', again: 'tune it again' };
const past = jest.fn(async (): Promise<{ id: string; title: string }[]> => []);

beforeEach(() => {
  jest.clearAllMocks();
  past.mockResolvedValue([]);
  askSoundChatFor(undefined);
  (window as unknown as { electron: unknown }).electron = {
    ipcRenderer: { studioChatPast: past },
  };
});

describe('the song that is playing, as a pin', () => {
  it('is a Library song by its id, a Karaoke song and another program’s by what they are', () => {
    expect(playingPinOf(inLibrary)).toEqual({
      kind: 'library',
      name: 'Rolling star - YUI',
      id: 't7',
    });
    expect(playingPinOf(lobster)).toMatchObject({
      kind: 'karaoke',
      name: 'Furry Old Lobster - Jonathan Coulton',
    });
    expect(playingPinOf(onSpotify)).toMatchObject({
      kind: 'playing',
      name: 'Still Alive - Jonathan Coulton',
    });
  });

  it('gives its song back from the line a message was sent with', () => {
    [lobster, onSpotify].forEach((identity) => {
      const [pin] = pinsOfMessage(withPins([playingPinOf(identity)], 'tune'));
      expect(songOfPin(pin)).toEqual(identity);
    });
    // A @playing pin from before pins carried their song.
    expect(
      songOfPin({ kind: 'playing', name: 'Still Alive - Jonathan Coulton' }),
    ).toBeUndefined();
  });
});

describe('the DSP bar’s key', () => {
  it('asks for the conversation of the song playing, to come back as it was', () => {
    tunePlaying(lobster);
    expect(readSoundChat().asked).toEqual({
      pin: playingPinOf(lobster),
      again: false,
    });
    expect(readSoundChat().pins).toEqual([playingPinOf(lobster)]);
  });

  it('with nothing playing, opens the pane as it was', () => {
    tunePlaying(undefined);
    expect(readSoundChat().asked).toBeUndefined();
    expect(readSoundChat().open).toBe(true);
  });

  it('starts a new chat for another song than the open one’s', async () => {
    // The open chat is about the song before: its draft went on as "None
    // (modified)" over the Karaoke song that was playing.
    const before = chatOf([withPins([playingPinOf(monkey)], 'tune it')]);
    await startAskedSoundChat(
      { pin: playingPinOf(lobster), again: false },
      before,
      words,
    );
    expect(newStudioChat).toHaveBeenCalledTimes(1);
    expect(sendToStudioChat).toHaveBeenCalledWith(
      withPins([playingPinOf(lobster)], 'tune it'),
    );
  });

  it('comes back to the same song’s chat, and leaves it as it was', async () => {
    const pin = playingPinOf(lobster);
    await startAskedSoundChat(
      { pin, again: false },
      chatOf([withPins([pin], 'tune it')]),
      words,
    );
    expect(newStudioChat).not.toHaveBeenCalled();
    expect(sendToStudioChat).not.toHaveBeenCalled();
    expect(readSoundChat().pins).toEqual([pin]);
  });

  it('brings back the same song’s earlier chat from Past chats', async () => {
    const pin = playingPinOf(onSpotify);
    past.mockResolvedValue([
      { id: 'c1', title: '@playing "Still Alive - Jonathan Coulton" id:x…' },
    ]);
    await startAskedSoundChat(
      { pin, again: false },
      chatOf([withPins([playingPinOf(monkey)], 'tune it')]),
      words,
    );
    expect(openPastStudioChat).toHaveBeenCalledWith('c1');
    expect(sendToStudioChat).not.toHaveBeenCalled();
  });

  it('gives a Karaoke song and another program’s each a chat of its own', async () => {
    const karaoke = playingPinOf(lobster);
    const spotify = playingPinOf(onSpotify);
    await startAskedSoundChat(
      { pin: spotify, again: false },
      chatOf([withPins([karaoke], 'tune it')]),
      words,
    );
    expect(newStudioChat).toHaveBeenCalledTimes(1);
    expect(sendToStudioChat).toHaveBeenCalledWith(
      withPins([spotify], 'tune it'),
    );
  });
});

describe('a draft’s name', () => {
  const modified = (name: string) => `${name} (modified)`;
  const record = recordNameOfPins(
    pinsOfMessage(withPins([playingPinOf(lobster)], 'tune it')),
  );

  it('is the record’s, "Title - Artist", over the preset it changes', () => {
    expect(record).toBe('Furry Old Lobster - Jonathan Coulton');
    expect(
      soundDraftNaming({
        given: 'Warm Folk',
        record,
        origin: 'user-chain:disco',
        base: 'Boogie Disco',
        modified,
      }),
    ).toEqual({
      name: 'Furry Old Lobster - Jonathan Coulton',
      madeFor: 'Furry Old Lobster - Jonathan Coulton',
      tunedFrom: 'user-chain:disco',
    });
  });

  it('is never "None (modified)": None is no preset', () => {
    expect(
      soundDraftNaming({
        given: 'Warm Folk',
        record: undefined,
        origin: 'empty',
        base: 'None',
        modified,
      }),
    ).toEqual({ name: 'Warm Folk' });
  });

  it('is the changed preset’s where no record is known', () => {
    expect(
      soundDraftNaming({
        given: 'Warm Folk',
        record: recordNameOfPins([{ kind: 'genre', name: 'Folk' }]),
        origin: 'user-chain:disco',
        base: 'Boogie Disco',
        modified,
      }),
    ).toEqual({
      name: 'Boogie Disco (modified)',
      tunedFrom: 'user-chain:disco',
    });
  });
});

describe('Keep for this song', () => {
  const profile = { settings: {} } as unknown as ISoundProfile;
  const keep = (pin: ISoundPin) => {
    const target = soundKeepTarget([pin]);
    if (!target) {
      throw new Error('No record to keep for');
    }
    return keepSoundDraftFor(target, profile, {} as never, {} as never);
  };

  it('gives a Karaoke song its own preset, beside its file, and its sound', async () => {
    const kept = await keep(playingPinOf(lobster));
    expect(putRecordPreset).toHaveBeenCalledWith(
      {
        kind: 'song',
        key: lobster.key,
        name: 'Furry Old Lobster - Jonathan Coulton',
        player: 'karaoke',
      },
      {},
      undefined,
    );
    expect(saveSongSound).toHaveBeenCalledWith(lobster, {
      presetId: 'user-chain:rec-s-1',
    });
    expect(kept.keptFor).toEqual({
      kind: 'played',
      identity: lobster,
      name: 'Furry Old Lobster - Jonathan Coulton',
    });
  });

  it('gives another program’s song its own preset and its sound', async () => {
    await keep(playingPinOf(onSpotify));
    expect(putRecordPreset).toHaveBeenCalledWith(
      expect.objectContaining({ key: onSpotify.key, player: 'other' }),
      {},
      undefined,
    );
    expect(saveSongSound).toHaveBeenCalledWith(onSpotify, {
      presetId: 'user-chain:rec-s-1',
    });
  });

  it('is not offered for a page that is not a song', () => {
    const page = must(buildSongIdentity('system', 'Chrome.exe', 'A podcast'));
    expect(soundKeepTarget([playingPinOf(page)])).toBeUndefined();
  });
});
