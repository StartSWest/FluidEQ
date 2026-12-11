/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A scene's own settings open from its bar, in Edit look, and no longer
 * stand in the View menu (Ivan, 2026-12-11).
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import en from 'common/i18n/en';
import SceneLookMenu from '../../../renderer/graph/SceneLookMenu';

beforeEach(() => localStorage.clear());

const button = () =>
  screen.getByRole('button', { name: en['graph.design.edit'] });

it('opens on what the scene lets be changed, and a press elsewhere closes it', () => {
  render(<SceneLookMenu lookId="premium:aurora" isDisabled={false} />);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  fireEvent.click(button());
  const menu = screen.getByRole('menu', { name: en['graph.design.edit'] });
  expect(
    within(menu).getByRole('button', { name: en['studio.settings.response'] }),
  ).toBeInTheDocument();
  expect(
    within(menu).getByRole('button', { name: en['graph.sceneTint.label'] }),
  ).toBeInTheDocument();
  // A press inside is a setting being set; one outside is the end of it.
  fireEvent.mouseDown(menu);
  expect(button()).toHaveAttribute('aria-expanded', 'true');
  fireEvent.mouseDown(document.body);
  expect(button()).toHaveAttribute('aria-expanded', 'false');
});

it('keeps a group folded away for the next opening, beside the ones View folded', () => {
  localStorage.setItem('fluideq.graphMenuFold', JSON.stringify(['drawing']));
  render(<SceneLookMenu lookId="premium:aurora" isDisabled={false} />);
  fireEvent.click(button());
  // Folded in View after this one was drawn.
  localStorage.setItem(
    'fluideq.graphMenuFold',
    JSON.stringify(['drawing', 'picture']),
  );
  fireEvent.click(
    screen.getByRole('button', { name: en['studio.settings.response'] }),
  );
  expect(
    JSON.parse(localStorage.getItem('fluideq.graphMenuFold') ?? '[]'),
  ).toEqual(['drawing', 'picture', 'sceneResponse']);
});

it('waits while no scene is on the plot', () => {
  render(<SceneLookMenu lookId="premium:aurora" isDisabled />);
  expect(button()).toBeDisabled();
});
