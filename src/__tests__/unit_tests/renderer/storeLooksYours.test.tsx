/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Yours lists what the account owns, bought with credits or given, and never
 * what it wears only through Plus (Ivan, 2026-12-17: "for users that have
 * Plus, yours is only the ones they purchased via coins"). The kind's own
 * shelf still lists both for a member: the control. It holds the scenes the
 * account bought too, never the ones it made ("no se muestran esas escenas
 * que él mismo ha creado"), a section per kind with how many, and a choice of
 * kind left of its search ("Add the filters on top to the left of the search
 * bar, and then group them in the list also").
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import type { ILookListing, TLookStoreOutcome } from 'common/lookStore';
import { memberLookId } from 'common/memberScenes';
import { premiumLookId } from 'common/scenePacks';
import StoreLooks, { type TStoreLookPlace } from 'renderer/store/StoreLooks';
import { refreshLookStore } from 'renderer/store/lookStoreState';
import { I18nProvider } from 'renderer/utils/I18nContext';
import type { IUsableMemberScene } from 'renderer/utils/memberScenes';
import type { IUsableScene } from 'renderer/utils/scenePacks';

const DAY = 24 * 60 * 60 * 1000;

const look = (id: string, name: string, owned: boolean): ILookListing => ({
  id,
  kind: 'knob',
  version: 1,
  price: 3,
  names: { en: name },
  previews: [],
  parts: ['knob'],
  owned,
  onSale: true,
  soldSince: Date.now() - 40 * DAY,
  // In Plus since yesterday: a member may wear it without buying it.
  plusFrom: Date.now() - DAY,
});

const LISTING = [
  look('knob-bought', 'Bought knob', true),
  look('knob-in-plus', 'Plus knob', false),
];

// The scenes on this computer: FluidEQ's Ember, bought; its Aurora, worn
// through Plus only; a member's Reef, bought; and the account's own scene.
const official = (id: string, en: string): IUsableScene => ({
  id,
  version: 1,
  lookId: premiumLookId(id),
  names: { en },
  swatch: [],
});
const member = (
  authorId: string,
  packId: string,
  en: string,
): IUsableMemberScene => ({
  kind: 'member',
  lookId: memberLookId(authorId, packId),
  authorId,
  packId,
  version: 1,
  names: { en },
  swatch: [],
  own: false,
});
const OFFICIAL = [official('ember', 'Ember'), official('aurora', 'Aurora')];
// The account's own twice: got from the gallery under its id, and its Studio
// work added on this computer (`own`).
const MEMBERS = [
  member('someone', 'reef', 'Reef'),
  member('me', 'mine', 'My own scene'),
  { ...member('me', 'bench', 'My Studio scene'), own: true },
];
const store = {
  owner: 'me',
  loading: false,
  store: {
    balance: 0,
    starterClaimed: true,
    // The account's own listed too, as the server never lists it: Yours
    // leaves it out all the same.
    owned: [premiumLookId('ember'), ...MEMBERS.map(({ lookId }) => lookId)],
    packs: [],
  },
};

jest.mock('renderer/plus/sceneStore', () => ({
  ...jest.requireActual('renderer/plus/sceneStore'),
  useSceneStore: () => store,
}));
jest.mock('renderer/utils/scenePacks', () => ({
  ...jest.requireActual('renderer/utils/scenePacks'),
  useUsableScenes: () => OFFICIAL,
}));
jest.mock('renderer/utils/memberScenes', () => ({
  ...jest.requireActual('renderer/utils/memberScenes'),
  useUsableMemberScenes: () => MEMBERS,
}));
// A scene's picture asks main for its frame; the cards here need only its place.
jest.mock('renderer/plus/GalleryParts', () => ({
  ...jest.requireActual('renderer/plus/GalleryParts'),
  ScenePicture: () => null,
}));

const getLookStore = jest.fn<Promise<TLookStoreOutcome>, []>();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        onLookStoreChanged: jest.fn(),
        lookStorePreview: jest.fn(async () => null),
      },
    },
  });
});

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

const show = async (place: TStoreLookPlace) => {
  getLookStore.mockResolvedValue({
    ok: true,
    store: { listing: LISTING, packs: [], newer: [], plusMember: true },
  });
  await act(() => refreshLookStore());
  render(
    <I18nProvider>
      <StoreLooks place={place} />
    </I18nProvider>,
  );
  await act(async () => undefined);
};

const NAMES = [
  'Bought knob',
  'Plus knob',
  'Ember',
  'Aurora',
  'Reef',
  'My own scene',
  'My Studio scene',
];
const shown = () => {
  const cards = document.querySelector('.look-store')?.textContent ?? '';
  return NAMES.filter((name) => cards.includes(name));
};
/** Each section's title and how many it holds. */
const sections = () =>
  [...document.querySelectorAll('.yours-section')].map(
    (section) =>
      `${section.querySelector('.look-row__title')?.textContent}:${section.querySelector('.look-row__count')?.textContent}`,
  );

describe('Yours for a Plus member', () => {
  it('lists what the account bought, never what it wears through Plus', async () => {
    await show('yours');
    expect(shown()).toEqual(['Bought knob', 'Ember', 'Reef']);
  });

  it('the control: the knobs shelf lists both for a member', async () => {
    await show('knobs');
    expect(shown()).toEqual(['Bought knob', 'Plus knob']);
  });

  it('files them by kind, each section with how many it holds', async () => {
    await show('yours');
    expect(sections()).toEqual(['Knobs:1', 'Scenes:2']);
  });

  it('shows one kind at a time from the choice left of its search', async () => {
    await show('yours');
    const kinds = screen.getByRole('group', { name: 'Kinds' });
    expect(
      within(kinds)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['All', 'Knobs', 'Scenes']);
    fireEvent.click(within(kinds).getByRole('button', { name: 'Scenes' }));
    expect(sections()).toEqual(['Scenes:2']);
    expect(shown()).toEqual(['Ember', 'Reef']);
    fireEvent.click(within(kinds).getByRole('button', { name: 'All' }));
    expect(sections()).toEqual(['Knobs:1', 'Scenes:2']);
  });

  it('searches every section, and a section with nothing found goes', async () => {
    await show('yours');
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'reef' },
    });
    expect(sections()).toEqual(['Scenes:1']);
    expect(shown()).toEqual(['Reef']);
  });
});
