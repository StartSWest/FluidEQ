/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import type { ReactNode } from 'react';
import type { ITrackTagSheet } from 'common/library/tagFields';
import LibraryDetailHeader from 'renderer/library/LibraryDetailHeader';
import { LibraryProvider } from 'renderer/library/LibraryContext';
import LibraryListView from 'renderer/library/LibraryListView';
import { shelfQueryFor } from 'renderer/library/libraryShelfQuery';
import LibraryTagSetEditor from 'renderer/library/tags/LibraryTagSetEditor';
import LibraryTagSongPanel from 'renderer/library/tags/LibraryTagSongPanel';
import {
  TagEditorProvider,
  useTagEditor,
} from 'renderer/library/tags/TagEditorContext';
import { I18nProvider } from 'renderer/utils/I18nContext';
import LibraryListOf from '../../utils/LibraryListOf';
import { type ILetterPress, pressesOf } from '../../utils/letterPresses';
import {
  type ILibraryStoreBridge,
  installIpcRenderer,
  libraryTrack,
  openLibraryStoreBridge,
} from '../../utils/libraryStoreBridge';

/**
 * The Library's letters on every keyboard: Ctrl+I to edit a song's or a
 * record's tags, Ctrl+D to copy the cell above and Ctrl+S to save. With
 * Russian active they were `ш`, `в` and `ы`, letters no handler waited for.
 */

const QUERY = shelfQueryFor({
  browseMode: 'song',
  viewMode: 'list',
  folderPath: undefined,
  search: '',
  sort: 'title',
  direction: 'asc',
  hasRoots: true,
  folderLevel: undefined,
});

const sheetOf = (trackId: string): ITrackTagSheet => ({
  trackId,
  fileName: `${trackId}.mp3`,
  folder: 'C:\\Music',
  format: 'mp3',
  tagsInFile: ['ID3v2.3'],
  id3v2Version: 3,
  canChooseId3v2Version: true,
  hasId3v1: false,
  fields: { title: trackId },
  codes: {},
  extras: [],
  canAddExtras: false,
  isReadOnly: false,
});

// jsdom scrolls nothing, and a song beside the list opens at its top.
beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});
afterAll(() => {
  Reflect.deleteProperty(Element.prototype, 'scrollTo');
});

const writeLibraryTags = jest.fn(async () => undefined);
let bridge: ILibraryStoreBridge | undefined;
let editor: ReturnType<typeof useTagEditor> | undefined;

/** Hands the test the editor's own state, whatever page is up. */
const Editor = () => {
  editor = useTagEditor();
  return null;
};

/** As the Library has it: there only while a set is open. */
const SetPage = () =>
  useTagEditor().view?.kind === 'set' ? <LibraryTagSetEditor /> : null;

const show = async (page: ReactNode) => {
  const opened = openLibraryStoreBridge({
    tracks: [libraryTrack({ title: 'Blue' }), libraryTrack({ title: 'Red' })],
  });
  bridge = opened;
  installIpcRenderer({
    ...opened.channels,
    onLibraryTagJob: () => () => undefined,
    readLibraryTags: async (ids) =>
      ids.map((id) => ({ state: 'ok' as const, sheet: sheetOf(id) })),
    readLibraryTagFolders: async () => [],
    writeLibraryTags,
  });
  render(
    <I18nProvider>
      <LibraryProvider>
        <TagEditorProvider>
          {page}
          <Editor />
        </TagEditorProvider>
      </LibraryProvider>
    </I18nProvider>,
  );
  // The library's first answer.
  await act(async () => undefined);
};

/** Each keyboard's press of a letter, one after another. */
const onEach = (
  letter: string,
  body: (press: ILetterPress) => Promise<void>,
): Promise<void> =>
  pressesOf(letter).reduce(async (done, press) => {
    await done;
    await body(press);
  }, Promise.resolve());

/** Ctrl and the key, on `target`: whether something there took it. */
const isTaken = async (
  target: Element,
  { key, code }: ILetterPress,
): Promise<boolean> => {
  let isLeft = true;
  await act(async () => {
    isLeft = fireEvent.keyDown(target, { key, code, ctrlKey: true });
  });
  return !isLeft;
};

/** Main refuses each write, so the change stays for the next keyboard. */
const savesOnce = async (field: HTMLElement, press: ILetterPress) => {
  writeLibraryTags.mockClear();
  const taken = await isTaken(field, press);
  expect([press.layout, taken, writeLibraryTags.mock.calls.length]).toEqual([
    press.layout,
    press.isIt,
    press.isIt ? 1 : 0,
  ]);
};

afterEach(() => {
  // Unmounted before the store closes, so nothing asks a closed store.
  cleanup();
  bridge?.close();
  bridge = undefined;
  editor = undefined;
});

it('opens a song’s tags with Ctrl+I on its row, by one key of each keyboard', async () => {
  await show(
    <LibraryListOf query={QUERY}>
      {(list) => (
        <LibraryListView
          list={list}
          browseMode="song"
          onOpenAlbum={jest.fn()}
          onOpenArtist={jest.fn()}
          onPlayTrack={jest.fn()}
        />
      )}
    </LibraryListOf>,
  );
  const row = (await screen.findByText('Blue')).closest('[role="row"]');
  if (!row) {
    throw new Error('the song has no row');
  }
  await onEach('i', async (press) => {
    expect([press.layout, await isTaken(row, press)]).toEqual([
      press.layout,
      press.isIt,
    ]);
    await waitFor(() =>
      expect(editor?.view?.kind).toBe(press.isIt ? 'song' : undefined),
    );
    act(() => editor?.close());
  });
});

it('opens the record’s tags with Ctrl+I on its page', async () => {
  await show(
    <LibraryDetailHeader
      kind="Album"
      title="Kind"
      subtitle="Miles"
      counts="2 songs"
      matchedCount={0}
      isFolder={false}
      hasTracks
      onPlay={jest.fn()}
      loadTrackIds={async () => ['Blue', 'Red']}
      onBack={jest.fn()}
      filter=""
      onFilter={jest.fn()}
      tagScope={{ scope: 'album', title: 'Kind' }}
    />,
  );
  await onEach('i', async (press) => {
    expect([press.layout, await isTaken(document.body, press)]).toEqual([
      press.layout,
      press.isIt,
    ]);
    await waitFor(() =>
      expect(editor?.view?.kind).toBe(press.isIt ? 'set' : undefined),
    );
    act(() => editor?.close());
  });
});

it('copies the cell above with Ctrl+D and saves an album with Ctrl+S', async () => {
  await show(<SetPage />);
  act(() => editor?.openSet('album', ['Blue', 'Red'], 'Kind'));
  const cell = await screen.findByRole('textbox', { name: 'Title · Red.mp3' });
  await onEach('d', async (press) => {
    fireEvent.change(cell, { target: { value: 'Red' } });
    expect([press.layout, await isTaken(cell, press)]).toEqual([
      press.layout,
      press.isIt,
    ]);
    expect(cell).toHaveValue(press.isIt ? 'Blue' : 'Red');
  });
  fireEvent.change(cell, { target: { value: 'Green' } });
  await onEach('s', (press) => savesOnce(cell, press));
});

it('saves a song beside the list with Ctrl+S', async () => {
  await show(<LibraryTagSongPanel />);
  act(() => editor?.openSong(['Blue'], 'Blue'));
  const title = await screen.findByDisplayValue('Blue');
  fireEvent.change(title, { target: { value: 'Green' } });
  await onEach('s', (press) => savesOnce(title, press));
  // The control: with nothing changed there is nothing to write.
  fireEvent.change(title, { target: { value: 'Blue' } });
  writeLibraryTags.mockClear();
  await isTaken(title, pressesOf('s')[0]);
  expect(writeLibraryTags).not.toHaveBeenCalled();
});
