/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The sound a song travels with over Share Audio, as the listener reads it
 * (`remoteSongSound.ts`): every part bounded and clamped where it would be
 * played, a sound that does not read whole dropped, and a chain the sender
 * saved arriving as itself. Each refusal beside the same content accepted.
 */

import {
  CompressionStream as NodeCompressionStream,
  DecompressionStream as NodeDecompressionStream,
} from 'node:stream/web';
import {
  TextDecoder as NodeTextDecoder,
  TextEncoder as NodeTextEncoder,
} from 'node:util';
import { FilterTypeEnum, MAX_NUM_FILTERS, clampGain } from 'common/constants';
import { DSP_PRESETS } from 'common/dsp/presets';
import { encodePresetShareCode } from 'common/presetShare/presetShareCode';
import { isRemoteAudioSignal } from 'common/remoteAudio';
import {
  linkedPresetIdOf,
  readRemoteSongSound,
  readRemoteSongSoundRef,
  remoteSongSoundKey,
  textFingerprint,
} from 'common/remoteSongSound';
import type { IFiltersMap } from 'common/constants';

Object.assign(globalThis, {
  CompressionStream: NodeCompressionStream,
  DecompressionStream: NodeDecompressionStream,
  TextEncoder: NodeTextEncoder,
  TextDecoder: NodeTextDecoder,
});

const bands = (count: number, gain = 3): IFiltersMap =>
  Object.fromEntries(
    Array.from({ length: count }, (_, index) => [
      `b${index}`,
      {
        id: `b${index}`,
        frequency: 100 + index,
        gain,
        quality: 1,
        type: FilterTypeEnum.PK,
      },
    ]),
  );

const factory = DSP_PRESETS[0].id;

describe('the field on a now-playing message', () => {
  it('never costs the message: the transport ignores it, whatever it holds', () => {
    const playing = {
      title: 'Blue in Green',
      isPlaying: true,
      positionMs: 0,
      durationMs: 1,
      canNext: false,
      canPrevious: false,
      canStep: false,
      canStop: false,
    };
    // A sound that reads, one that does not, and none at all: the song is
    // accepted every time, which is what keeps the link open.
    [
      { key: 'abc', kind: 'song', told: { sound: { presetId: factory } } },
      { key: 12, kind: 'nonsense', told: 'x'.repeat(10_000) },
      undefined,
    ].forEach((sound) => {
      expect(isRemoteAudioSignal({ kind: 'now-playing', playing, sound })).toBe(
        true,
      );
    });
  });

  it('reads a key and a kind, and nothing malformed', () => {
    expect(readRemoteSongSoundRef({ key: 'k1', kind: 'album' })).toEqual({
      key: 'k1',
      kind: 'album',
    });
    [
      undefined,
      'k1',
      { key: 'K1', kind: 'song' },
      { key: 'k1', kind: 'playlist' },
      { key: 'k'.repeat(33), kind: 'song' },
      { key: '', kind: 'song' },
    ].forEach((value) => {
      expect(readRemoteSongSoundRef(value)).toBeUndefined();
    });
  });
});

describe('what the listener plays from it', () => {
  it('takes a factory chain by its id, as every FluidEQ has it', async () => {
    await expect(
      readRemoteSongSound('k', 'song', { sound: { presetId: factory } }),
    ).resolves.toEqual({
      key: 'k',
      kind: 'song',
      sound: { presetId: factory },
    });
  });

  it('clamps every band where any song sound is clamped', async () => {
    const read = await readRemoteSongSound('k', 'album', {
      sound: { presetId: factory, filters: bands(2, 99) },
    });
    const filters = read && 'filters' in read.sound ? read.sound.filters : {};
    expect(filters.b0.gain).toBe(clampGain(99));
    expect(filters.b0.gain).toBeLessThan(99);
  });

  it('drops a sound with more bands than the equaliser takes', async () => {
    await expect(
      readRemoteSongSound('k', 'song', {
        sound: { presetId: factory, filters: bands(MAX_NUM_FILTERS + 1) },
      }),
    ).resolves.toBeUndefined();
    // Control: the most it takes reads.
    await expect(
      readRemoteSongSound('k', 'song', {
        sound: { presetId: factory, filters: bands(MAX_NUM_FILTERS) },
      }),
    ).resolves.toBeDefined();
  });

  it('drops a sound one of whose bands does not read', async () => {
    const broken = { ...bands(3), b1: { frequency: 'loud' } };
    await expect(
      readRemoteSongSound('k', 'song', {
        sound: { presetId: factory, filters: broken },
      }),
    ).resolves.toBeUndefined();
  });

  it('keeps the bands of a whole sound whose chain means nothing here', async () => {
    const read = await readRemoteSongSound('k', 'song', {
      sound: { presetId: 'user-chain:theirs', filters: bands(2) },
    });
    expect(read?.sound.presetId).toBe('');
    expect(read && 'filters' in read.sound).toBe(true);
  });

  it('drops a preset alone that means nothing here, and plays one that does', async () => {
    await expect(
      readRemoteSongSound('k', 'song', {
        sound: { presetId: 'user-chain:theirs' },
      }),
    ).resolves.toBeUndefined();
    await expect(
      readRemoteSongSound('k', 'song', { sound: { presetId: 'none' } }),
    ).resolves.toEqual({ key: 'k', kind: 'song', sound: { presetId: 'none' } });
  });

  it('takes the sender’s own chain as itself, under an id of its content', async () => {
    const chain = DSP_PRESETS.find((one) => one.curve) ?? DSP_PRESETS[0];
    const code = await encodePresetShareCode(
      'Night Drive',
      chain.settings,
      chain.curve,
    );
    const read = await readRemoteSongSound('k', 'album', {
      sound: { presetId: 'user-chain:theirs' },
      preset: code,
    });
    const id = linkedPresetIdOf(code);
    expect(read?.sound).toEqual({ presetId: id });
    expect(read?.preset?.id).toBe(id);
    expect(read?.preset?.name).toBe('Night Drive');
    expect(read?.preset?.settings.presetId).toBeDefined();
    // The same chain told again is the same chain here.
    expect(linkedPresetIdOf(code)).toBe(id);
    expect(id.startsWith('user-chain:')).toBe(true);
  });

  it('drops a damaged or oversized chain, with the sound it came with', async () => {
    const chain = DSP_PRESETS[0];
    const code = await encodePresetShareCode('A', chain.settings);
    await expect(
      readRemoteSongSound('k', 'song', {
        sound: { presetId: 'x' },
        preset: `${code.slice(0, -6)}!!!!!!`,
      }),
    ).resolves.toBeUndefined();
    await expect(
      readRemoteSongSound('k', 'song', {
        sound: { presetId: 'x' },
        preset: `FQP1.${'A'.repeat(5000)}`,
      }),
    ).resolves.toBeUndefined();
    await expect(
      readRemoteSongSound('k', 'song', { sound: { presetId: 'x' }, preset: 7 }),
    ).resolves.toBeUndefined();
  });

  it('drops content that is not a sound at all', async () => {
    await Promise.all(
      [undefined, 'sound', [], { sound: 3 }, { sound: { presetId: 9 } }].map(
        async (told) => {
          await expect(
            readRemoteSongSound('k', 'song', told),
          ).resolves.toBeUndefined();
        },
      ),
    );
  });
});

describe('the key a content travels under', () => {
  it('is the same for the same content and another for another', () => {
    const one = { sound: { presetId: factory } };
    expect(remoteSongSoundKey(one)).toBe(remoteSongSoundKey({ ...one }));
    expect(remoteSongSoundKey(one)).not.toBe(
      remoteSongSoundKey({ sound: { presetId: 'none' } }),
    );
    expect(
      readRemoteSongSoundRef({ key: remoteSongSoundKey(one), kind: 'song' }),
    ).toBeDefined();
  });

  it('tells apart texts one character apart', () => {
    expect(textFingerprint('FQP1.abc')).not.toBe(textFingerprint('FQP1.abd'));
    expect(textFingerprint('')).toBe(textFingerprint(''));
  });
});
