/**
 * @jest-environment jsdom
 *
 * Somebody signs in with the Store open (Ivan, 2026-12-16: "urgen bug when
 * new users enters there is bad filter that doent show all things ... it was
 * becasue they were loading"). Main pushes "nothing known yet" for the new
 * account, and that was drawn as an empty Store: every shelf said the looks
 * were on their way. The shelf now loads, in cards the shape of the ones that
 * come, and asks for itself, so the looks arrive even if main's own answer
 * never does.
 */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import en from 'common/i18n/en';
import type {
  ILookListing,
  ILookStore,
  TLookStoreOutcome,
} from 'common/lookStore';

const knob: ILookListing = {
  id: 'knob-test-brass',
  kind: 'knob',
  version: 1,
  price: 3,
  names: { en: 'Brass' },
  previews: [],
  parts: ['knob'],
  owned: false,
  onSale: true,
};

const answer = (listing: ILookListing[]): TLookStoreOutcome => ({
  ok: true,
  store: { listing, packs: [], newer: [], plusMember: false },
});

const getLookStore = jest.fn<Promise<TLookStoreOutcome>, []>();
let push: ((store: ILookStore | null) => void) | undefined;
// Imported once the bridge stands, as the preload's does in the window: the
// worn-look drawers start listening to the Store as their modules load.
let StoreLooks: typeof import('renderer/store/StoreLooks').default;

beforeAll(async () => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        onLookStoreChanged: (listener: (store: ILookStore | null) => void) => {
          push = listener;
          return () => undefined;
        },
        getLookPreview: jest.fn(async () => null),
      },
    },
  });
  ({ default: StoreLooks } = await import('renderer/store/StoreLooks'));
});

afterEach(cleanup);

it('loads, and never reads as empty, while a new account’s looks are on their way', async () => {
  // The account before: its knob is listed.
  getLookStore.mockResolvedValue(answer([knob]));
  render(<StoreLooks place="knobs" />);
  expect(
    (await screen.findAllByRole('button', { name: /Brass/ })).length,
  ).toBeGreaterThan(0);

  // Another account signs in: main knows nothing for it yet. The window's
  // own question is held, so the Store stays loading for as long as it is.
  let answerNow: (outcome: TLookStoreOutcome) => void = () => undefined;
  getLookStore.mockImplementation(
    () =>
      new Promise((resolve) => {
        answerNow = resolve;
      }),
  );
  const asked = getLookStore.mock.calls.length;
  act(() => push?.(null));
  expect(
    screen.getByRole('status', { name: en['store.loading'] }),
  ).toBeVisible();
  expect(
    screen.queryByText(en['lookStore.coming.title']),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Brass/ })).toBeNull();
  // The window asked for itself.
  expect(getLookStore.mock.calls.length).toBe(asked + 1);

  // The answer comes: the new account's looks, no loading left.
  await act(async () => {
    answerNow(answer([knob]));
  });
  expect(
    (await screen.findAllByRole('button', { name: /Brass/ })).length,
  ).toBeGreaterThan(0);
  expect(
    screen.queryByRole('status', { name: en['store.loading'] }),
  ).toBeNull();
});

it('still says the looks are coming when the server really has none (the control)', async () => {
  getLookStore.mockReset();
  getLookStore.mockResolvedValue(answer([]));
  render(<StoreLooks place="sliders" />);
  expect(
    await screen.findByText(en['lookStore.coming.title']),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('status', { name: en['store.loading'] }),
  ).toBeNull();
});
