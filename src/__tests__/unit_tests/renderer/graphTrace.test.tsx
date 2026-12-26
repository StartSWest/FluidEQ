/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Which of the two drawers a graph's look goes to: the trace canvas for one of
 * the app's forms, the scene engine for a style with its own drawing. The same
 * for a look shown as a picture (Help's graph, and whoever shows a theme in
 * it): a drawn style given there was drawn in its older form, with no error.
 */

import { render, screen } from '@testing-library/react';
import { resolveBuiltInLook } from 'common/customLooks';
import { getGraphLook } from 'common/graphStyles';
import type { IScenePack } from 'common/scenePacks';
import GraphTrace from 'renderer/graph/GraphTrace';
import liveTraceCurves from 'renderer/graph/liveTraceCurves';
import type { TWaveOrientation } from 'renderer/utils/graphWaveOrientation';
import {
  allowDrawnStyle,
  refuseDrawnStyle,
  type IDrawnStyle,
} from 'renderer/utils/drawnStyles';

const styleOf = (id: string): IDrawnStyle => ({
  lookId: `store-look:${id}`,
  name: id,
  pack: { source: id } as IScenePack,
});
const chips = styleOf('chips');
const notes = styleOf('notes');
let mockChosen: IDrawnStyle | undefined;
let mockLaid: {
  spectrumRect: readonly number[];
  top: number;
  height: number;
  turn?: unknown;
};

jest.mock('renderer/utils/graphStyle', () => ({
  useDrawnStyleLook: () => mockChosen,
}));
jest.mock('renderer/graph/DrawnStyleLayer', () => ({
  __esModule: true,
  default: (props: {
    style: IDrawnStyle;
    spectrumRect: readonly number[];
    top: number;
    height: number;
    turn?: unknown;
  }) => {
    mockLaid = props;
    return <p>drawn {props.style.name}</p>;
  },
}));
jest.mock('renderer/graph/LiveTraceCanvas', () => ({
  __esModule: true,
  default: ({ picture }: { picture?: { style: string } }) => (
    <p>form {picture?.style ?? 'chosen'}</p>
  ),
}));

const show = (picture?: Parameters<typeof GraphTrace>[0]['picture']) => {
  const { unmount } = render(
    <GraphTrace
      curves={
        [{ id: 'live', orientation: 'up', height: 1, position: 0 }] as never
      }
      xScale={((x: number) => x) as never}
      yScale={((y: number) => y) as never}
      width={400}
      height={200}
      offsetLeft={0}
      offsetTop={0}
      isForeground={false}
      picture={picture}
    />,
  );
  const said = screen.getByText(/^(drawn|form) /).textContent;
  unmount();
  return said;
};

afterEach(() => {
  mockChosen = undefined;
  allowDrawnStyle(chips.lookId);
});

describe('the graph’s look', () => {
  it('is the trace canvas’s where it is one of the app’s forms', () => {
    expect(show()).toBe('form chosen');
  });

  it('is the engine’s where it has a drawing of its own', () => {
    mockChosen = chips;
    expect(show()).toBe('drawn chips');
  });

  it('is the analyzer once the engine could not draw it', () => {
    mockChosen = chips;
    refuseDrawnStyle(chips.lookId);
    expect(show()).toBe('form analyzer');
  });
});

describe('a drawing, whichever way the wave runs', () => {
  /** Where it is drawn in a plot 200 tall, 20 dB at the top and -20 at the foot. */
  const laid = (orientation: TWaveOrientation, position = 0) => {
    const { unmount } = render(
      <GraphTrace
        curves={liveTraceCurves({
          orientation,
          height: 1,
          position,
          opacity: 1,
        })}
        xScale={((x: number) => x) as never}
        yScale={((gain: number) => 100 - gain * 5) as never}
        width={400}
        height={200}
        offsetLeft={0}
        offsetTop={30}
        isForeground={false}
        picture={notes}
      />,
    );
    unmount();
    const { top, height, turn, spectrumRect } = mockLaid;
    return { top, height, turn, floor: spectrumRect[2], peak: spectrumRect[3] };
  };

  it('stands on the foot of the plot, or hangs from its top as a picture turned over', () => {
    const up = { top: 30, height: 200, floor: 0, peak: 1 };
    expect(laid('up')).toEqual({ ...up, turn: undefined });
    expect(laid('down')).toEqual({ ...up, turn: { overAt: 100 } });
  });

  it('is drawn in one half and reflected in the other: from both edges, or out of the centre', () => {
    const whole = { height: 100, floor: 0, peak: 1 };
    expect(laid('mirrored')).toEqual({
      ...whole,
      top: 130,
      turn: { reflect: 'above' },
    });
    expect(laid('centred')).toEqual({
      ...whole,
      top: 30,
      turn: { reflect: 'below' },
    });
  });

  it('keeps the place the wave was given: halfway in from both edges', () => {
    const { floor, peak } = laid('mirrored', 0.5);
    expect(floor).toBeCloseTo(0.5);
    expect(peak).toBeCloseTo(1.5);
  });
});

describe('a look shown as a picture', () => {
  it('is what was given, whatever the listener’s graph wears', () => {
    mockChosen = chips;
    expect(show(resolveBuiltInLook(getGraphLook('skyline')))).toBe(
      'form skyline',
    );
    expect(show(notes)).toBe('drawn notes');
  });
});
