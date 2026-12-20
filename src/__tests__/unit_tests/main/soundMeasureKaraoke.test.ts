/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A Karaoke song is measured as a file, as a Library song is (Ivan,
 * 2026-12-11: "it is karaoke ... still we have the files and we can do
 * something similar to lib"): measure_track takes its @karaoke pin's id and
 * measures the Karaoke's own file, named as the pin names it.
 */
import type { ISoundFigures } from '../../../common/soundChat/soundChat';
import { buildSongIdentity } from '../../../common/songIdentity';
import { playingPinOf } from '../../../common/soundChat/soundPlaying';
import createSoundLibrary from '../../../main/soundChat/soundLibrary';
import createSoundTools, {
  type ISoundToolsDeps,
} from '../../../main/soundChat/soundTools';

const identityOf = (source: 'karaoke' | 'system', exact: string) => {
  const identity = buildSongIdentity(
    source,
    exact,
    'Furry Old Lobster',
    'Jonathan Coulton',
  );
  if (!identity) {
    throw new Error('No identity');
  }
  return identity;
};

const SONG_ID = 'furry old lobster-4812345-1733900000000';
const FILE = 'D:/Karaoke/Coulton/Furry Old Lobster.mp3';

const measureWith = async (track: string) => {
  const rendered: string[] = [];
  const karaoke = jest.fn(async (songId: string) =>
    songId === SONG_ID ? { file: FILE, title: 'Furry Old Lobster' } : undefined,
  );
  const deps = {
    ask: async () => ({ ok: true, value: {} }),
    library: createSoundLibrary(() => undefined, karaoke),
    render: {
      render: async ({ file }: { file: string }) => {
        rendered.push(file);
        return {
          ok: true,
          figures: { seconds: 60, spectrumDb: [] } as unknown as ISoundFigures,
        };
      },
      stop: async () => undefined,
    },
    measuring: () => ({
      signal: new AbortController().signal,
      end: () => undefined,
    }),
    progress: () => undefined,
    facts: {
      measured: () => false,
      heard: () => false,
      noteMeasured: () => undefined,
      noteHeard: () => undefined,
    },
    kept: { read: () => undefined, write: () => undefined },
  } as unknown as ISoundToolsDeps;
  const tool = createSoundTools(deps).find(
    ({ name }) => name === 'measure_track',
  );
  if (!tool) {
    throw new Error('there is no measure_track');
  }
  const result = await tool.call({ track });
  const [content] = result.content;
  return {
    rendered,
    refused: result.isError === true,
    said: content.type === 'text' ? content.text : '',
  };
};

describe('measure_track on a Karaoke song', () => {
  it("measures the Karaoke's own file, named as its pin names it", async () => {
    const pin = playingPinOf(identityOf('karaoke', SONG_ID));
    const { rendered, refused, said } = await measureWith(pin.id ?? '');
    expect(refused).toBe(false);
    expect(rendered).toEqual([FILE]);
    expect(JSON.parse(said)).toMatchObject({
      card: 'measure',
      title: 'Furry Old Lobster',
      artist: 'Jonathan Coulton',
    });
  });

  it('refuses a song the Karaoke no longer has, or another program’s', async () => {
    const gone = playingPinOf(identityOf('karaoke', 'gone-1-2'));
    const spotify = playingPinOf(identityOf('system', 'Spotify.exe'));
    const missing = await measureWith(gone.id ?? '');
    expect(missing.refused).toBe(true);
    expect(missing.said).toContain('listen_live');
    // A @playing pin's id is FluidEQ's note of the song, never a file.
    expect((await measureWith(spotify.id ?? '')).rendered).toEqual([]);
  });
});
