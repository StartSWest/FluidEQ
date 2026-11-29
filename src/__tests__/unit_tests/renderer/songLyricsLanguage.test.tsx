/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import {
  addKaraokeTranslation,
  createKaraokeMakerProject,
  type IKaraokeMakerProject,
} from 'common/karaoke/makerProject';
import type { IKaraokeSong } from 'common/karaoke/types';
import type { ILibraryLyricsAnswer } from 'common/library/lyrics';
import type { ILibraryTrack } from 'common/library/types';
import KaraokeLyrics from 'renderer/karaoke/KaraokeLyrics';
import useStageTranslations from 'renderer/karaoke/useStageTranslations';
import LibraryLyricsTab from 'renderer/library/LibraryLyricsTab';

/**
 * The language a song's words are shown in, wherever they are shown: the
 * Karaoke stage and the Library's Lyrics tab both offer the original and each
 * language the Karaoke Maker keeps for the song — read from its draft, so a
 * song opened from its files offers them too — and both read one choice kept
 * for the song, so a pick in one is the other's. Every word was written for
 * this test.
 */

const mockPlayer = {
  positionMs: 0,
  isPlaying: false,
  seek: jest.fn<void, [number]>(),
  toggle: jest.fn<void, []>(),
};

jest.mock('renderer/library/player/LibraryPlayerContext', () => ({
  useLibraryPlayer: () => mockPlayer,
  useLibraryPlayerSessionIfAny: () => undefined,
}));

const ORIGINAL = [
  'Ropes on the harbour wall',
  'Gulls over the ferry',
  'Home before the tide',
];
const SPANISH = [
  'Cuerdas en el muro del puerto',
  'Gaviotas sobre el ferry',
  'A casa antes de la marea',
];
const FRENCH = [
  'Cordes sur le mur du port',
  'Mouettes sur le ferry',
  'Chez nous avant la marée',
];
const STARTS = [1_000, 8_000, 12_000];

/** One song file per case: the window keeps what it read and chose by the
 * song, so two cases on one song would read each other's. */
let nextSong = 0;
const songFile = () => {
  nextSong += 1;
  const mtimeMs = 1_000 + nextSong;
  return {
    mtimeMs,
    // What the Karaoke names the song: its file's name, size and time.
    key: `harbour lights-7-${mtimeMs}`,
  };
};

/** The song as its file reads it: the file's own line ids. */
const karaokeSong = (key: string): IKaraokeSong => ({
  id: key,
  title: 'Harbour Lights',
  assets: [],
  timingPrecision: 'line',
  lines: ORIGINAL.map((text, index) => ({
    id: `lrc-${index}`,
    startMs: STARTS[index],
    endMs: STARTS[index] + 3_000,
    tokens: [{ text, startMs: STARTS[index], endMs: STARTS[index] + 3_000 }],
  })),
  pitch: { kind: 'none', reason: 'missing' },
  meta: { sourceFormat: 'lrc', gapMs: 0 },
});

const draft = (key: string, languages: number): IKaraokeMakerProject => {
  let project = createKaraokeMakerProject({
    ...karaokeSong(key),
    meta: { sourceFormat: 'lrc', gapMs: 0, language: 'en' },
  });
  if (languages > 0) {
    project = addKaraokeTranslation(project, SPANISH.join('\n'), 'es').project;
  }
  if (languages > 1) {
    project = addKaraokeTranslation(project, FRENCH.join('\n'), 'fr').project;
  }
  return project;
};

const libraryTrack = (mtimeMs: number): ILibraryTrack => ({
  id: `harbour-${mtimeMs}`,
  rootId: 'r1',
  path: 'C:\\Music\\Harbour Lights.mp3',
  kind: 'audio',
  isPlayable: true,
  title: 'Harbour Lights',
  album: 'Album',
  sizeBytes: 7,
  mtimeMs,
  addedAt: 1,
});

const libraryAnswer: ILibraryLyricsAnswer = {
  lyrics: {
    kind: 'synced',
    source: 'lrc',
    fileName: 'Harbour Lights.lrc',
    lines: ORIGINAL.map((text, index) => ({ timeMs: STARTS[index], text })),
  },
  looked: [],
};

let drafts: Record<string, IKaraokeMakerProject | undefined>;
const loadKaraokeMakerDraft = jest.fn((id: string) =>
  Promise.resolve(drafts[id]),
);
const libraryTrackLyrics = jest.fn(() => Promise.resolve(libraryAnswer));

beforeEach(() => {
  drafts = {};
  loadKaraokeMakerDraft.mockClear();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: { loadKaraokeMakerDraft, libraryTrackLyrics } },
  });
  Element.prototype.scrollTo = jest.fn();
});

afterEach(cleanup);

/** The stage as the Karaoke workspace mounts it. */
const Stage = ({ song }: { song: IKaraokeSong }) => {
  const lyricsSong = useStageTranslations(song);
  return (
    <KaraokeLyrics
      song={lyricsSong ?? song}
      playheadMs={8_200}
      onSeek={jest.fn()}
    />
  );
};

const settle = () =>
  act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });

const showStage = async (key: string) => {
  const view = render(<Stage song={karaokeSong(key)} />);
  await settle();
  return view;
};

const showLibrary = async (mtimeMs: number) => {
  const view = render(<LibraryLyricsTab track={libraryTrack(mtimeMs)} />);
  await settle();
  await settle();
  return view;
};

const picker = () => screen.queryByRole('menu', { name: 'Lyrics language' });

const choices = () => {
  const menu = picker();
  if (menu === null) {
    return [];
  }
  fireEvent.click(menu);
  const names = screen.getAllByRole('menuitem').map((item) => item.textContent);
  fireEvent.click(menu);
  return names;
};

const pick = (name: string) => {
  const menu = picker();
  if (menu === null) {
    throw new Error('no language picker');
  }
  fireEvent.click(menu);
  fireEvent.click(screen.getByRole('menuitem', { name }));
};

describe('the Karaoke stage', () => {
  it('offers the original and both languages of a song opened from its files', async () => {
    const { key } = songFile();
    drafts[`maker-${key}`] = draft(key, 2);
    await showStage(key);
    expect(loadKaraokeMakerDraft).toHaveBeenCalledWith(`maker-${key}`);
    expect(choices()).toEqual(['As recorded', 'español', 'français']);
  });

  it('offers nothing for a song whose draft has no other language', async () => {
    const { key } = songFile();
    drafts[`maker-${key}`] = draft(key, 0);
    await showStage(key);
    expect(picker()).toBeNull();
    cleanup();
    // Control: the same stage over a draft with a language offers it.
    const other = songFile();
    drafts[`maker-${other.key}`] = draft(other.key, 1);
    await showStage(other.key);
    expect(picker()).not.toBeNull();
  });

  it('offers nothing for a song with no draft at all', async () => {
    const { key } = songFile();
    await showStage(key);
    expect(picker()).toBeNull();
  });
});

describe('the Library Lyrics tab', () => {
  it('offers the same three choices, and lays the chosen language under each line', async () => {
    const { key, mtimeMs } = songFile();
    drafts[`maker-${key}`] = draft(key, 2);
    const { container } = await showLibrary(mtimeMs);
    expect(choices()).toEqual(['As recorded', 'español', 'français']);
    expect(container.querySelector('.library-lyrics__translation')).toBeNull();

    pick('français');
    const translations = [
      ...container.querySelectorAll('.library-lyrics__translation'),
    ];
    expect(translations.map((node) => node.textContent)).toEqual(FRENCH);
    expect(translations[0]).toHaveAttribute('lang', 'fr');

    pick('As recorded');
    expect(container.querySelector('.library-lyrics__translation')).toBeNull();
  });

  it('offers nothing for a song with no other language', async () => {
    const { key, mtimeMs } = songFile();
    drafts[`maker-${key}`] = draft(key, 0);
    const { container } = await showLibrary(mtimeMs);
    expect(
      screen.getByRole('button', { name: ORIGINAL[0] }),
    ).toBeInTheDocument();
    expect(picker()).toBeNull();
    expect(container.querySelector('.library-lyrics__translation')).toBeNull();
  });
});

describe('one choice per song', () => {
  it('carries a pick on the stage to the Library tab, and back', async () => {
    const { key, mtimeMs } = songFile();
    drafts[`maker-${key}`] = draft(key, 2);
    await showStage(key);
    pick('español');
    cleanup();

    const { container } = await showLibrary(mtimeMs);
    expect(picker()).toHaveTextContent('español');
    expect(
      [...container.querySelectorAll('.library-lyrics__translation')].map(
        (node) => node.textContent,
      ),
    ).toEqual(SPANISH);

    pick('français');
    cleanup();
    await showStage(key);
    expect(picker()).toHaveTextContent('français');
  });

  it('keeps the pick to its own song', async () => {
    const first = songFile();
    const second = songFile();
    drafts[`maker-${first.key}`] = draft(first.key, 2);
    drafts[`maker-${second.key}`] = draft(second.key, 2);
    await showStage(first.key);
    pick('español');
    expect(picker()).toHaveTextContent('español');
    cleanup();
    await showStage(second.key);
    expect(picker()).toHaveTextContent('As recorded');
  });
});
