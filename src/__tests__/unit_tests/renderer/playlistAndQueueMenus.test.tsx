/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import PlaylistMenu, {
  type IPlaylistMenuTarget,
} from 'renderer/library/PlaylistMenu';
import PlayerQueueMenu, {
  type IQueueMenuTarget,
} from 'renderer/player/PlayerQueueMenu';
import type { ILibraryDeckItem } from 'renderer/player/libraryDeck';
import type { IPlaylistDeck } from 'renderer/player/playlistDeck';

/**
 * A playlist right-clicked in a list (Ivan, 2026-12-06: "on playlist we need
 * options to rename and so on, both apps"), and a song of the amp's Up next
 * right-clicked ("don't go crazy with options, just some basic ones"). A
 * press away from either menu only closes it, as a backdrop would, and plays
 * nothing under it ("if I click outside it closes without making another
 * song play").
 */

const mockDeck: { current: IPlaylistDeck | undefined } = { current: undefined };
jest.mock('renderer/player/playlistDeck', () => ({
  usePlaylistDeck: () => mockDeck.current,
}));

const makeDeck = (): IPlaylistDeck => ({
  playlists: [
    { id: 'fav', name: 'Favorites', count: 3, isFavorites: true },
    { id: 'road', name: 'Road trip', count: 12, isFavorites: false },
    { id: 'none', name: 'Later', count: 0, isFavorites: false },
  ],
  play: jest.fn(),
  isFavorite: jest.fn((trackId: string) => trackId === 'starred'),
  toggleFavorite: jest.fn(),
  create: jest.fn(),
  queue: jest.fn(),
  rename: jest.fn(),
  remove: jest.fn(),
});

const anchor = document.createElement('button');
document.body.append(anchor);

const PlaylistHost = ({
  playlistId,
  onClose,
}: {
  playlistId: string;
  onClose: () => void;
}) => {
  const [target, setTarget] = useState<IPlaylistMenuTarget | undefined>({
    anchor,
    playlistId,
  });
  return (
    <PlaylistMenu
      target={target}
      onClose={() => {
        onClose();
        setTarget(undefined);
      }}
    />
  );
};

const openPlaylist = (playlistId: string) => {
  const onClose = jest.fn();
  render(<PlaylistHost playlistId={playlistId} onClose={onClose} />);
  return onClose;
};

const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

/** The rename page's own button; its back row reads Rename as well. */
const submitRename = () => {
  const found = screen
    .getAllByRole('button', { name: 'Rename' })
    .find((button) => button.classList.contains('button'));
  if (!found) {
    throw new Error('the rename page has no Rename button');
  }
  return found;
};

/**
 * A press with its button, as the browser sends one. jsdom has no
 * PointerEvent, and testing-library's stand-in carries no button at all.
 */
const pressOn = (target: Element, button: number) =>
  target.dispatchEvent(
    new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button }),
  );

let deck: IPlaylistDeck;

beforeEach(() => {
  deck = makeDeck();
  mockDeck.current = deck;
});

afterEach(cleanup);

describe('a playlist’s menu', () => {
  it('plays a playlist and puts it in Up next, closing after each', () => {
    const onClose = openPlaylist('road');
    expect(screen.getByText('Road trip')).toBeInTheDocument();
    press('Play');
    expect(deck.play).toHaveBeenCalledWith('road');
    expect(onClose).toHaveBeenCalledTimes(1);
    cleanup();
    openPlaylist('road');
    press('Add to up next');
    expect(deck.queue).toHaveBeenCalledWith('road');
  });

  it('offers no play or queue on an empty playlist', () => {
    openPlaylist('none');
    expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Add to up next' }),
    ).toBeDisabled();
    // The control: a playlist with songs offers both.
    cleanup();
    openPlaylist('road');
    expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled();
  });

  it('renames from a page of the menu, starting from the current name', () => {
    const onClose = openPlaylist('road');
    press('Rename');
    const field = screen.getByRole('textbox', { name: 'Playlist name' });
    expect(field).toHaveValue('Road trip');
    fireEvent.change(field, { target: { value: '  Night drive  ' } });
    fireEvent.click(submitRename());
    expect(deck.rename).toHaveBeenCalledWith('road', 'Night drive');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('never renames to a blank name', () => {
    openPlaylist('road');
    press('Rename');
    fireEvent.change(screen.getByRole('textbox', { name: 'Playlist name' }), {
      target: { value: '   ' },
    });
    expect(submitRename()).toBeDisabled();
    expect(deck.rename).not.toHaveBeenCalled();
  });

  it('asks before deleting, and Keep it goes back without deleting', () => {
    openPlaylist('road');
    press('Delete playlist');
    // The question names the playlist; the decline is the quiet style.
    expect(screen.getByText(/Road trip/)).toBeInTheDocument();
    const keep = screen.getByRole('button', { name: 'Keep it' });
    expect(keep).toHaveClass('subtle');
    fireEvent.click(keep);
    expect(deck.remove).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    // Asked again and confirmed, it goes.
    press('Delete playlist');
    const confirm = screen
      .getAllByRole('button', { name: 'Delete playlist' })
      .find((button) => button.classList.contains('danger'));
    expect(confirm).toBeDefined();
    if (confirm) {
      fireEvent.click(confirm);
    }
    expect(deck.remove).toHaveBeenCalledWith('road');
  });

  it('offers Favourites neither rename nor delete', () => {
    openPlaylist('fav');
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Delete playlist' }),
    ).toBeNull();
    // The control: one of the listener's own offers both.
    cleanup();
    openPlaylist('road');
    expect(screen.getByRole('button', { name: 'Rename' })).toBeInTheDocument();
  });

  it('draws nothing for a playlist gone since the right click', () => {
    openPlaylist('deleted-elsewhere');
    expect(screen.queryByRole('button', { name: 'Play' })).toBeNull();
  });
});

const song = (position: number, trackId = `t${position}`): ILibraryDeckItem =>
  ({ trackId, position }) as unknown as ILibraryDeckItem;

const openQueue = (item: ILibraryDeckItem, isAhead: boolean) => {
  const onPlay = jest.fn();
  const onRemove = jest.fn();
  const onClose = jest.fn();
  const target: IQueueMenuTarget = { anchor, item, isAhead };
  render(
    <PlayerQueueMenu
      target={target}
      onPlay={onPlay}
      onRemove={onRemove}
      onClose={onClose}
    />,
  );
  return { onPlay, onRemove, onClose };
};

describe('a song’s menu in the amp’s Up next', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: {
        ipcRenderer: { revealLibraryTrack: jest.fn(() => Promise.resolve()) },
      },
    });
  });

  it('plays the song from its place in the queue', () => {
    const { onPlay, onClose } = openQueue(song(4), true);
    press('Play');
    expect(onPlay).toHaveBeenCalledWith(4);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stars and unstars it by its own state', () => {
    openQueue(song(2), true);
    press('Add to Favourites');
    expect(deck.toggleFavorite).toHaveBeenCalledWith('t2');
    cleanup();
    openQueue(song(3, 'starred'), true);
    expect(
      screen.getByRole('button', { name: 'Remove from Favourites' }),
    ).toBeInTheDocument();
  });

  it('shows its file in Explorer', () => {
    openQueue(song(2), true);
    press('Show in Explorer');
    expect(window.electron.ipcRenderer.revealLibraryTrack).toHaveBeenCalledWith(
      't2',
    );
  });

  it('takes out only what is still to come', () => {
    const { onRemove } = openQueue(song(5), true);
    press(/Remove from the queue/);
    expect(onRemove).toHaveBeenCalledWith(5);
    cleanup();
    openQueue(song(0), false);
    expect(
      screen.queryByRole('button', { name: /Remove from the queue/ }),
    ).toBeNull();
  });

  it('closes on a press away, and the click under it is never heard', () => {
    const { onClose, onPlay } = openQueue(song(1), true);
    const row = document.createElement('button');
    const heard = jest.fn();
    row.addEventListener('click', heard);
    document.body.append(row);
    pressOn(row, 0);
    fireEvent.click(row);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(heard).not.toHaveBeenCalled();
    // The control: the next click on the same row, menu gone, is heard.
    cleanup();
    fireEvent.click(row);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(onPlay).not.toHaveBeenCalled();
    row.remove();
  });

  it('lets a right press away through, to open that row’s own menu', () => {
    const { onClose } = openQueue(song(1), true);
    const row = document.createElement('button');
    const heard = jest.fn();
    row.addEventListener('click', heard);
    document.body.append(row);
    pressOn(row, 2);
    expect(onClose).toHaveBeenCalledTimes(1);
    cleanup();
    fireEvent.click(row);
    expect(heard).toHaveBeenCalledTimes(1);
    row.remove();
  });

  it('closes on Escape', () => {
    const { onClose } = openQueue(song(1), true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
