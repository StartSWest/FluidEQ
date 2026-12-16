/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { PlusTrialEnded } from 'renderer/plus/PlusTrial';
import { reportPlusTrialExit } from 'renderer/plus/plusTrialStore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * "What kept you from Plus?" on the card after the free week (Ivan,
 * 2026-12-16: "this is not working fix it and say thanks and hide this
 * line"): a tap thanks at once and the chips go, whatever the server says;
 * an answered week shows the thanks from the start.
 */

jest.mock('renderer/plus/plusTrialStore', () => ({
  ...jest.requireActual('renderer/plus/plusTrialStore'),
  reportPlusTrialExit: jest.fn(),
  dismissPlusTrial: jest.fn(() => Promise.resolve()),
}));
jest.mock('renderer/plus/GetPlusButton', () => ({
  __esModule: true,
  default: () => null,
}));

const report = jest.mocked(reportPlusTrialExit);
afterEach(() => report.mockReset());

const ENDED = '2026-12-16T12:00:00.000Z';
const show = (answered: boolean) =>
  render(
    <I18nProvider>
      <PlusTrialEnded
        trial={{
          signedIn: true,
          offerable: false,
          days: 7,
          ended: { endsAt: ENDED, answered },
        }}
        canSubscribe
      />
    </I18nProvider>,
  );

it('a tap thanks at once and the chips are gone, even before the server answers', () => {
  // A server that never answers: the thanks must not wait on it.
  report.mockReturnValue(
    new Promise<boolean>(() => {
      // Never settles.
    }),
  );
  show(false);
  fireEvent.click(screen.getByRole('button', { name: 'The price' }));
  expect(report).toHaveBeenCalledWith('price');
  expect(screen.getByRole('status')).toHaveTextContent(
    'Thank you, that helps.',
  );
  expect(screen.queryByRole('button', { name: 'The price' })).toBeNull();
  expect(
    screen.queryByRole('group', { name: /What kept you from Plus/ }),
  ).toBeNull();
});

it('a refusal does not bring the chips back', async () => {
  report.mockResolvedValue(false);
  show(false);
  fireEvent.click(screen.getByRole('button', { name: 'Something else' }));
  await Promise.resolve();
  expect(screen.getByRole('status')).toHaveTextContent(
    'Thank you, that helps.',
  );
  expect(screen.queryByRole('button', { name: 'Something else' })).toBeNull();
});

it('an answered week is never asked again: the thanks, and no chips', () => {
  show(true);
  expect(screen.getByRole('status')).toHaveTextContent(
    'Thank you, that helps.',
  );
  expect(screen.queryByRole('button', { name: 'The price' })).toBeNull();
  expect(report).not.toHaveBeenCalled();
});

it('every reason is offered once, before the answer', () => {
  show(false);
  const reasons = [
    'The price',
    'Not enough scenes I like',
    'The free scenes are enough',
    'No time to try it',
    'Something did not work',
    'I could not pay',
    'Something else',
  ];
  reasons.forEach((name) =>
    expect(screen.getByRole('button', { name })).toBeInTheDocument(),
  );
});
