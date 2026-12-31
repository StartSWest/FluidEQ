/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import Curtain from '../../../renderer/dress/Curtain';

const open = () => {
  render(
    <Curtain
      under="theirs.webp"
      underLabel="Yours now"
      overLabel="With Synthwave"
    >
      <span>Synthwave</span>
    </Curtain>,
  );
  const line = screen.getByRole('slider');
  const curtain = line.closest<HTMLElement>('.dress-curtain');
  if (!curtain) {
    throw new Error('no curtain');
  }
  /** Where the line's middle is, in widths, and how much of its lean more. */
  const where = () => ({
    at: Number(curtain.style.getPropertyValue('--at')),
    beyond: Number(curtain.style.getPropertyValue('--beyond')),
  });
  return { line, where };
};

/** Ivan, 2026-12-26: "lo mejor es el area del left so make sure to unroll it
 *  properly till full 100% show". It stopped at 44%, and by hand at 8%. */
it('unrolls the dressed window whole, its left column too', () => {
  const { where } = open();
  // The middle of the line at the edge, and all its lean past it.
  expect(where()).toEqual({ at: 0, beyond: -1 });
  expect(screen.getByText('With Synthwave')).not.toHaveClass('is-away');
  expect(screen.getByText('Yours now')).toHaveClass('is-away');
});

it('goes to both ends, and stays under the pointer between them', () => {
  const { line, where } = open();
  fireEvent.change(line, { target: { value: '100' } });
  expect(where()).toEqual({ at: 100, beyond: 1 });
  expect(screen.getByText('With Synthwave')).toHaveClass('is-away');
  expect(screen.getByText('Yours now')).not.toHaveClass('is-away');

  fireEvent.change(line, { target: { value: '44' } });
  expect(where()).toEqual({ at: 44, beyond: 0 });
  expect(screen.getByText('With Synthwave')).not.toHaveClass('is-away');
  expect(screen.getByText('Yours now')).not.toHaveClass('is-away');
});
