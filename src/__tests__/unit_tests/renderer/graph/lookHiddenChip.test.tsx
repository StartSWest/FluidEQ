/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The look switched off, said on the plot with the way back
 * (`LookHiddenChip`), in the place the measuring words take, and out of
 * their way while one of them is up.
 */

import { fireEvent, render, screen } from '@testing-library/react';
import LookHiddenChip from 'renderer/graph/LookHiddenChip';
import { useTuneDust } from 'renderer/soundChat/tuneDust';
import { useSmartEqPreview } from 'renderer/utils/smartEqPreview';

jest.mock('renderer/utils/smartEqPreview', () => ({
  useSmartEqPreview: jest.fn(() => ({ phase: 'idle' })),
}));
jest.mock('renderer/soundChat/tuneDust', () => ({
  tuneDustOnGraph: 'graph',
  useTuneDust: jest.fn(() => ({ phase: 'idle' })),
}));

describe('the look-hidden word on the plot', () => {
  beforeEach(() => {
    jest.mocked(useSmartEqPreview).mockReturnValue({ phase: 'idle' } as never);
    jest.mocked(useTuneDust).mockReturnValue({ phase: 'idle' } as never);
  });

  it('says the look is hidden, and its press shows it', () => {
    const onShow = jest.fn();
    render(<LookHiddenChip left={400} top={12} onShow={onShow} />);
    const button = screen.getByRole('button', { name: 'Look hidden Show' });
    expect(button.style.left).toBe('400px');
    fireEvent.click(button);
    expect(onShow).toHaveBeenCalledTimes(1);
  });

  it('waits while Smart correction is measuring in the same place', () => {
    jest
      .mocked(useSmartEqPreview)
      .mockReturnValue({ phase: 'listening' } as never);
    render(<LookHiddenChip left={400} top={12} onShow={jest.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('waits while a record is measured for a preset there', () => {
    jest.mocked(useTuneDust).mockReturnValue({ phase: 'settling' } as never);
    render(<LookHiddenChip left={400} top={12} onShow={jest.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
