/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A page's rail closes when its edge is pulled in past its narrowest, as its
 * pin closes it (Ivan, 2026-12-10: "make the DSP's left pane collapsible").
 */

import '@testing-library/jest-dom';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { useRailWidth } from '../../../renderer/library/LibraryRailSplitter';
import { RAIL_MIN } from '../../../renderer/library/libraryWorkspacePrefs';
import { StudioRailUnderBar } from '../../../renderer/widgets/StudioRail';

const KEY = 'test.rail';

const Page = () => {
  const rail = useRailWidth(KEY, 240);
  const [isPinned, setPinned] = useState(true);
  return (
    <>
      <output>{`${isPinned ? 'open' : 'folded'} ${rail.width}`}</output>
      <StudioRailUnderBar
        rail={rail}
        isPinned={isPinned}
        onPinnedChange={setPinned}
      >
        places
      </StudioRailUnderBar>
    </>
  );
};

beforeEach(() => localStorage.clear());

// jsdom's pointer events carry no place of their own.
const at = (event: Event, clientX: number) =>
  Object.defineProperty(event, 'clientX', { value: clientX });

const drag = (to: number) => {
  const edge = screen.getByRole('separator');
  fireEvent(edge, at(createEvent.pointerDown(edge), 240));
  fireEvent(edge, at(createEvent.pointerMove(edge), to));
};

it('stays open at its narrowest for a pull that only meant narrow', () => {
  render(<Page />);
  drag(RAIL_MIN - 30);
  expect(screen.getByRole('status')).toHaveTextContent(`open ${RAIL_MIN}`);
});

it('folds for a pull well past it, and keeps the width it had', () => {
  render(<Page />);
  drag(60);
  expect(screen.getByRole('status')).toHaveTextContent('folded 240');
  expect(screen.queryByRole('separator')).not.toBeInTheDocument();
});
