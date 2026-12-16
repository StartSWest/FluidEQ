/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * THE FOLDERS TREE KEEPS WHAT THE READER CHOSE, AND SAYS WHAT IS PLAYING
 * (Ivan, 2026-12-15: "whatever the user has selected in the lib stays, if
 * the folder that it was playing but changed later to another folder, if
 * folders was opened it needs to show it and what is currently playing").
 *
 * The real Library tab over main's own store: the folder he stands in and
 * the folders he opened survive another shelf, the tab coming back and a
 * restart; the playing mark moves with the song while his selection stays;
 * and going to what is playing, from the rail or the bar at the foot of the
 * window, brings the tree and the list to it without leaving Folders.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LibraryWorkspace, {
  type ILibraryRevealRequest,
} from '../../../renderer/library/LibraryWorkspace';
import { LibraryProvider } from '../../../renderer/library/LibraryContext';
import {
  LibraryPlayerProvider,
  useLibraryPlayerSession,
} from '../../../renderer/library/player/LibraryPlayerContext';
import { forgetTreeBranches } from '../../../renderer/library/libraryTreeMemory';
import { I18nProvider } from '../../../renderer/utils/I18nContext';
import {
  type ILibraryStoreBridge,
  installIpcRenderer,
  libraryRoot,
  libraryTrack as track,
  openLibraryStoreBridge,
} from '../../utils/libraryStoreBridge';
import { createSourceAnalysisBridge } from '../../utils/sourceAnalysisBridge';

let bridge: ILibraryStoreBridge | undefined;
let session: ReturnType<typeof useLibraryPlayerSession> | undefined;

const song = (folder: string, title: string) =>
  track({
    title,
    path: `C:\\Music\\${folder.replace(/\//g, '\\')}\\${title}.mp3`,
    durationMs: 240_000,
  });

const NUEVA = [song('Trova/Nueva', 'Somos'), song('Trova/Nueva', 'Memorias')];
const BUENA = [song('Trova/Buena', 'Chan')];
const YUI = [song('Rock/YUI', 'Last Train'), song('Rock/YUI', 'Jam')];
const OTHER = [song('Rock/Other', 'Loud')];
const SONGS = [...NUEVA, ...BUENA, ...YUI, ...OTHER];
const ALL_IDS = SONGS.map((entry) => entry.id);

const Probe = () => {
  session = useLibraryPlayerSession();
  return <output aria-label="Player">{session.track?.id ?? ''}</output>;
};

beforeAll(() => {
  ['play'].forEach((name) =>
    Object.defineProperty(HTMLMediaElement.prototype, name, {
      configurable: true,
      value: jest.fn(() => Promise.resolve()),
    }),
  );
  ['pause', 'load'].forEach((name) =>
    Object.defineProperty(HTMLMediaElement.prototype, name, {
      configurable: true,
      value: jest.fn(),
    }),
  );
});

/** Everything the last step set going has its turn. */
const settled = () =>
  act(async () => {
    for (let turn = 0; turn < 30; turn += 1) {
      // eslint-disable-next-line no-await-in-loop -- one turn after another is the point
      await Promise.resolve();
    }
  });

/** Where he left the Library: Folders, standing in Trova › Nueva, those two open. */
const leaveLibraryInNueva = () => {
  window.localStorage.setItem('fluideq.library.browseMode', 'folder');
  window.localStorage.setItem('fluideq.library.viewMode', 'list');
  window.localStorage.setItem(
    'fluideq.library.openFolder',
    'C:/Music/Trova/Nueva',
  );
  window.localStorage.setItem(
    'fluideq.library.treeOpen',
    JSON.stringify(['C:/Music', 'C:/Music/Trova']),
  );
  window.localStorage.setItem('fluideq.library.keepPlaying', 'off');
};

const tab = (revealRequest?: ILibraryRevealRequest) => (
  <I18nProvider>
    <LibraryProvider>
      <LibraryPlayerProvider>
        <LibraryWorkspace
          isHidden={false}
          isFullScreen={false}
          onToggleFullScreen={() => undefined}
          revealRequest={revealRequest}
        />
        <Probe />
      </LibraryPlayerProvider>
    </LibraryProvider>
  </I18nProvider>
);

const openStore = () => {
  const opened = openLibraryStoreBridge({
    roots: [libraryRoot('r1', 'C:\\Music')],
    tracks: SONGS,
  });
  bridge = opened;
  installIpcRenderer({
    ...opened.channels,
    cancelLibraryScan: jest.fn(),
    libraryTrackBytes: () => Promise.resolve(undefined),
    libraryTrackSubtitles: () => Promise.resolve({ files: [], looked: [] }),
    onLibraryTagJob: () => () => {},
    ...createSourceAnalysisBridge(),
  });
};

beforeEach(() => {
  window.localStorage.clear();
  leaveLibraryInNueva();
  openStore();
});

afterEach(() => {
  cleanup();
  bridge?.close();
  bridge = undefined;
  session = undefined;
  // The next test's store is another library under the same paths.
  forgetTreeBranches();
});

const tree = () => screen.getByRole('tree', { name: 'Folders' });
const folder = async (name: string) =>
  within(await screen.findByRole('tree', { name: 'Folders' })).findByRole(
    'treeitem',
    { name: new RegExp(`^${name}\\b`) },
  );
const isMarkedPlaying = (row: HTMLElement) =>
  within(row).queryByTitle('Now playing') !== null;
/** The step the breadcrumb names as where the reader stands. */
const here = () =>
  screen
    .getByRole('navigation', { name: 'Where you are in the library' })
    .querySelector('[aria-current="location"]')?.textContent;

const play = async (trackId: string) => {
  act(() => session?.playTracks(ALL_IDS, trackId));
  await settled();
  expect(screen.getByLabelText('Player')).toHaveTextContent(trackId);
};

describe('the playing mark in the folders tree', () => {
  it('moves with the song to another folder, and his selection and open folders stay', async () => {
    render(tab());
    await play('Somos');
    const nueva = await folder('Nueva');
    expect(nueva).toHaveAttribute('aria-selected', 'true');
    expect(isMarkedPlaying(nueva)).toBe(true);
    expect(isMarkedPlaying(await folder('Trova'))).toBe(true);

    // The queue walks on into another folder, as a continuation does.
    await play('Last Train');
    const rock = await folder('Rock');
    // Rock is shut and still says it holds what is playing.
    expect(rock).toHaveAttribute('aria-expanded', 'false');
    expect(isMarkedPlaying(rock)).toBe(true);
    expect(isMarkedPlaying(await folder('C:\\\\Music'))).toBe(true);
    expect(isMarkedPlaying(await folder('Trova'))).toBe(false);
    expect(isMarkedPlaying(await folder('Nueva'))).toBe(false);
    // Nothing of his moved: the same folder lit, the same branch open, the
    // breadcrumb on the same place.
    expect(await folder('Nueva')).toHaveAttribute('aria-selected', 'true');
    expect(await folder('Trova')).toHaveAttribute('aria-expanded', 'true');
    expect(here()).toBe('Nueva');
  });
});

describe('the folders tree, kept', () => {
  it('comes back whole at once after another shelf, nothing growing in as it loads', async () => {
    render(tab());
    expect(await folder('Nueva')).toHaveAttribute('aria-selected', 'true');
    // A branch opened by hand, beside the one he stands in.
    const rock = await folder('Rock');
    const caret = rock.querySelector('.library-tree__caret');
    if (!(caret instanceof HTMLElement)) {
      throw new Error('Rock draws no caret');
    }
    await userEvent.click(caret);
    expect(await folder('YUI')).toBeInTheDocument();

    const rail = screen.getByRole('navigation', {
      name: 'What the library is showing',
    });
    await userEvent.click(within(rail).getByRole('button', { name: /Albums/ }));
    expect(screen.queryByRole('tree')).not.toBeInTheDocument();

    // Back on Folders: the whole tree on the first frame, before the store
    // has answered anything, so nothing below it is pushed down as it fills.
    act(() => {
      fireEvent.click(within(rail).getByRole('button', { name: /^Folders/ }));
    });
    const now = (name: string) =>
      within(tree()).queryByRole('treeitem', {
        name: new RegExp(`^${name}\\b`),
      });
    expect(now('Nueva')).toHaveAttribute('aria-selected', 'true');
    expect(now('Trova')).toHaveAttribute('aria-expanded', 'true');
    expect(now('YUI')).toBeInTheDocument();
    await settled();
    expect(here()).toBe('Nueva');
  });

  it('is where he left it after a restart: the folder he stood in and the ones he opened', async () => {
    const first = render(tab());
    const rock = await folder('Rock');
    const caret = rock.querySelector('.library-tree__caret');
    if (!(caret instanceof HTMLElement)) {
      throw new Error('Rock draws no caret');
    }
    await userEvent.click(caret);
    await userEvent.click(await folder('Other'));
    expect(here()).toBe('Other');
    first.unmount();

    render(tab());
    expect(await folder('Other')).toHaveAttribute('aria-selected', 'true');
    expect(await folder('Rock')).toHaveAttribute('aria-expanded', 'true');
    expect(await folder('Trova')).toHaveAttribute('aria-expanded', 'true');
    expect(here()).toBe('Other');
  });
});

describe('going to what is playing, on Folders', () => {
  it('the rail takes the tree and the list to the playing song, and Back returns', async () => {
    render(tab());
    await play('Last Train');
    expect(await folder('Nueva')).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(
      screen.getByRole('button', { name: 'Go to what is playing' }),
    );
    const yui = await folder('YUI');
    expect(yui).toHaveAttribute('aria-selected', 'true');
    expect(await folder('Rock')).toHaveAttribute('aria-expanded', 'true');
    // His other branch is left as it was.
    expect(await folder('Trova')).toHaveAttribute('aria-expanded', 'true');
    expect(here()).toBe('YUI');
    // The song itself is the row marked in the folder's list.
    await waitFor(() =>
      expect(
        screen.getByRole('row', { name: /Last Train/, selected: true }),
      ).toBeInTheDocument(),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(here()).toBe('Nueva');
  });

  it('opens the way down again when the playing folder is lit but its branch was shut', async () => {
    render(tab());
    await play('Last Train');
    const goToPlaying = () =>
      userEvent.click(
        screen.getByRole('button', { name: 'Go to what is playing' }),
      );
    await goToPlaying();
    expect(await folder('YUI')).toHaveAttribute('aria-selected', 'true');
    const caret = (await folder('Rock')).querySelector('.library-tree__caret');
    if (!(caret instanceof HTMLElement)) {
      throw new Error('Rock draws no caret');
    }
    await userEvent.click(caret);
    expect(await folder('Rock')).toHaveAttribute('aria-expanded', 'false');

    await goToPlaying();
    expect(await folder('Rock')).toHaveAttribute('aria-expanded', 'true');
    expect(await folder('YUI')).toHaveAttribute('aria-selected', 'true');
  });

  it('takes him from another shelf to Folders, at the song’s folder', async () => {
    window.localStorage.setItem('fluideq.library.browseMode', 'album');
    render(tab());
    await play('Jam');
    expect(screen.queryByRole('tree')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Go to what is playing' }),
    );
    expect(await folder('YUI')).toHaveAttribute('aria-selected', 'true');
    const rail = screen.getByRole('navigation', {
      name: 'What the library is showing',
    });
    expect(
      within(rail).getByRole('button', { name: /^Folders/ }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('the bar at the foot of the window stays on Folders and opens the song’s folder', async () => {
    const shown = render(tab());
    await play('Last Train');
    expect(await folder('Nueva')).toHaveAttribute('aria-selected', 'true');

    // What the bar asks for when its song is pressed (`usePlayerMounts`).
    const revealRequest: ILibraryRevealRequest = {
      albumId: 'whatever album',
      folderPath: 'C:/Music/Rock/YUI',
      trackId: 'Last Train',
      nonce: 1,
    };
    shown.rerender(tab(revealRequest));
    expect(await folder('YUI')).toHaveAttribute('aria-selected', 'true');
    const rail = screen.getByRole('navigation', {
      name: 'What the library is showing',
    });
    expect(
      within(rail).getByRole('button', { name: /^Folders/ }),
    ).toHaveAttribute('aria-current', 'page');
    expect(here()).toBe('YUI');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(here()).toBe('Nueva');
  });

  it('offers nothing to go to while nothing is loaded', async () => {
    render(tab());
    expect(await folder('Nueva')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Go to what is playing' }),
    ).not.toBeInTheDocument();
  });
});
