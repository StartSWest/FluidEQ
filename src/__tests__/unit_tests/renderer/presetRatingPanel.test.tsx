/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A shared preset's stars and reviews in its notes (premium 0128; Ivan,
 * 2026-11-29: "allow users to report bad presets and make sure we can rate
 * them"). The average waits for three ratings; Rate and Report open the
 * sign-in for somebody signed out, since both are kept under an account; a
 * preset of the listener's own offers no Rate and no Report; a review the
 * listener reported says so instead of offering it again; and a review that
 * carries an address is refused before it is sent.
 */

const requestAccountPanel = jest.fn();
let signedIn = true;

jest.mock('../../../renderer/account/accountPanel', () => ({
  requestAccountPanel: (...args: unknown[]) => requestAccountPanel(...args),
}));
jest.mock('../../../renderer/account/accountStore', () => ({
  useAccount: () =>
    signedIn
      ? { status: 'signed-in', identity: { id: 'me' } }
      : { status: 'signed-out' },
}));
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));
jest.mock('../../../renderer/utils/useModalKeys', () => () => undefined);

/* eslint-disable import/first -- the mocks must be installed first */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type {
  IPresetRating,
  TPresetRatingAct,
} from '../../../common/presetShare/presetRatings';
import PresetRatingPanel from '../../../renderer/eq/ownPresets/rating/PresetRatingPanel';
/* eslint-enable import/first */

const review = (
  id: number,
  fields: Partial<IPresetRating['reviews'][number]> = {},
) => ({
  id,
  stars: 5 as const,
  words: `Review ${id}`,
  name: `Writer ${id}`,
  at: new Date().toISOString(),
  reported: false,
  mine: false,
  ...fields,
});

const rating = (fields: Partial<IPresetRating> = {}): IPresetRating => ({
  count: 128,
  average: 4.6,
  stars: [2, 3, 8, 23, 92],
  reviewCount: 41,
  reviews: [review(31), review(30)],
  mine: null,
  own: false,
  reported: false,
  ...fields,
});

const bridge = {
  fetchPresetRating: jest.fn(),
  ratePreset: jest.fn<Promise<TPresetRatingAct>, unknown[]>(() =>
    Promise.resolve({ ok: true }),
  ),
  unratePreset: jest.fn(),
  reportPreset: jest.fn<Promise<TPresetRatingAct>, unknown[]>(() =>
    Promise.resolve({ ok: true }),
  ),
};

const show = async (answer: IPresetRating) => {
  bridge.fetchPresetRating.mockResolvedValue({ ok: true, rating: answer });
  Object.assign(window, { electron: { ipcRenderer: bridge } });
  render(<PresetRatingPanel sharedId="Nd7Kq2Lp" name="Night drive" />);
  await act(async () => undefined);
};

beforeEach(() => {
  jest.clearAllMocks();
  signedIn = true;
});

describe("a shared preset's ratings in its notes", () => {
  it('shows the average, the spread and the newest reviews', async () => {
    await show(rating());
    expect(screen.getByText('4.6')).toBeInTheDocument();
    expect(screen.getByText('presetRating.count:128')).toBeInTheDocument();
    expect(
      screen.getByLabelText('presetRating.spreadRow:5,92'),
    ).toBeInTheDocument();
    expect(screen.getByText('Review 31')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'presetRating.allReviews:41' }),
    ).toBeInTheDocument();
  });

  it('shows "New" and the count, and no average, under three ratings', async () => {
    await show(
      rating({ count: 2, average: null, reviews: [], reviewCount: 0 }),
    );
    expect(screen.getByText('presetRating.new')).toBeInTheDocument();
    expect(screen.queryByText('4.6')).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/presetRating\.spreadRow/),
    ).not.toBeInTheDocument();
  });

  it('opens the sign-in, not a dialog, for Rate and Report while signed out', async () => {
    signedIn = false;
    await show(rating());
    fireEvent.click(screen.getByRole('button', { name: 'presetRating.rate' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'presetRating.reportPreset' }),
    );
    expect(requestAccountPanel).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers no Rate and no Report on a preset of the listener’s own', async () => {
    await show(
      rating({
        own: true,
        count: 0,
        average: null,
        reviews: [],
        reviewCount: 0,
      }),
    );
    expect(screen.getByText('presetRating.ownHint')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'presetRating.rate' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'presetRating.reportPreset' }),
    ).not.toBeInTheDocument();
  });

  it('says a review was reported, offers no Report on one of the listener’s own, and Report on the rest', async () => {
    await show(
      rating({
        reviews: [
          review(31, { mine: true }),
          review(30, { reported: true }),
          review(29),
        ],
      }),
    );
    expect(
      screen.getAllByRole('button', { name: 'presetRating.report' }),
    ).toHaveLength(1);
    expect(screen.getByText('presetRating.reported')).toBeInTheDocument();
    expect(screen.getByText('presetRating.you')).toBeInTheDocument();
  });

  it('sends a report for the review it was opened from, and asks again after', async () => {
    await show(rating());
    fireEvent.click(
      screen.getAllByRole('button', { name: 'presetRating.report' })[0],
    );
    fireEvent.click(
      screen.getByRole('radio', { name: /presetRating\.reason\.spam/ }),
    );
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'presetRating.send' }),
      );
    });
    expect(bridge.reportPreset).toHaveBeenCalledWith('Nd7Kq2Lp', 'spam', 31);
    expect(bridge.fetchPresetRating).toHaveBeenCalledTimes(2);
  });

  it('refuses words with an address before sending, and sends the stars and words otherwise', async () => {
    await show(rating());
    fireEvent.click(screen.getByRole('button', { name: 'presetRating.rate' }));
    fireEvent.click(screen.getByLabelText('presetRating.star.4'));
    const words = screen.getByPlaceholderText('presetRating.wordsPlaceholder');
    fireEvent.change(words, { target: { value: 'see www.example.com' } });
    expect(screen.getByText('presetRating.error.hasLink')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'presetRating.post' }),
    ).toBeDisabled();

    fireEvent.change(words, { target: { value: '  Warm   and smooth ' } });
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'presetRating.post' }),
      );
    });
    expect(bridge.ratePreset).toHaveBeenCalledWith(
      'Nd7Kq2Lp',
      4,
      'Warm and smooth',
    );
  });

  it('shows nothing at all while the server has no ratings yet', async () => {
    bridge.fetchPresetRating.mockResolvedValue({
      ok: false,
      problem: 'unavailable',
    });
    Object.assign(window, { electron: { ipcRenderer: bridge } });
    const { container } = render(
      <PresetRatingPanel sharedId="Nd7Kq2Lp" name="Night drive" />,
    );
    await act(async () => undefined);
    expect(container).toBeEmptyDOMElement();
  });

  it('says the preset is no longer shared when the server has nothing to rate', async () => {
    bridge.fetchPresetRating.mockResolvedValue({
      ok: false,
      problem: 'missing',
    });
    Object.assign(window, { electron: { ipcRenderer: bridge } });
    render(<PresetRatingPanel sharedId="Nd7Kq2Lp" name="Night drive" />);
    await act(async () => undefined);
    expect(screen.getByText('presetRating.gone')).toBeInTheDocument();
  });
});
