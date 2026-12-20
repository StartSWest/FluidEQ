/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 *
 * The menu's look column shows a worn Store look by its picture, in its own
 * row. The picture was asked to cover the box it was given (`fill`), which
 * lays it absolutely over that box: in a menu row there is none, so it stood
 * at the panel's top-left corner over the engine card once the Store's sheet
 * had loaded (Ivan, 2026-12-14, "bug", a Store theme worn).
 */

import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import type { ILookListing } from 'common/lookStore';
import WornLooksSection from 'renderer/components/WornLooksSection';

const mockTheme: ILookListing = {
  id: 'theme-test-walnut',
  kind: 'theme',
  version: 1,
  price: 5,
  names: { en: 'Walnut' },
  previews: [],
  parts: ['colours', 'surfaces'],
  owned: true,
  onSale: true,
};

jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual('renderer/store/lookStoreState'),
  useLookStore: () => ({
    known: true,
    listing: [mockTheme],
    packs: [],
    newer: [],
    plusMember: false,
  }),
}));

jest.mock('renderer/store/wornLooks', () => ({
  ...jest.requireActual('renderer/store/wornLooks'),
  useWornLooks: () => ({ theme: mockTheme.id, rack: undefined }),
}));

afterEach(cleanup);

describe('the worn look’s picture in the actions menu', () => {
  it('is drawn in its own row, never laid over the box around it', () => {
    const { container } = render(<WornLooksSection onChoose={jest.fn()} />);
    const picture = container.querySelector('.look-picture.worn-looks__thumb');
    expect(picture).not.toBeNull();
    expect(picture?.closest('.worn-looks__choose')).not.toBeNull();
    expect(picture).not.toHaveClass('look-picture--fill');
  });
});
