import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import en from 'common/i18n/en';
import { claimPlayback, releasePlayback } from 'renderer/audio/playbackOwner';
import {
  resetTransportSource,
  setTransportSource,
  type ITransportSource,
} from 'renderer/audio/transportSource';
import PlayerDock from 'renderer/player/PlayerDock';
import QueueDeck from 'renderer/player/QueueDeck';
import type { ILibraryDeck } from 'renderer/player/libraryDeck';
import type { TMusicDrop } from 'renderer/player/useMusicDrop';

// Surprise me in the amp (Ivan, 2026-11-29): left of Previous while the
// Library plays, and in the middle of an empty Up next.

jest.mock('renderer/library/LibraryCoverArt', () => () => null);
jest.mock('renderer/graph/LookPicker', () => () => null);
jest.mock('renderer/player/PlayerVolume', () => () => null);

let mockDeck: ILibraryDeck | undefined;
jest.mock('renderer/player/libraryDeck', () => ({
  useLibraryDeck: () => mockDeck,
}));

const surprise = jest.fn<Promise<string | null>, []>();

const emptyDeck = (): ILibraryDeck => ({
  track: undefined,
  isShuffled: false,
  repeat: 'off',
  stop: () => undefined,
  setShuffle: () => undefined,
  cycleRepeat: () => undefined,
  jumpTo: () => undefined,
  surprise,
  canReturn: false,
  returnToList: () => undefined,
  addFiles: () => Promise.resolve('added'),
  cancelScan: () => undefined,
  hideScanNotice: () => undefined,
  move: () => undefined,
  remove: () => undefined,
  playOrder: () => [],
  items: [],
  position: 0,
  total: 0,
  leftDurationMs: 0,
});

const transport = (owner: ITransportSource['owner']): ITransportSource => ({
  owner,
  title: 'Song B',
  isPlaying: true,
  positionMs: 30_000,
  durationMs: 120_000,
  toggle: () => undefined,
  previous: () => undefined,
  next: () => undefined,
});

const musicDrop = {
  isOver: false,
  dropAt: undefined,
  onDragOver: () => undefined,
  onDragLeave: () => undefined,
  onDrop: () => undefined,
} as unknown as TMusicDrop;

const renderQueue = () =>
  render(
    <QueueDeck
      isNaming={false}
      onNamed={() => undefined}
      onOpenLibrary={() => undefined}
      musicDrop={musicDrop}
    />,
  );

const surpriseName = en['library.upNext.surprise'];

describe('Surprise me in the amp', () => {
  beforeEach(() => {
    surprise.mockReset();
    surprise.mockResolvedValue('b');
    mockDeck = emptyDeck();
  });

  afterEach(() => {
    act(() => {
      releasePlayback('library');
      releasePlayback('media');
      resetTransportSource();
    });
  });

  /** A player publishing its transport and claiming the sound, as each does. */
  const playing = (owner: ITransportSource['owner']) =>
    act(() => {
      setTransportSource(transport(owner));
      claimPlayback(owner);
    });

  describe('among the transport keys', () => {
    it('stands before Previous while the Library plays, and a press asks the Library once', async () => {
      playing('library');
      render(<PlayerDock />);
      const key = screen.getByRole('button', { name: surpriseName });
      const previous = screen.getByRole('button', {
        name: en['library.previous'],
      });
      // Left of Previous: the first of the transport's keys, read in order.
      const keys = screen.getAllByRole('button');
      expect(keys.indexOf(key)).toBe(keys.indexOf(previous) - 1);
      await userEvent.click(key);
      expect(surprise).toHaveBeenCalledTimes(1);
    });

    it('is not there while another player is the one playing', () => {
      playing('media');
      render(<PlayerDock />);
      // The keys themselves are drawn, so the absence is the key's alone.
      expect(
        screen.getByRole('button', { name: en['library.previous'] }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: surpriseName }),
      ).not.toBeInTheDocument();
    });
  });

  describe('in an empty Up next', () => {
    it('starts a song from the Library', async () => {
      renderQueue();
      await userEvent.click(screen.getByRole('button', { name: surpriseName }));
      expect(surprise).toHaveBeenCalledTimes(1);
    });

    it('says so when the Library has nothing it can play', async () => {
      surprise.mockResolvedValue(null);
      renderQueue();
      expect(
        screen.getByText(en['player.queue.emptyNote']),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: surpriseName }));
      expect(
        await screen.findByText(en['library.upNext.surpriseNothing']),
      ).toBeInTheDocument();
    });

    it('is not offered before the Library has been opened, which is the only player that can answer it', () => {
      mockDeck = undefined;
      renderQueue();
      expect(
        screen.getByRole('button', { name: new RegExp(en['tabs.library']) }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: surpriseName }),
      ).not.toBeInTheDocument();
    });
  });
});
