/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The song's wave behind its line: the line is what is used, and the wave
 * comes and goes with the song it was asked for.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import {
  parseSongWave,
  type ISongWave,
} from '../../../../common/library/songWave';
import useSongWave from '../../../../renderer/library/player/useSongWave';
import SeekWave, {
  SeekWaveChannels,
} from '../../../../renderer/player/SeekWave';
import waveBytes from '../../../utils/songWaveBytes';

const LANE = Array.from({ length: 100 }, () => [200, 90] as const);

const songWave = (channels = 0): ISongWave => {
  const wave = parseSongWave(
    waveBytes({
      lanes: Array.from({ length: channels + 1 }, () => LANE),
      speakers: Array.from({ length: channels }, (_unused, at) => 2 ** at),
      columnFrames: 48_000,
    }),
  );
  if (wave === undefined) {
    throw new Error('not a wave');
  }
  return wave;
};

const Line = ({ wave }: { wave: ISongWave | undefined }) => {
  const [at, setAt] = useState(25_000);
  return (
    <SeekWave
      wave={wave}
      durationMs={100_000}
      positionMs={at}
      above={
        wave !== undefined &&
        wave.channels.length > 0 && (
          <SeekWaveChannels wave={wave} durationMs={100_000} />
        )
      }
    >
      <input
        type="range"
        aria-label="Position"
        max={100_000}
        value={at}
        onChange={(event) => setAt(Number(event.target.value))}
      />
    </SeekWave>
  );
};

const wrapper = () => {
  const found = screen.getByRole('slider').parentElement;
  if (found === null) {
    throw new Error('the line stands alone');
  }
  return found;
};

/** jsdom has no pointer events, and drops where one was. */
const pointAt = (clientX: number) => {
  jest
    .spyOn(wrapper(), 'getBoundingClientRect')
    .mockReturnValue({ left: 10, width: 200 } as DOMRect);
  fireEvent(
    wrapper(),
    new MouseEvent('pointermove', { bubbles: true, clientX }),
  );
};

describe('the wave behind the line', () => {
  it('leaves one slider, the same one before the wave and after it', () => {
    const { rerender } = render(<Line wave={undefined} />);
    const line = screen.getByRole('slider', { name: 'Position' });
    expect(wrapper()).not.toHaveClass('is-drawn');

    rerender(<Line wave={songWave()} />);
    // The very element: a drag under way when the wave arrives goes on.
    expect(screen.getByRole('slider', { name: 'Position' })).toBe(line);
    expect(wrapper()).toHaveClass('is-drawn');
    fireEvent.change(line, { target: { value: '60000' } });
    expect(line).toHaveValue('60000');
    expect(wrapper().style.getPropertyValue('--seek-heard')).toBe('60%');
  });

  it('says the time under the pointer, and takes it away with it', () => {
    render(<Line wave={songWave()} />);
    pointAt(110);
    expect(screen.getByText('0:50')).toBeInTheDocument();
    fireEvent.pointerLeave(wrapper());
    expect(screen.queryByText('0:50')).not.toBeInTheDocument();
  });

  it('says no time over a line with no wave', () => {
    render(<Line wave={undefined} />);
    pointAt(110);
    expect(wrapper()).toHaveTextContent('');
  });

  it('names the channels of a file that has more than two', () => {
    render(<Line wave={songWave(6)} />);
    pointAt(10);
    ['L', 'R', 'C', 'LFE', 'Ls', 'Rs'].forEach((name) =>
      expect(screen.getByText(name)).toBeInTheDocument(),
    );
  });
});

describe('the song whose wave is asked for', () => {
  const asked: (string | undefined)[] = [];
  let answers: Map<string, (bytes: Uint8Array | undefined) => void>;
  let isSeen: DocumentVisibilityState;

  beforeEach(() => {
    asked.length = 0;
    answers = new Map();
    isSeen = 'visible';
    jest
      .spyOn(document, 'visibilityState', 'get')
      .mockImplementation(() => isSeen);
    Object.assign(window, {
      electron: {
        ipcRenderer: {
          librarySongWave: (trackId: string | undefined) => {
            asked.push(trackId);
            return new Promise((resolve) => {
              if (trackId === undefined) {
                resolve(undefined);
              } else {
                answers.set(trackId, resolve);
              }
            });
          },
        },
      },
    });
  });

  const Bar = ({ trackId, name }: { trackId?: string; name: string }) => (
    <p>
      {name}: {useSongWave(trackId) === undefined ? 'line' : 'wave'}
    </p>
  );
  const answer = async (trackId: string, bytes: Uint8Array | undefined) => {
    await act(async () => {
      answers.get(trackId)?.(bytes);
    });
  };

  it('is asked for once by two bars, and drawn in both', async () => {
    render(
      <>
        <Bar trackId="a" name="bar" />
        <Bar trackId="a" name="amp" />
      </>,
    );
    expect(asked).toEqual(['a']);
    expect(screen.getByText('bar: line')).toBeInTheDocument();
    await answer('a', waveBytes({ lanes: [LANE] }));
    expect(screen.getByText('bar: wave')).toBeInTheDocument();
    expect(screen.getByText('amp: wave')).toBeInTheDocument();
  });

  it('is never another song’s, however late the answer', async () => {
    const { rerender } = render(<Bar trackId="b" name="bar" />);
    rerender(<Bar trackId="c" name="bar" />);
    // Given up, then the next one: the reading of `b` ends there.
    expect(asked).toEqual(['b', undefined, 'c']);
    await answer('b', waveBytes({ lanes: [LANE] }));
    expect(screen.getByText('bar: line')).toBeInTheDocument();
    await answer('c', waveBytes({ lanes: [LANE] }));
    expect(screen.getByText('bar: wave')).toBeInTheDocument();
  });

  it('is given up with the bar', () => {
    const { unmount } = render(<Bar trackId="d" name="bar" />);
    unmount();
    expect(asked).toEqual(['d', undefined]);
  });

  it('waits for the window to be seen', async () => {
    isSeen = 'hidden';
    render(<Bar trackId="e" name="bar" />);
    expect(asked).toEqual([]);
    isSeen = 'visible';
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(asked).toEqual(['e']);
    await answer('e', undefined);
    expect(screen.getByText('bar: line')).toBeInTheDocument();
  });
});
