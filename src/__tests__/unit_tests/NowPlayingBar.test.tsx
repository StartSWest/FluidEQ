import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ILibraryTrack } from '../../common/library/types';
import type { ITransportSource } from '../../renderer/audio/transportSource';
import { useSongEqRecording } from '../../renderer/audio/songEqSession';
import IdleTransportBar from '../../renderer/library/player/IdleTransportBar';
import NowPlayingBar from '../../renderer/library/player/NowPlayingBar';
import SourceTransportBar from '../../renderer/library/player/SourceTransportBar';
import { I18nProvider } from '../../renderer/utils/I18nContext';

// Automocked so the badge tests can set exactly the recording status they
// need without the real module's timers and module-level state. Every test
// in this file renders a bar that now always mounts `SongEqBadge`, so the
// default below has to stand in for every test that never mentions it, not
// only the ones about the badge itself.
jest.mock('../../renderer/audio/songEqSession');
const mockUseSongEqRecording = useSongEqRecording as jest.Mock;

// The song's sound on the card (`SongSoundChip`) reads main's index of saved
// sounds, which a bar rendered here has no main to answer. What it says is
// `songCardSound`'s; here only that both bars carry it, after the song.
jest.mock('../../renderer/components/SongSoundChip', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  return {
    __esModule: true,
    default: ({ className }: { className: string }) =>
      createElement('span', { 'data-testid': 'song-sound', className }),
  };
});

const track: ILibraryTrack = {
  id: 't1',
  rootId: 'r',
  path: 'C:\\Music\\a.mp3',
  kind: 'audio',
  isPlayable: true,
  title: 'Blue',
  artist: 'Miles',
  durationMs: 92000,
  sizeBytes: 1,
  mtimeMs: 1,
  addedAt: 1,
};

const bar = (over: Partial<React.ComponentProps<typeof NowPlayingBar>> = {}) =>
  render(
    <I18nProvider>
      <NowPlayingBar
        track={track}
        isPlaying
        positionMs={0}
        durationMs={92000}
        repeat="off"
        isShuffled={false}
        onToggle={jest.fn()}
        onSkip={jest.fn()}
        onStop={jest.fn()}
        onSeek={jest.fn()}
        onShuffle={jest.fn()}
        onRepeat={jest.fn()}
        // The whole point of this helper is letting each test override one
        // or two of the props above without repeating the other ten.
        // eslint-disable-next-line react/jsx-props-no-spreading
        {...over}
      />
    </I18nProvider>,
  );

describe('the now playing bar', () => {
  beforeEach(() => {
    // Off, and nothing open — the quiet default every test that is not
    // about the badge gets, so the badge does not show up uninvited in
    // assertions ("names what is playing" etc.) that never mention it.
    mockUseSongEqRecording.mockReturnValue({
      isSaveOn: false,
      listenedMs: 0,
      willSave: false,
    });
  });

  it('names what is playing', () => {
    bar();
    expect(screen.getByText('Blue')).toBeInTheDocument();
    expect(screen.getByText('Miles')).toBeInTheDocument();
  });

  it('names a song it passed over, in place of the format message', () => {
    bar({
      isUnplayable: true,
      unplayableNotice: { title: 'El mundo', skipped: true },
    });
    const said = screen.getByText('Can’t play “El mundo”: skipped');
    expect(said).toHaveAttribute('role', 'status');
    // The whole of it on hover, as the bar may cut a long title short.
    expect(said).toHaveAttribute('title', 'Can’t play “El mundo”: skipped');
    expect(
      screen.queryByText('FluidEQ cannot play this format'),
    ).not.toBeInTheDocument();
  });

  it('says where the list stopped on a song that would not open', () => {
    bar({
      isUnplayable: true,
      unplayableNotice: { title: 'El mundo', skipped: false },
    });
    expect(
      screen.getByText('Can’t play “El mundo”: the file is damaged or missing'),
    ).toBeInTheDocument();
  });

  it('offers pause while playing and play while paused', async () => {
    const onToggle = jest.fn();
    bar({ onToggle });
    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(onToggle).toHaveBeenCalled();
    bar({ isPlaying: false });
    expect(
      screen.getAllByRole('button', { name: 'Play' }).length,
    ).toBeGreaterThan(0);
  });

  it('skips in both directions', async () => {
    const onSkip = jest.fn();
    bar({ onSkip });
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onSkip).toHaveBeenCalledWith(1);
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onSkip).toHaveBeenCalledWith(-1);
  });

  // Ivan, 2026-12-07: a drag let go off the line never seeked, and the line
  // stood frozen where the hand had left it while the song played to its end.
  it('seeks once when a drag is let go off the line, and follows the song again', () => {
    const onSeek = jest.fn();
    const { rerender } = bar({ onSeek, positionMs: 162_000 });
    const seek = screen.getByRole('slider', { name: 'Position' });
    fireEvent.pointerDown(seek);
    fireEvent.change(seek, { target: { value: '0' } });
    fireEvent.pointerUp(document.body);
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek).toHaveBeenCalledWith(0);
    fireEvent.blur(seek);
    expect(onSeek).toHaveBeenCalledTimes(1);
    rerender(
      <I18nProvider>
        <NowPlayingBar
          track={track}
          isPlaying={false}
          positionMs={92000}
          durationMs={92000}
          repeat="off"
          isShuffled={false}
          onToggle={jest.fn()}
          onSkip={jest.fn()}
          onStop={jest.fn()}
          onSeek={onSeek}
          onShuffle={jest.fn()}
          onRepeat={jest.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole('slider', { name: 'Position' })).toHaveValue(
      '92000',
    );
  });

  it('seeks a source once when a drag is let go off its line', () => {
    const seekSource = jest.fn();
    const source: ITransportSource = {
      owner: 'media',
      title: 'A video',
      isPlaying: true,
      positionMs: 30_000,
      durationMs: 60_000,
      toggle: jest.fn(),
      seek: seekSource,
    };
    render(
      <I18nProvider>
        <SourceTransportBar source={source} />
      </I18nProvider>,
    );
    const seek = screen.getByRole('slider', { name: 'Position' });
    fireEvent.pointerDown(seek);
    fireEvent.change(seek, { target: { value: '45000' } });
    fireEvent.pointerUp(document.body);
    fireEvent.blur(seek);
    expect(seekSource).toHaveBeenCalledTimes(1);
    expect(seekSource).toHaveBeenCalledWith(45_000);
  });

  it('renders nothing at all when nothing is loaded', () => {
    const { container } = render(
      <I18nProvider>
        <NowPlayingBar
          track={undefined}
          isPlaying={false}
          positionMs={0}
          durationMs={0}
          repeat="off"
          isShuffled={false}
          onToggle={jest.fn()}
          onSkip={jest.fn()}
          onStop={jest.fn()}
          onSeek={jest.fn()}
          onShuffle={jest.fn()}
          onRepeat={jest.fn()}
        />
      </I18nProvider>,
    );
    // A permanent empty strip across every tab is a worse tax than the bar is
    // a benefit. It appears with the music and leaves with it.
    expect(container).toBeEmptyDOMElement();
  });

  it('draws no favourite star for a caller that cannot answer one', () => {
    // The bar is mounted in tests and by `SourceTransportBar`'s neighbours
    // without a playlist provider above them. A star drawn there would be a
    // control that quietly does nothing, which is worse than no star.
    bar({ onFavorite: undefined });
    expect(
      screen.queryByRole('button', { name: 'Add to Favourites' }),
    ).toBeNull();
  });

  it('offers the star as a toggle, and says which way it goes', async () => {
    const onFavorite = jest.fn();
    const { rerender } = bar({ onFavorite, isFavorite: false });
    await userEvent.click(
      screen.getByRole('button', { name: 'Add to Favourites' }),
    );
    expect(onFavorite).toHaveBeenCalledTimes(1);

    // Favourited, the same button offers the way back out rather than a
    // second way in — the label is the only thing that says which of the two
    // a press will do.
    rerender(
      <I18nProvider>
        <NowPlayingBar
          track={track}
          isPlaying
          positionMs={0}
          durationMs={92000}
          repeat="off"
          isShuffled={false}
          isFavorite
          onFavorite={onFavorite}
          onToggle={jest.fn()}
          onSkip={jest.fn()}
          onStop={jest.fn()}
          onSeek={jest.fn()}
          onShuffle={jest.fn()}
          onRepeat={jest.fn()}
        />
      </I18nProvider>,
    );
    const star = screen.getByRole('button', {
      name: 'Remove from Favourites',
    });
    expect(star.getAttribute('aria-pressed')).toBe('true');
  });

  it('offers the same stop-and-rewind command as the other player bars', async () => {
    // The player owns the reset semantics; this proves the always-visible bar
    // sends Stop to that exact loaded instance even from another tab.
    const onStop = jest.fn();
    bar({ onStop });
    await userEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('greys out Stop once the loaded Library item is paused at zero', () => {
    bar({ isPlaying: false, positionMs: 0 });
    expect(screen.getByRole('button', { name: 'Stop' })).toBeDisabled();
  });
});

describe('the song’s sound on the card', () => {
  beforeEach(() => {
    mockUseSongEqRecording.mockReturnValue({ isSaveOn: false });
  });

  it('stands after the song on the Library’s bar and on the other bar', () => {
    const library = bar();
    expect(library.getByTestId('song-sound')).toHaveClass(
      'now-playing-bar__sound',
    );
    library.unmount();
    render(
      <I18nProvider>
        <SourceTransportBar
          source={{
            owner: 'karaoke',
            title: 'Warm-up',
            isPlaying: true,
            positionMs: 0,
            durationMs: 0,
            toggle: jest.fn(),
          }}
        />
      </I18nProvider>,
    );
    const sound = screen.getByTestId('song-sound');
    expect(sound).toHaveClass('now-playing-bar__sound');
    // After the song's own button, inside the same column.
    expect(sound.previousElementSibling).toHaveClass('now-playing-bar__reveal');
  });
});

describe('the song-eq badge', () => {
  /** A fixture with nothing open to record — the `willSave` and
   * `listenedMs` values do not matter here, and are set anyway so this test
   * cannot be read as passing merely because the fixture happened to look
   * like "off" in every field at once. */
  const recording = (
    over: Partial<{
      isSaveOn: boolean;
      listenedMs: number;
      title?: string;
      willSave: boolean;
    }> = {},
  ) => ({
    isSaveOn: false,
    listenedMs: 30_000,
    title: 'Blue',
    willSave: true,
    ...over,
  });

  /**
   * Fails if `SongEqBadge`'s guard drops the `isSaveOn` half of its check —
   * e.g. gating on `title === undefined` alone — since `title` and
   * `willSave` here are both set exactly as the positive control below sets
   * them; only `isSaveOn` differs between the two tests.
   */
  it('shows no learning badge while the tick is off', () => {
    mockUseSongEqRecording.mockReturnValue(recording({ isSaveOn: false }));
    bar();
    expect(
      screen.queryByLabelText(/smart correction is learning this song/i),
    ).toBeNull();
  });

  /**
   * Positive control for the test above: the same fixture with only
   * `isSaveOn` flipped. Fails if `SongEqBadge` is never rendered from
   * `NowPlayingBar` at all, or if the guard is inverted and hides the badge
   * exactly when it should show.
   */
  it('shows the learning badge while a song is being recorded', () => {
    mockUseSongEqRecording.mockReturnValue(recording({ isSaveOn: true }));
    bar();
    expect(
      screen.getByLabelText(/smart correction is learning this song/i),
    ).toBeVisible();
  });

  /**
   * The other half of `SongEqBadge`'s guard, which nothing exercised: every
   * other test here sets a title, so a regression simplifying the guard to
   * `if (!isSaveOn) return null;` passed all of them — and put a badge on the
   * bar in the gap between two songs, claiming to be learning nothing.
   */
  it('shows no learning badge while the tick is on but nothing is open to record', () => {
    mockUseSongEqRecording.mockReturnValue(
      recording({ isSaveOn: true, title: undefined }),
    );
    bar();
    expect(
      screen.queryByLabelText(/smart correction is learning this song/i),
    ).toBeNull();
  });

  /**
   * Fails if `SourceTransportBar` never mounts `SongEqBadge` — the second of
   * the two bars this task adds it to, and the one a duplicated-markup
   * mistake would most likely leave behind.
   */
  it('shows the same badge on the other bar the app draws when a source owns playback', () => {
    mockUseSongEqRecording.mockReturnValue(recording({ isSaveOn: true }));
    const source: ITransportSource = {
      owner: 'karaoke',
      title: 'Warm-up',
      isPlaying: true,
      positionMs: 0,
      durationMs: 0,
      toggle: jest.fn(),
    };
    render(
      <I18nProvider>
        <SourceTransportBar source={source} />
      </I18nProvider>,
    );
    expect(
      screen.getByLabelText(/smart correction is learning this song/i),
    ).toBeVisible();
  });

  it('keeps a loaded Media source on its bar when Stop is pressed', async () => {
    const stop = jest.fn();
    const source: ITransportSource = {
      owner: 'media',
      title: 'Paused video',
      isPlaying: false,
      positionMs: 12_000,
      durationMs: 60_000,
      toggle: jest.fn(),
      stop,
    };
    render(
      <I18nProvider>
        <SourceTransportBar source={source} />
      </I18nProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Stop' }));

    expect(stop).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Paused video')).toBeVisible();
  });

  /**
   * A game makes sound and registers no player to take a pause, so the bar
   * has nothing to send it. The library's own bar has always greyed its
   * button for a track it cannot play; this one drew the button live and
   * answered the press with nothing.
   */
  it('greys out play for a source that cannot be paused, and keeps it live for one that can', () => {
    const game: ITransportSource = {
      owner: 'system',
      title: 'Overwatch',
      isPlaying: true,
      canToggle: false,
      positionMs: 0,
      durationMs: 0,
      toggle: jest.fn(),
    };
    const view = render(
      <I18nProvider>
        <SourceTransportBar source={game} />
      </I18nProvider>,
    );
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
    view.unmount();

    // The control: the same source, able to be paused, is a live button.
    render(
      <I18nProvider>
        <SourceTransportBar source={{ ...game, canToggle: undefined }} />
      </I18nProvider>,
    );
    expect(screen.getByRole('button', { name: 'Pause' })).toBeEnabled();
  });

  it('greys out Media Stop once its loaded source is paused at zero', () => {
    const source: ITransportSource = {
      owner: 'media',
      title: 'Stopped video',
      isPlaying: false,
      positionMs: 0,
      durationMs: 60_000,
      toggle: jest.fn(),
      stop: jest.fn(),
    };
    render(
      <I18nProvider>
        <SourceTransportBar source={source} />
      </I18nProvider>,
    );
    expect(screen.getByRole('button', { name: 'Stop' })).toBeDisabled();
  });

  /**
   * Fails the moment anyone adds `<SongEqBadge />` to `IdleTransportBar`: the
   * recording status here is the exact positive-control fixture that makes
   * the badge appear on the other two bars, so a badge showing up here too
   * would not be a mock left on its default — it would be this bar drawing
   * one it was specified never to draw.
   *
   * Both of its faces: the one that names the last song played is the one a
   * badge would most plausibly be added to, and it is still not a song that
   * is playing, so there is nothing for Smart correction to be learning.
   */
  it('never shows a badge on the idle bar, even while something elsewhere is recording', () => {
    mockUseSongEqRecording.mockReturnValue(recording({ isSaveOn: true }));
    const view = render(
      <I18nProvider>
        <IdleTransportBar remembered={undefined} onReveal={() => {}} />
      </I18nProvider>,
    );
    expect(
      screen.queryByLabelText(/smart correction is learning this song/i),
    ).toBeNull();
    view.unmount();

    render(
      <I18nProvider>
        <IdleTransportBar
          remembered={{ owner: 'library', title: 'Blue' }}
          onReveal={() => {}}
        />
      </I18nProvider>,
    );
    expect(
      screen.queryByLabelText(/smart correction is learning this song/i),
    ).toBeNull();
  });
});

// No `useSongEqRecording` fixture here, unlike every describe above: this bar
// is specified never to draw the badge, so it never asks.
describe('the idle bar', () => {
  it('sends the press on "pick something to play" to the library', async () => {
    // The second line of this bar is an instruction, so it has to be the way
    // to carry it out — a line telling somebody to choose that does nothing
    // when pressed is the app declining to answer its own sentence.
    const goToLibrary = jest.fn();
    render(
      <I18nProvider>
        <IdleTransportBar remembered={undefined} onReveal={goToLibrary} />
      </I18nProvider>,
    );
    await userEvent.click(
      screen.getByRole('button', { name: /pick something to play/i }),
    );
    expect(goToLibrary).toHaveBeenCalledTimes(1);
  });

  it('leaves its own transport switched off rather than hidden', () => {
    // Present and quiet reads as waiting; missing reads as broken. It also
    // must not be the thing that answers the press above — the play button
    // has no queue to start.
    render(
      <I18nProvider>
        <IdleTransportBar remembered={undefined} onReveal={jest.fn()} />
      </I18nProvider>,
    );
    expect(screen.getByRole('button', { name: /^play$/i })).toBeDisabled();
  });
});

/**
 * Once a song of the listener's own has played, the bar never goes back to
 * "Nothing playing". Its player can go — a reload, Stop — and the bar goes on
 * saying what played last, where it played, and where to find it again. What
 * played outside is never handed to it (`transportSource.test.ts`).
 */
describe('the idle bar after something has played', () => {
  it('says what played last and where, instead of "Nothing playing"', () => {
    render(
      <I18nProvider>
        <IdleTransportBar
          remembered={{ owner: 'library', title: 'Blue', subtitle: 'Miles' }}
          onReveal={jest.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.getByText('Blue')).toBeVisible();
    expect(screen.getByText('Miles')).toBeVisible();
    expect(screen.getByText('Library')).toBeVisible();
    expect(screen.queryByText('Nothing playing')).toBeNull();
    // There is nothing live behind it to press: the words stay, the
    // controls stay quiet.
    expect(screen.getByRole('button', { name: /^play$/i })).toBeDisabled();
  });

  it('sends the press on the song to the place that played it', async () => {
    const reveal = jest.fn();
    render(
      <I18nProvider>
        <IdleTransportBar
          remembered={{ owner: 'karaoke', title: 'Warm-up' }}
          onReveal={reveal}
        />
      </I18nProvider>,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Karaoke — Warm-up' }),
    );
    expect(reveal).toHaveBeenCalledTimes(1);
  });
});
