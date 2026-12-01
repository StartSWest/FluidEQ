/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Delete in Manage saved EQs asks under the saved EQ it is about, which
 * stays in the list and marked while it asks (Ivan, 2026-11-29: "it needs to
 * keep that one selected and show the [question] below or on top but not
 * make it disappear"). The question used to take the row's place.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { FilterTypeEnum } from 'common/constants';
import type { ISavedEqSummary } from 'common/songSoundMemory';
import AutoEqEqRow from 'renderer/eq/autoEq/AutoEqEqRow';

const mockDelete = jest.fn((id: string) =>
  Promise.resolve(id).then(() => undefined),
);

jest.mock('renderer/utils/songSoundApi', () => ({
  saveEq: () => Promise.resolve(),
  updateEq: () => Promise.resolve(),
  renameEq: () => Promise.resolve(),
  deleteEq: (id: string) => mockDelete(id),
}));

const MY_EQ: ISavedEqSummary = {
  id: 'my-eq-1',
  name: 'My EQ 1',
  sound: {
    presetId: 'none',
    filters: {
      a: {
        id: 'a',
        frequency: 1000,
        gain: 4,
        quality: 1,
        type: FilterTypeEnum.PK,
      },
    },
  },
  songCount: 0,
  albumCount: 0,
  updatedAt: 1,
};

const renderRow = () =>
  render(
    <ul>
      <AutoEqEqRow eq={MY_EQ} canPutOn />
    </ul>,
  );

const askToDelete = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /My EQ 1/ }));
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
  });
};

describe('Delete in Manage saved EQs', () => {
  it('keeps the saved EQ on screen, marked, with the question under it', async () => {
    const { container } = renderRow();
    await askToDelete();
    const row = container.querySelector('li');
    expect(row).toHaveClass('is-asking-delete');
    // The saved EQ's own name and curve are still there, above the question.
    expect(row?.querySelector('.eq-auto-eq__name')).toHaveTextContent(
      'My EQ 1',
    );
    expect(row?.querySelector('.eq-auto-eq__curve')).not.toBeNull();
    const ask = row?.querySelector('.eq-auto-eq__ask');
    expect(ask).toHaveTextContent('Delete My EQ 1?');
    // Its Load and menu step aside while it asks.
    expect(
      screen.queryByRole('button', { name: /Load/ }),
    ).not.toBeInTheDocument();
  });

  // POSITIVE CONTROL: the answers still do what they say.
  it('deletes on Delete and goes back on Cancel', async () => {
    const { container } = renderRow();
    await askToDelete();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    });
    expect(container.querySelector('.eq-auto-eq__ask')).toBeNull();
    expect(container.querySelector('li')).not.toHaveClass('is-asking');
    expect(mockDelete).not.toHaveBeenCalled();

    await askToDelete();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    });
    expect(mockDelete).toHaveBeenCalledWith('my-eq-1');
  });
});
