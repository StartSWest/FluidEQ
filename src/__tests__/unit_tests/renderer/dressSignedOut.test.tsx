/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { subscribeAccountPanelRequests } from 'renderer/account/accountPanel';
import { resetAccountStore } from 'renderer/account/accountStore';
import DressKey from 'renderer/dress/DressKey';
import DressPanel, { DressHead } from 'renderer/dress/DressPanel';
import DressStage from 'renderer/dress/DressStage';
import { useDressView } from 'renderer/dress/dressView';
import { closeDressHere } from 'renderer/dress/windowNow';
import { resetPlusSubscriptionStore } from 'renderer/plus/plusSubscriptionStore';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * "Dress your FluidEQ" with nobody signed in (Ivan, 2026-12-26: "I dont want
 * them to access server without an account just put some captures"): their own
 * window with a theme coming across it, the looks that come with the app, and
 * the free account at the end of every way on. The Store is asked for nothing.
 */

const PICTURE = {
  picture: 'data:image/jpeg;base64,YQ==',
  width: 1240,
  height: 800,
};
/** Everything of main's that a look, a scene or the Store is asked for with. */
const STORE = [
  'getLookStore',
  'lookStorePreview',
  'lookStoreFetch',
  'getLookStoreDevices',
  'listGallery',
  'galleryPicture',
  'getGalleryScene',
  'noteStoreStep',
  'buyLook',
] as const;
const asked: string[] = [];
const bridge: Record<string, unknown> = {};
const realFetch = window.fetch;
const fetchNow = jest.fn();
const accountAsked = jest.fn();
let stop: () => void;

function Window() {
  const view = useDressView();
  return (
    <>
      <DressKey />
      {view && <DressHead view={view} />}
      <DressPanel isShown />
      <DressStage />
    </>
  );
}

const tiles = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.classList.contains('dress-tile'));
const title = () =>
  within(screen.getByRole('figure')).getByRole('heading').textContent;

beforeEach(async () => {
  jest.clearAllMocks();
  // jsdom draws no picture, so none is ever decoded here.
  HTMLImageElement.prototype.decode = () => Promise.reject(new Error('jsdom'));
  asked.length = 0;
  Object.assign(bridge, {
    getAccountState: () => Promise.resolve({ status: 'signed-out' }),
    getPlusState: () =>
      Promise.resolve({
        signedIn: false,
        plans: [
          {
            id: 'monthly',
            interval: 'month',
            priceCents: 799,
            currency: 'USD',
          },
        ],
        subscribed: false,
        manageable: false,
      }),
    getPlusTrialState: () =>
      Promise.resolve({ signedIn: false, offerable: false, days: 7 }),
    weekWindowNow: () => Promise.resolve(PICTURE),
  });
  // Whatever else is asked of main is written down: a call nobody thought of
  // here is caught by its name as much as the Store's own.
  const ipcRenderer = new Proxy(bridge, {
    get: (known, name: string) =>
      name in known
        ? known[name]
        : (...rest: unknown[]) => {
            asked.push(name);
            return name.startsWith('on') && typeof rest[0] === 'function'
              ? () => undefined
              : Promise.resolve(undefined);
          },
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer },
  });
  window.fetch = fetchNow;
  stop = subscribeAccountPanelRequests(accountAsked);
  await act(async () => {
    render(
      <I18nProvider>
        <Window />
      </I18nProvider>,
    );
  });
  await userEvent.click(
    screen.getByRole('button', { name: /Dress your FluidEQ/ }),
  );
});

afterEach(() => {
  stop();
  act(() => closeDressHere());
  cleanup();
  window.fetch = realFetch;
  resetAccountStore();
  resetPlusSubscriptionStore();
  resetPlusTrialStore();
});

it('opens on their own window, with the first theme coming across it', () => {
  expect(title()).toBe('This is Jukebox');
  expect(screen.getByAltText('Yours now')).toHaveAttribute(
    'src',
    PICTURE.picture,
  );
  expect(
    screen.getByRole('slider', { name: 'Compare the window now with yours' }),
  ).toHaveValue('0');
});

it('says there are many themes and new ones every week, and never how many', () => {
  expect(
    screen.getByText('There are many themes, and new ones every week.'),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('region', { name: 'Dress your FluidEQ' }),
  ).not.toHaveTextContent(/\d/);
});

it('asks the Store, the gallery and the network for nothing, whatever is pressed', async () => {
  await userEvent.click(tiles()[1]);
  await userEvent.click(tiles()[8]);
  await userEvent.click(screen.getByRole('button', { name: /^Next: / }));
  fireEvent.keyDown(window, { key: 'ArrowLeft' });
  fireEvent.keyDown(window, { key: 'Escape' });
  await userEvent.click(tiles()[0]);
  STORE.forEach((name) => expect(asked).not.toContain(name));
  expect(asked.filter((name) => /store|gallery|look/i.test(name))).toEqual([]);
  expect(fetchNow).not.toHaveBeenCalled();
});

it('control: a call of the Store is written down when there is one', async () => {
  const main = window.electron?.ipcRenderer;
  await main?.getLookStore?.([], false);
  expect(asked).toContain('getLookStore');
});

it('goes round the themes with the arrows, and from the last to the first', async () => {
  await userEvent.click(
    screen.getByRole('button', { name: 'Previous: Spring garden' }),
  );
  expect(title()).toBe('This is Spring garden');
  await userEvent.click(screen.getByRole('button', { name: 'Next: Jukebox' }));
  expect(title()).toBe('This is Jukebox');
  // The panel goes along: the one on view is the one marked.
  expect(tiles()[0]).toHaveAttribute('aria-pressed', 'true');
});

it('turns with the arrow keys, but not under a control that has its own', () => {
  fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(title()).toBe('This is Gingerbread house');
  fireEvent.keyDown(
    screen.getByRole('slider', { name: 'Compare the window now with yours' }),
    { key: 'ArrowRight' },
  );
  expect(title()).toBe('This is Gingerbread house');
});

it('shows a piece where it is worn, and what it is in words', async () => {
  const knob = tiles().find((tile) =>
    tile.classList.contains('dress-tile--knob'),
  );
  expect(knob).toHaveTextContent('Gingerbread houseKnob');
  await userEvent.click(knob as HTMLElement);
  expect(title()).toBe('This is Gingerbread house');
  expect(screen.getByRole('figure')).toHaveTextContent('Knob');
  // No line: there is one window here, and the piece is on it.
  expect(screen.queryByRole('slider')).toBeNull();
});

it('puts the picture away on Escape and leaves the panel', () => {
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('figure')).toBeNull();
  expect(tiles().length).toBeGreaterThan(6);
});

it('leads every way on to the free account, which costs nothing', async () => {
  expect(
    screen.getByText('No card, and nothing is charged when it ends.'),
  ).toBeVisible();
  const ways = [
    screen.getByRole('button', { name: 'Create your free account' }),
    screen.getByRole('button', { name: 'See all: Knobs' }),
    screen.getByRole('button', { name: /^Many more with your free account/ }),
  ];
  for (let at = 0; at < ways.length; at += 1) {
    // One press after another: each is its own way there.
    // eslint-disable-next-line no-await-in-loop
    await userEvent.click(ways[at]);
  }
  expect(accountAsked.mock.calls).toEqual([['signUp'], ['signUp'], ['signUp']]);
});
