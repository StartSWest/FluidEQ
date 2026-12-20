/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The song's sound on its way between two linked computers: which sound the
 * sender sends (the song's, else its album's, by its own switches), what it
 * sends for a chain only it has, its content once per computer and its key
 * after; and the listener keeping what it was told by key, answering a
 * message only for the key named last, and dropping what does not read.
 */

import {
  CompressionStream as NodeCompressionStream,
  DecompressionStream as NodeDecompressionStream,
} from 'node:stream/web';
import {
  TextDecoder as NodeTextDecoder,
  TextEncoder as NodeTextEncoder,
} from 'node:util';
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { DSP_PRESETS } from 'common/dsp/presets';
import { FilterTypeEnum } from 'common/constants';
import type { ILinkedSongSound } from 'common/remoteSongSound';
import { createLinkedSoundBook } from 'renderer/remoteAudio/linkedSoundBook';
import { soundForPeer } from 'renderer/remoteAudio/useRemoteNowPlayingBroadcast';
import {
  contentToSend,
  type ISongSoundToSend,
  soundToSend,
} from 'renderer/remoteAudio/useSongSoundToSend';

jest.mock('renderer/dsp/userDspPresets', () => ({
  findUserDspPreset: (id: string) =>
    id === 'user-chain:mine'
      ? {
          id,
          name: 'My Night Drive',
          settings: jest.requireActual('common/dsp/chain').DSP_DEFAULTS,
        }
      : undefined,
  readUserDspPresets: () => [],
  ensureUserDspPresetsLoaded: () => Promise.resolve(),
  addUserDspPreset: jest.fn(),
}));

Object.assign(globalThis, {
  CompressionStream: NodeCompressionStream,
  DecompressionStream: NodeDecompressionStream,
  TextEncoder: NodeTextEncoder,
  TextDecoder: NodeTextDecoder,
});

const factory = DSP_PRESETS[0].id;
const whole = (presetId: string) => ({
  presetId,
  filters: {
    b: {
      id: 'b',
      frequency: 200,
      gain: 2,
      quality: 1,
      type: FilterTypeEnum.PK,
    },
  },
});

describe('which sound the sender sends', () => {
  const match = {
    song: { presetId: factory },
    album: { sound: { presetId: 'none' }, title: 'Wildfire' },
  };

  it('is the song’s own, else its album’s', () => {
    expect(soundToSend(match, { songs: true, albums: true })).toEqual({
      saved: { presetId: factory },
      kind: 'song',
    });
    expect(
      soundToSend({ album: match.album }, { songs: true, albums: true }),
    ).toEqual({
      saved: { presetId: 'none' },
      kind: 'album',
    });
  });

  it('follows the sender’s own switches, as its own Auto EQ does', () => {
    expect(soundToSend(match, { songs: false, albums: true })?.kind).toBe(
      'album',
    );
    expect(soundToSend(match, { songs: false, albums: false })).toBeUndefined();
    expect(soundToSend({}, { songs: true, albums: true })).toBeUndefined();
  });
});

describe('what the sender sends for it', () => {
  it('sends a factory chain, None and a rack with no name by their ids', async () => {
    await expect(contentToSend({ presetId: factory })).resolves.toEqual({
      sound: { presetId: factory },
    });
    await expect(contentToSend({ presetId: 'none' })).resolves.toEqual({
      sound: { presetId: 'none' },
    });
    await expect(contentToSend(whole(''))).resolves.toEqual({
      sound: whole(''),
    });
  });

  it('sends a chain only it has as itself, beside its id', async () => {
    const content = await contentToSend({ presetId: 'user-chain:mine' });
    expect(content?.sound).toEqual({ presetId: 'user-chain:mine' });
    expect(content?.preset).toMatch(/^FQP1\./);
  });

  it('sends a whole sound whose chain is gone as its bands, and nothing for a preset alone', async () => {
    await expect(contentToSend(whole('user-chain:deleted'))).resolves.toEqual({
      sound: whole(''),
    });
    await expect(
      contentToSend({ presetId: 'user-chain:deleted' }),
    ).resolves.toBeUndefined();
  });
});

describe('the sound on the messages to each computer', () => {
  const sending = (key: string): ISongSoundToSend => ({
    identityKey: 'song',
    key,
    kind: 'album',
    content: { sound: { presetId: factory } },
  });

  it('carries its content once to each computer, and its key after', () => {
    const told = new Map<string, string>();
    expect(soundForPeer(sending('k1'), told, 'a')).toEqual({
      key: 'k1',
      kind: 'album',
      told: { sound: { presetId: factory } },
    });
    expect(soundForPeer(sending('k1'), told, 'a')).toEqual({
      key: 'k1',
      kind: 'album',
    });
    // Another computer has not been told.
    expect(soundForPeer(sending('k1'), told, 'b')?.told).toBeDefined();
    // A new sound is told again.
    expect(soundForPeer(sending('k2'), told, 'a')?.told).toBeDefined();
  });

  it('is nothing for a song with no sound', () => {
    expect(soundForPeer(undefined, new Map(), 'a')).toBeUndefined();
  });
});

describe('what the listener keeps', () => {
  const told = {
    key: 'k1',
    kind: 'album',
    told: { sound: { presetId: factory } },
  };

  it('reads a content told, then answers its key alone from what it kept', async () => {
    const book = createLinkedSoundBook();
    const settle = jest.fn();
    expect(book.hear('a', told, settle)).toBeUndefined();
    await new Promise<void>((resolve) => {
      settle.mockImplementation(() => resolve());
    });
    expect(settle).toHaveBeenCalledWith({
      key: 'k1',
      kind: 'album',
      sound: { presetId: factory },
    });
    expect(book.hear('a', { key: 'k1', kind: 'album' }, jest.fn())).toEqual({
      key: 'k1',
      kind: 'album',
      sound: { presetId: factory },
    });
    // Control: a key it was never told, and no field at all, are no sound.
    expect(
      book.hear('a', { key: 'k9', kind: 'album' }, jest.fn()),
    ).toBeUndefined();
    expect(book.hear('a', undefined, jest.fn())).toBeUndefined();
  });

  it('settles nothing for a content that does not read, and the song is untouched', async () => {
    const book = createLinkedSoundBook();
    const answered = new Promise<ILinkedSongSound | undefined>((resolve) => {
      book.hear(
        'a',
        { key: 'k1', kind: 'song', told: { sound: { presetId: 7 } } },
        resolve,
      );
    });
    await expect(answered).resolves.toBeUndefined();
    expect(
      book.hear('a', { key: 'k1', kind: 'song' }, jest.fn()),
    ).toBeUndefined();
  });

  it('answers a content read late only while its key is still the one named', async () => {
    const book = createLinkedSoundBook();
    const stale = jest.fn();
    book.hear('a', told, stale);
    // The next message names another song's sound before the first is read.
    const fresh = new Promise<ILinkedSongSound | undefined>((resolve) => {
      book.hear(
        'a',
        { key: 'k2', kind: 'song', told: { sound: { presetId: 'none' } } },
        resolve,
      );
    });
    await expect(fresh).resolves.toEqual(
      expect.objectContaining({ key: 'k2' }),
    );
    expect(stale).not.toHaveBeenCalled();
  });

  it('forgets what a computer no longer linked told it', async () => {
    const book = createLinkedSoundBook();
    await new Promise((resolve) => {
      book.hear('a', told, resolve);
    });
    book.keepOnly(['b']);
    expect(
      book.hear('a', { key: 'k1', kind: 'album' }, jest.fn()),
    ).toBeUndefined();
  });

  it('keeps a sound it was told whole with its chain', async () => {
    const { encodePresetShareCode } = jest.requireActual(
      'common/presetShare/presetShareCode',
    );
    const code = await encodePresetShareCode('Theirs', DSP_DEFAULTS);
    const book = createLinkedSoundBook();
    const read = await new Promise<ILinkedSongSound | undefined>((resolve) => {
      book.hear(
        'a',
        {
          key: 'k3',
          kind: 'song',
          told: { sound: { presetId: 'x' }, preset: code },
        },
        resolve,
      );
    });
    expect(read?.preset?.name).toBe('Theirs');
    expect(read?.sound.presetId).toBe(read?.preset?.id);
  });
});
