/**
 * @jest-environment jsdom
 *
 * A DSP skin's filters go by one by one on its page (Ivan, 2026-12-25), a
 * theme's page opens the pieces of it sold alone, and a piece's page its theme.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import en from 'common/i18n/en';
import { parseLookListing, type ILookListing } from 'common/lookStore';
import LookCard from 'renderer/store/LookCard';
import LookPage from 'renderer/store/LookPage';

let mockListing: ILookListing[] = [];
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual<object>('renderer/store/lookStoreState'),
  useLookStore: () => ({
    listing: mockListing,
    packs: [],
    newer: [],
    plusMember: false,
    loaded: true,
  }),
}));

/** The account's own look, its file and drawings on this computer. */
const mockWear = jest.fn();
jest.mock('renderer/store/lookWear', () => ({
  ...jest.requireActual<object>('renderer/store/lookWear'),
  useLookWear: () => ({ state: 'ready', wear: mockWear, wearHere: mockWear }),
}));

const look = (
  id: string,
  kind: string,
  parts: string[],
  pictures: number,
): ILookListing =>
  parseLookListing([
    {
      id,
      kind,
      version: 1,
      price: 1,
      names: { en: id },
      previews: Array.from({ length: pictures }, (_unused, at) => ({
        sha12: `${id.length % 10}${at}`.padEnd(12, 'a'),
        width: 1800,
        height: 1394,
      })),
      parts,
      owned: false,
      onSale: true,
    },
  ])[0];

const SKIN = look('skin-boombox', 'rack', ['rack'], 6);
const THEME = look('boombox', 'theme', ['colours', 'slider', 'meter'], 2);
const SLIDER = look('slider-boombox', 'slider', ['slider'], 1);
const OLD_SLIDER = look('handle-arcade', 'slider', ['slider'], 1);

/** The pictures the server has given so far, by their first letters. */
const given = jest.fn(
  async (_pack: string, _sha12: string): Promise<string | null> => 'blob:a',
);

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore: jest.fn(),
        onLookStoreChanged: jest.fn(),
        lookStorePreview: given,
      },
    },
  });
});

const open = async (page: ILookListing) => {
  const onOpen = jest.fn();
  await act(async () => {
    render(<LookPage look={page} onBack={jest.fn()} onOpen={onOpen} />);
  });
  return onOpen;
};
const name = () => document.querySelector('.skin-reel__name')?.textContent;
const fill = () => document.querySelector('.skin-reel__wait');
const filled = async () => {
  const line = fill();
  if (!line) {
    throw new Error('no line is filling');
  }
  await act(async () => {
    fireEvent.animationEnd(line);
  });
};

describe("a DSP skin's page", () => {
  it('goes to the next filter as the line fills, and round to the first', async () => {
    await open(SKIN);
    expect(name()).toBe(en['dsp.eq.title']);
    await filled();
    expect(name()).toBe(en['dsp.knobEq.title']);
    fireEvent.click(screen.getByLabelText(en['lookStore.parade.previous']));
    fireEvent.click(screen.getByLabelText(en['lookStore.parade.previous']));
    expect(name()).toBe(en['mic.stage.reverb']);
    await filled();
    expect(name()).toBe(en['dsp.eq.title']);
  });

  it('has a named picture for each filter, and goes to the one pressed', async () => {
    await open(SKIN);
    const tiles = document.querySelectorAll('.look-sides__tile');
    expect(tiles).toHaveLength(23);
    fireEvent.click(
      screen.getByRole('button', { name: en['gaming.stage.footsteps'] }),
    );
    expect(name()).toBe(en['gaming.stage.footsteps']);
  });

  it('is put on from the filter in the photo', async () => {
    await open({ ...SKIN, owned: true });
    await filled();
    fireEvent.click(
      screen.getByRole('button', { name: en['lookStore.page.wear'] }),
    );
    expect(mockWear).toHaveBeenLastCalledWith('knob-eq');
  });

  it('is put on from its card on the filter going by there', async () => {
    await act(async () => {
      render(<LookCard look={{ ...SKIN, owned: true }} onOpen={jest.fn()} />);
    });
    const card = document.querySelector('.look-card');
    const foot = document.querySelector('.look-card__foot');
    if (!card || !foot) {
      throw new Error('no card');
    }
    const wear = screen.getByRole('button', {
      name: en['lookStore.card.wear'].replace('{name}', SKIN.id),
    });
    fireEvent.click(wear);
    expect(mockWear).toHaveBeenLastCalledWith('eq');
    await act(async () => {
      fireEvent.pointerEnter(card);
    });
    await filled();
    fireEvent.pointerEnter(foot);
    expect(document.querySelector('.skin-reel')).toHaveClass('is-held');
    fireEvent.click(wear);
    expect(mockWear).toHaveBeenLastCalledWith('knob-eq');
  });

  it('waits while the photos are pointed at, on the page or in the row, and while the keys are', async () => {
    await open(SKIN);
    const reel = document.querySelector('.skin-reel');
    const row = document.querySelector('.look-sides');
    const keys = document.querySelector('.look-page__deal');
    [reel, row, keys].forEach((place) => {
      if (!place) {
        throw new Error('the page has no such place');
      }
      expect(reel).not.toHaveClass('is-held');
      fireEvent.pointerEnter(place);
      expect(reel).toHaveClass('is-held');
      fireEvent.pointerLeave(place);
    });
    expect(reel).not.toHaveClass('is-held');
  });

  it('does not go on until the photo is here', async () => {
    given.mockImplementation(async () => null);
    await open(look('skin-with-no-photo-yet', 'rack', ['rack'], 6));
    expect(name()).toBe(en['dsp.eq.title']);
    expect(fill()).toBeNull();
    given.mockImplementation(async () => 'blob:a');
  });

  it('says what a skin of whole devices changes, and what one of a material does', async () => {
    await open(SKIN);
    expect(document.querySelector('.look-page__what')).toHaveTextContent(
      en['lookStore.page.what.rackWhole'],
    );
    await open(look('carbon-console', 'rack', ['rack'], 2));
    expect(document.querySelectorAll('.look-page__what')[1]).toHaveTextContent(
      en['lookStore.page.what.rack'],
    );
  });
});

describe('a theme and its pieces', () => {
  const link = (id: string) =>
    screen.queryByRole('button', {
      name: en['lookStore.open'].replace('{name}', id),
    });

  beforeEach(() => {
    mockListing = [THEME, SLIDER, OLD_SLIDER];
  });

  it('opens from the theme each piece that is in the Store, and only those', async () => {
    const onOpen = await open(THEME);
    expect(document.querySelectorAll('.look-brings__part--link')).toHaveLength(
      1,
    );
    const slider = link('slider-boombox');
    expect(slider).toBeInTheDocument();
    if (slider) {
      fireEvent.click(slider);
    }
    expect(onOpen).toHaveBeenCalledWith('slider-boombox');
  });

  it('opens from a piece its theme', async () => {
    const onOpen = await open(SLIDER);
    const theme = link('boombox');
    expect(theme).toBeInTheDocument();
    if (theme) {
      fireEvent.click(theme);
    }
    expect(onOpen).toHaveBeenCalledWith('boombox');
  });

  it('leaves a slider sold before 3.1 a look of its own', async () => {
    await open(OLD_SLIDER);
    expect(document.querySelector('.look-brings')).toBeNull();
  });
});
