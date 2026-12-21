/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { IGalleryScene } from '../../../common/plusGallery';
import type { ISubscriptionState } from '../../../common/subscription';
import AccountPlusCard from '../../../renderer/account/AccountPlusCard';
import GetPlusDialog from '../../../renderer/plus/GetPlusDialog';
import PlusGalleryHead from '../../../renderer/plus/PlusGalleryHead';
import PlusLapseCard from '../../../renderer/plus/PlusLapseCard';
import { closePlusSheet } from '../../../renderer/plus/plusSheet';
import PlusSheetHost from '../../../renderer/plus/PlusSheetHost';
import { SceneLockedVeil } from '../../../renderer/plus/SceneGet';
import SceneWays from '../../../renderer/plus/SceneWays';
import { resetPlusSubscriptionStore } from '../../../renderer/plus/plusSubscriptionStore';

// Every word shows as its key, so a test reads which line stands where.
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));
// The gallery's listing and pictures, which these places only show beside
// the offer: nothing here is about them.
jest.mock('../../../renderer/plus/galleryStore', () => ({
  useGalleryList: () => ({ list: { scenes: [] } }),
  useGalleryFinder: () => () => undefined,
}));
jest.mock('../../../renderer/plus/GalleryParts', () => ({
  ScenePicture: () => null,
}));
jest.mock('../../../renderer/plus/BuySceneDialog', () => () => null);

const plans: ISubscriptionState['plans'] = [
  { id: 'monthly', interval: 'month', priceCents: 799, currency: 'USD' },
  { id: 'yearly', interval: 'year', priceCents: 5999, currency: 'USD' },
];
const onSale: ISubscriptionState = {
  signedIn: true,
  plans,
  subscribed: false,
  manageable: false,
};
const confirming: ISubscriptionState = { ...onSale, confirming: true };
const member: ISubscriptionState = {
  signedIn: true,
  plans,
  subscribed: true,
  manageable: true,
  status: { plan: 'monthly', until: '2026-12-30T12:00:00Z', renewing: true },
};
const lapse: ISubscriptionState['lapse'] = {
  id: 'lapse-1',
  at: '2026-11-01T12:00:00Z',
  scenes: [{ lookId: 'member:a:b', names: { en: 'Aurora' } }],
};

const scene = { lookId: 'member:a:b', official: false } as IGalleryScene;

const WAITING = 'subscription.status.waiting';

let push: (next: ISubscriptionState) => void = () => {};
const getPlus = jest.fn(() => Promise.resolve('opened'));

const withPlus = (first: ISubscriptionState) => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getPlusState: () => Promise.resolve(first),
        onPlusChanged: (listener: (next: ISubscriptionState) => void) => {
          push = listener;
          return () => {};
        },
        onPlusReturned: () => () => {},
        getPlus,
      },
    },
  });
};

const settle = () => act(async () => {});
const change = (next: ISubscriptionState) =>
  act(() => {
    push(next);
  });

/** Every place in Scenes and the account panel that offers Get Plus. */
const everyOffer = () => (
  <>
    <PlusGalleryHead />
    <PlusLapseCard />
    <AccountPlusCard />
    <SceneWays
      scene={scene}
      name="Aurora"
      owned={false}
      keeps={false}
      primary={null}
      heart={null}
    />
    <SceneLockedVeil scene={scene} name="Aurora" tasted />
  </>
);

const getPlusButtons = () =>
  screen.queryAllByRole('button', { name: /^subscription\.get(Again)?$/ });

beforeEach(() => {
  closePlusSheet();
  resetPlusSubscriptionStore();
  getPlus.mockClear();
});

/**
 * Ivan, 2026-11-30, after a real purchase: "when waiting we need to display
 * that in all get plus so user dont attempt to purchase twice". Main says a
 * paid checkout is being confirmed (`confirming`); every place that offers
 * Plus says that instead, until main says the account has it.
 */
describe('a paid checkout being confirmed', () => {
  it('every Get Plus says the payment is being confirmed instead, and offers none', async () => {
    // The control: the same places offer Get Plus when nothing is pending.
    withPlus(onSale);
    const { unmount } = render(everyOffer());
    await settle();
    expect(getPlusButtons()).toHaveLength(4);
    expect(screen.queryByText(WAITING)).toBeNull();
    unmount();

    resetPlusSubscriptionStore();
    withPlus(confirming);
    render(everyOffer());
    await settle();
    expect(getPlusButtons()).toHaveLength(0);
    expect(screen.getAllByRole('status')).toHaveLength(4);
    expect(screen.getAllByText(WAITING)).toHaveLength(4);
    // Its price steps aside with it: nothing reads as an offer.
    expect(screen.queryByText(/subscription\.plan\.perMonth/)).toBeNull();
  });

  it('also where Plus ended, Get Plus again says it', async () => {
    withPlus({ ...confirming, lapse });
    render(everyOffer());
    await settle();
    expect(getPlusButtons()).toHaveLength(0);
    expect(screen.getByText('subscription.lapse.title')).toBeInTheDocument();
    const card = screen
      .getByText('subscription.lapse.title')
      .closest('section') as HTMLElement;
    expect(within(card).getByText(WAITING)).toBeInTheDocument();
    // Putting the offer away stays possible.
    expect(
      within(card).getByRole('button', { name: 'subscription.lapse.notNow' }),
    ).toBeInTheDocument();
  });

  it('every place moves on in the same frame Plus switches on, from main’s push', async () => {
    withPlus(confirming);
    render(everyOffer());
    await settle();
    expect(screen.getAllByText(WAITING)).toHaveLength(4);
    change(member);
    expect(screen.queryByText(WAITING)).toBeNull();
    expect(getPlusButtons()).toHaveLength(0);
    expect(screen.getByText('subscription.account.yours')).toBeInTheDocument();
  });

  it('the sheet says it too, offers no way to pay, and says Plus is on when it is', async () => {
    withPlus(confirming);
    render(<GetPlusDialog onClose={() => {}} />);
    await settle();
    expect(screen.getByText(WAITING)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: /subscription\.sheet\.(pay|again)/,
      }),
    ).toBeNull();
    screen.getAllByRole('radio').forEach((plan) => expect(plan).toBeDisabled());
    expect(getPlus).not.toHaveBeenCalled();

    change(member);
    expect(
      screen.getByText('subscription.sheet.done.title'),
    ).toBeInTheDocument();
  });

  it('a sheet opened from the gallery stays open when the paid return lands, and stops offering payment', async () => {
    withPlus(onSale);
    render(
      <>
        <PlusGalleryHead />
        <PlusSheetHost />
      </>,
    );
    await settle();
    await userEvent.click(
      screen.getByRole('button', { name: 'subscription.get' }),
    );
    const pay = screen.getByRole('button', {
      name: /subscription\.sheet\.pay/,
    });
    expect(pay).toBeInTheDocument();

    change(confirming);
    expect(
      screen.getByRole('heading', { name: 'subscription.sheet.heading' }),
    ).toBeInTheDocument();
    expect(pay).not.toBeInTheDocument();
    // The head and the sheet both say it.
    expect(screen.getAllByText(WAITING)).toHaveLength(2);
  });
});
