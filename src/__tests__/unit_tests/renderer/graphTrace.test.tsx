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

jest.mock('renderer/utils/graphStyle', () => ({
  useDrawnStyleLook: () => mockChosen,
}));
jest.mock('renderer/graph/DrawnStyleLayer', () => ({
  __esModule: true,
  default: ({ style }: { style: IDrawnStyle }) => <p>drawn {style.name}</p>,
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

describe('a look shown as a picture', () => {
  it('is what was given, whatever the listener’s graph wears', () => {
    mockChosen = chips;
    expect(show(resolveBuiltInLook(getGraphLook('skyline')))).toBe(
      'form skyline',
    );
    expect(show(notes)).toBe('drawn notes');
  });
});
