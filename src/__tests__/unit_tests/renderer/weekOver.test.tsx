/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import { PLUS_TERMS_VERSION } from 'common/plusTerms';
import DressPanel, { DressHead } from 'renderer/dress/DressPanel';
import DressStage from 'renderer/dress/DressStage';
import { useDressView } from 'renderer/dress/dressView';
import { dropWeek, loadWeek } from 'renderer/dress/weekStore';
import { readWeekOutfit, writeWeekOutfit } from 'renderer/dress/weekOutfit';
import WeekOver from 'renderer/dress/WeekOver';
import { closeDressHere, openDressHere } from 'renderer/dress/windowNow';
import { noteWeekTheme, themesOfWeek } from 'renderer/dress/weekThemes';
import PlusTrialEndedCard from 'renderer/plus/PlusTrialEndedCard';
import { resetPlusSubscriptionStore } from 'renderer/plus/plusSubscriptionStore';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The free week has ended, and the app asks whether to go on (Ivan,
 * 2026-12-21), where the window was dressed: in the panel, with the two
 * windows beside it. Once, never beside the Scenes page's own card, never to
 * somebody with Plus.
 */

const ACCOUNT = '11111111-2222-4333-8444-555555555555';
const ENDED = '2026-12-20T12:00:00.000Z';
const FREE: ISubscriptionState = {
  signedIn: true,
  plans: [
    { id: 'monthly', interval: 'month', priceCents: 799, currency: 'USD' },
  ],
  subscribed: false,
  manageable: false,
};
const trialEnded = (answered = false): ITrialState => ({
  signedIn: true,
  offerable: false,
  days: 7,
  ended: { endsAt: ENDED, answered },
});
jest.mock('renderer/account/accountStore', () => ({
  ...jest.requireActual('renderer/account/accountStore'),
  useAccount: () => ({
    status: 'signed-in',
    identity: { id: '11111111-2222-4333-8444-555555555555' },
  }),
}));
jest.mock('renderer/plus/galleryStore', () => ({
  ...jest.requireActual('renderer/plus/galleryStore'),
  useGalleryList: () => ({ list: { scenes: [] } }),
}));

const PICTURE = {
  picture: 'data:image/jpeg;base64,YQ==',
  width: 16,
  height: 10,
};

let plusChanged: (state: ISubscriptionState) => void = () => undefined;
const bridge = {
  getPlusState: jest.fn(),
  onPlusChanged: (listener: (state: ISubscriptionState) => void) => {
    plusChanged = listener;
    return () => undefined;
  },
  getPlusTrialState: jest.fn(),
  reportPlusTrialExit: jest.fn(),
  dismissPlusTrial: jest.fn(),
  getPlus: jest.fn(),
  readWeekWindow: jest.fn(),
  weekWindowNow: jest.fn(),
  dropWeekWindow: jest.fn(),
};

function Window({ onScenes }: { onScenes: boolean }) {
  const view = useDressView();
  return (
    <I18nProvider>
      {onScenes && <PlusTrialEndedCard />}
      <WeekOver />
      {view && <DressHead view={view} />}
      <DressPanel isShown />
      <DressStage />
    </I18nProvider>
  );
}

const open = async ({
  plus = FREE,
  trial = trialEnded(),
  onScenes = false,
  dressed = true,
}: {
  plus?: ISubscriptionState;
  trial?: ITrialState;
  onScenes?: boolean;
  dressed?: boolean;
} = {}) => {
  bridge.getPlusState.mockResolvedValue(plus);
  bridge.getPlusTrialState.mockResolvedValue(trial);
  bridge.readWeekWindow.mockResolvedValue(dressed ? PICTURE : false);
  if (dressed) {
    writeWeekOutfit({
      account: ACCOUNT,
      endsAt: ENDED,
      worn: {
        theme: 'cathedral',
        rack: undefined,
        graph: 'store-look:cathedral',
        wave: undefined,
        meter: undefined,
        slider: 'pack:cathedral',
        knob: 'classic',
      },
    });
  }
  await act(async () => {
    await loadWeek(ACCOUNT);
    render(<Window onScenes={onScenes} />);
  });
};

const question = () =>
  screen.queryByRole('heading', { name: 'Do you want to keep your window?' });

beforeEach(() => {
  jest.clearAllMocks();
  HTMLImageElement.prototype.decode = () => Promise.reject(new Error('jsdom'));
  window.localStorage.clear();
  bridge.reportPlusTrialExit.mockResolvedValue(true);
  bridge.dismissPlusTrial.mockResolvedValue(undefined);
  bridge.dropWeekWindow.mockResolvedValue(undefined);
  bridge.weekWindowNow.mockResolvedValue(PICTURE);
  bridge.getPlus.mockResolvedValue('opened');
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
});

afterEach(() => {
  act(() => {
    closeDressHere();
    dropWeek();
  });
  cleanup();
  resetPlusTrialStore();
  resetPlusSubscriptionStore();
});

describe('the free week ended', () => {
  it('asks beside the window they dressed, and the line between the two moves', async () => {
    await open();
    expect(question()).toBeVisible();
    expect(screen.getByAltText('Yours')).toBeVisible();
    expect(screen.getByAltText('Now')).toBeVisible();
    expect(
      screen.getByRole('slider', { name: 'Compare the window now with yours' }),
    ).toHaveValue('44');
    // Their own two windows: nothing to turn to, and nothing else to be bought.
    expect(screen.queryByRole('button', { name: /^Next: / })).toBeNull();
    expect(screen.queryByRole('button', { name: /Just this one/ })).toBeNull();
  });

  it('shows the themes they wore, once they wore more than one', async () => {
    noteWeekTheme(ACCOUNT, ENDED, 'jukebox');
    noteWeekTheme(ACCOUNT, ENDED, 'cathedral');
    noteWeekTheme(ACCOUNT, ENDED, 'jukebox');
    await open();
    expect(themesOfWeek(ACCOUNT)).toEqual(['jukebox', 'cathedral']);
    const shelf = screen
      .getByText('What you wore this week')
      .closest('section');
    expect(shelf).toHaveTextContent('JukeboxCathedral');
  });

  it('says it has ended where no window was kept', async () => {
    await open({ dressed: false });
    expect(
      screen.getByRole('heading', { name: 'Your free week has ended' }),
    ).toBeVisible();
    expect(screen.queryByAltText('Yours')).toBeNull();
  });

  it('pays on yes, says where it was pressed, and keeps the window to put back', async () => {
    await open();
    await userEvent.click(
      screen.getByRole('button', { name: 'Yes, I want my window' }),
    );
    expect(bridge.getPlus).toHaveBeenCalledWith(
      'monthly',
      'en',
      PLUS_TERMS_VERSION,
      { place: 'trial-ended-notice' },
    );
    expect(readWeekOutfit(ACCOUNT)?.isWanted).toBe(true);
    act(() => plusChanged({ ...FREE, subscribed: true }));
    expect(screen.getByRole('heading', { name: 'Plus is on' })).toBeVisible();
    expect(
      screen.getByText('Your window is back, just as you left it.'),
    ).toBeVisible();
  });

  it('asks why on no, and is put away for good after it', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'No, thanks' }));
    expect(bridge.dismissPlusTrial).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'The price' }));
    expect(bridge.reportPlusTrialExit).toHaveBeenCalledWith('price');
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(bridge.dismissPlusTrial).toHaveBeenCalledWith('ended');
    expect(question()).toBeNull();
    // The window is still theirs to come back for.
    expect(readWeekOutfit(ACCOUNT)).toBeDefined();
  });

  it('asks why once on the way out, and closes on the second press', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('button', { name: 'The price' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(bridge.dismissPlusTrial).toHaveBeenCalledWith('ended');
    expect(screen.queryByRole('region', { name: /Dress your/ })).toBeNull();
  });

  it('goes back to the question from it', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'No, thanks' }));
    expect(question()).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Back to Plus' }));
    expect(question()).toBeVisible();
  });

  it('is not back by itself once answered, and is when asked for', async () => {
    await open({ trial: trialEnded(true) });
    expect(question()).toBeNull();
    await act(async () => openDressHere());
    expect(question()).toBeVisible();
  });

  it('stands down for the card on the Scenes page', async () => {
    await open({ onScenes: true });
    expect(question()).toBeNull();
  });

  it.each([
    ['has Plus', { subscribed: true }],
    ['is suspended', { suspended: true as const }],
    ['has just paid', { confirming: true as const }],
  ])('asks nothing of an account that %s', async (_said, more) => {
    await open({ plus: { ...FREE, ...more } });
    expect(screen.queryByRole('region', { name: /Dress your/ })).toBeNull();
  });
});
