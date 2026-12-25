/**
 * @jest-environment jsdom
 *
 * A look's page: under its name, what the look changes, or a theme's own line;
 * its pictures, a control's two as the window's two sides, named, the one on
 * the stage pressed; the picture of this window's
 * side shown first, and a picture of the other side standing on that side's
 * ground.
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
import en from 'common/i18n/en';
import type { ILookListing, ILookPreviewRef } from 'common/lookStore';
import LookPage from 'renderer/store/LookPage';
import { firstForSide, groundClass } from 'renderer/store/LookSides';
import THEME_LINE from 'renderer/store/themeLines';
import { setLightWindow } from 'renderer/utils/windowSide';

jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual<object>('renderer/store/lookStoreState'),
  useLookStore: () => ({
    listing: [],
    packs: [],
    newer: [],
    plusMember: false,
    loaded: true,
  }),
}));

const preview = (
  sha12: string,
  side?: ILookPreviewRef['side'],
): ILookPreviewRef => ({ sha12, width: 640, height: 400, side });

const DARK = preview('aaaaaaaaaaaa', 'dark');
const LIGHT = preview('bbbbbbbbbbbb', 'light');

const look = (
  kind: ILookListing['kind'],
  previews: ILookPreviewRef[],
): ILookListing => ({
  id: `${kind}-a`,
  kind,
  version: 1,
  price: 3,
  names: { en: 'Alu' },
  previews,
  parts: [kind === 'knob' ? 'knob' : 'slider'],
  owned: false,
  onSale: true,
});

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore: jest.fn(),
        onLookStoreChanged: jest.fn(),
        lookStorePreview: jest.fn(async () => null),
      },
    },
  });
});

afterEach(() => {
  cleanup();
  act(() => setLightWindow(false));
});

const tiles = () =>
  [...document.querySelectorAll<HTMLElement>('.look-sides__tile')].map(
    (tile) =>
      `${tile.getAttribute('aria-label')}${tile.getAttribute('aria-pressed') === 'true' ? ' (shown)' : ''}`,
  );
const stage = () => document.querySelector('.look-page__picture');

describe('where a look is first shown, and on what ground', () => {
  it("shows first the picture of this window's side, or the first for both", () => {
    expect(firstForSide([DARK, LIGHT], 'light')).toBe(1);
    expect(firstForSide([DARK, LIGHT], 'dark')).toBe(0);
    expect(firstForSide([LIGHT, DARK], 'dark')).toBe(1);
    expect(firstForSide([preview('c'), preview('d')], 'light')).toBe(0);
    // Only the other side drawn: that one, not nothing.
    expect(firstForSide([DARK], 'light')).toBe(0);
  });

  it("stands a picture of the other side on that side's ground, its own on none", () => {
    expect(groundClass(LIGHT, 'dark')).toBe(' is-ground-light');
    expect(groundClass(DARK, 'light')).toBe(' is-ground-dark');
    expect(groundClass(DARK, 'dark')).toBe('');
    expect(groundClass(preview('c'), 'light')).toBe('');
    expect(groundClass(undefined, 'light')).toBe('');
  });
});

describe("a look's page", () => {
  it('says what the look changes under its name', () => {
    render(
      <LookPage
        look={look('knob', [DARK])}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    expect(document.querySelector('.look-page__what')).toHaveTextContent(
      en['lookStore.page.what.knob'],
    );
  });

  it("says a theme's own line, and what every theme is for one without", () => {
    const theme = look('theme', [preview('cccccccccccc')]);
    const page = render(
      <LookPage
        look={{ ...theme, id: 'tatami-room' }}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    expect(document.querySelector('.look-page__what')).toHaveTextContent(
      en['themeLine.tatami-room'],
    );
    page.unmount();
    render(<LookPage look={theme} onBack={jest.fn()} onOpen={jest.fn()} />);
    expect(document.querySelector('.look-page__what')).toHaveTextContent(
      en['lookStore.page.what.theme'],
    );
  });

  it('has every line the words have, and no line without its words', () => {
    const said = Object.keys(en).filter((key) => key.startsWith('themeLine.'));
    expect(said.length).toBeGreaterThan(0);
    expect(Object.values(THEME_LINE).sort()).toEqual(said.sort());
    Object.entries(THEME_LINE).forEach(([id, key]) =>
      expect(key).toBe(`themeLine.${id}`),
    );
  });

  it("stands a theme's keys and its place in the show in one row", () => {
    render(
      <LookPage
        look={{ ...look('theme', [DARK]), owned: true }}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    const row = document.querySelector<HTMLElement>('.look-page__actions');
    expect(
      within(row as HTMLElement).getByRole('button', { name: /show/i }),
    ).toBeInTheDocument();
    // Theirs already: nothing is said of when it would come.
    expect(document.querySelector('.look-page__about')).toBeNull();
  });

  it("names a control's pictures as the window's sides, this window's shown", () => {
    render(
      <LookPage
        look={look('slider', [DARK, LIGHT])}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    expect(
      screen.getByRole('group', { name: en['lookStore.page.sides'] }),
    ).toBeInTheDocument();
    expect(tiles()).toEqual([
      `${en['lookStore.page.side.dark']} (shown)`,
      en['lookStore.page.side.light'],
    ]);
    expect(stage()).not.toHaveClass('is-ground-light');

    // The light side pressed: on the stage, on a light window's ground.
    fireEvent.click(
      screen.getByRole('button', { name: en['lookStore.page.side.light'] }),
    );
    expect(tiles()).toEqual([
      en['lookStore.page.side.dark'],
      `${en['lookStore.page.side.light']} (shown)`,
    ]);
    expect(stage()).toHaveClass('is-ground-light');
  });

  it('opens on the light side on a light window, the dark one on its ground', () => {
    act(() => setLightWindow(true));
    render(
      <LookPage
        look={look('knob', [DARK, LIGHT])}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    expect(tiles()).toEqual([
      en['lookStore.page.side.dark'],
      `${en['lookStore.page.side.light']} (shown)`,
    ]);
    expect(stage()).not.toHaveClass('is-ground-dark');
    expect(
      document.querySelector('.look-sides__tile.is-ground-dark'),
    ).toHaveAccessibleName(en['lookStore.page.side.dark']);
  });

  it("numbers a theme's pictures, and shows no row for one picture", () => {
    const pictures = [preview('cccccccccccc'), preview('dddddddddddd')];
    const page = render(
      <LookPage
        look={look('theme', pictures)}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    expect(
      screen.getByRole('group', { name: en['lookStore.page.pictures'] }),
    ).toBeInTheDocument();
    expect(tiles()).toEqual(['Picture 1 of 2 (shown)', 'Picture 2 of 2']);
    page.unmount();

    render(
      <LookPage
        look={look('theme', [pictures[0]])}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    expect(document.querySelector('.look-sides')).toBeNull();
    expect(stage()).not.toBeNull();
  });
});
