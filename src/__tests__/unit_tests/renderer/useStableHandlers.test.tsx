/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { memo } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import useStableHandlers from 'renderer/utils/useStableHandlers';

/**
 * What keeps the Karaoke Maker's toolbar from being rendered on every step
 * of a scroll: handlers rebuilt on each render reach it as functions that
 * never change, and still do what the last render meant.
 */

let buttonRenders = 0;
const Button = memo(({ onPress }: { onPress: () => void }) => {
  buttonRenders += 1;
  return (
    <button type="button" onClick={onPress}>
      press
    </button>
  );
});

const Stable = ({
  step,
  heard,
}: {
  step: number;
  heard: (n: number) => void;
}) => {
  // A new function on every render, closing over this render's step.
  const handlers = useStableHandlers({ press: () => heard(step) });
  return <Button onPress={handlers.press} />;
};

const Unstable = ({
  step,
  heard,
}: {
  step: number;
  heard: (n: number) => void;
}) => <Button onPress={() => heard(step)} />;

beforeEach(() => {
  buttonRenders = 0;
});

it('hands a memoised child the same function on every render', () => {
  const heard = jest.fn();
  const { rerender } = render(<Stable step={1} heard={heard} />);
  rerender(<Stable step={2} heard={heard} />);
  rerender(<Stable step={3} heard={heard} />);
  expect(buttonRenders).toBe(1);
});

it('is what stops the render: the same child, handed the bare handler, renders each time', () => {
  const heard = jest.fn();
  const { rerender } = render(<Unstable step={1} heard={heard} />);
  rerender(<Unstable step={2} heard={heard} />);
  rerender(<Unstable step={3} heard={heard} />);
  expect(buttonRenders).toBe(3);
});

it('calls the handler of the latest render', () => {
  const heard = jest.fn();
  const { rerender } = render(<Stable step={1} heard={heard} />);
  rerender(<Stable step={7} heard={heard} />);
  fireEvent.click(screen.getByRole('button'));
  expect(heard).toHaveBeenCalledTimes(1);
  expect(heard).toHaveBeenCalledWith(7);
});
