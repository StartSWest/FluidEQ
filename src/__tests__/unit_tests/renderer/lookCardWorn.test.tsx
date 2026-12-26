/**
 * @jest-environment jsdom
 *
 * The Store's card of the look the window wears now says so at its foot and
 * wears the accent's ring (Ivan, 2026-12-14: "show what is the selected
 * theme", worn mark B), the same answer the look's own page gives.
 */

import '@testing-library/jest-dom';
import { cleanup, render, screen } from '@testing-library/react';
import type { ILookListing } from 'common/lookStore';
import LookCard from 'renderer/store/LookCard';

const look = (
  id: string,
  kind: ILookListing['kind'],
  owned: boolean,
): ILookListing => ({
  id,
  kind,
  version: 1,
  price: 5,
  names: { en: id },
  previews: [],
  parts: kind === 'theme' ? ['colours', 'surfaces'] : ['rack'],
  owned,
  onSale: true,
});

const worn: { theme?: string; rack?: string } = {};
jest.mock('renderer/store/wornLooks', () => ({
  ...jest.requireActual<object>('renderer/store/wornLooks'),
  useWornLooks: () => worn,
}));

afterEach(() => {
  cleanup();
  worn.theme = undefined;
  worn.rack = undefined;
});

const card = (listing: ILookListing) => {
  render(<LookCard look={listing} onOpen={jest.fn()} />);
  return document.querySelector('.look-card') as HTMLElement;
};

describe('the card of the look worn now', () => {
  // The chip stood on the line of the terms, in their place, and the foot was
  // left empty (Ivan, 2026-12-26: "fix this mess").
  it('says "Worn now" where its key stood, under its terms, and wears the ring', () => {
    worn.theme = 'jade';
    const jade = card(look('jade', 'theme', true));
    expect(jade).toHaveClass('look-card--worn');
    expect(screen.getByText('Worn now')).toBeInTheDocument();
    expect(screen.getByText('Yours for good')).toBeInTheDocument();
  });

  it('marks a worn DSP skin the same way', () => {
    worn.rack = 'walnut';
    expect(card(look('walnut', 'rack', true))).toHaveClass('look-card--worn');
  });

  // The control: the same account, another theme worn.
  it('leaves every other card as it is', () => {
    worn.theme = 'jade';
    const other = card(look('porcelain', 'theme', true));
    expect(other).not.toHaveClass('look-card--worn');
    expect(screen.queryByText('Worn now')).toBeNull();
  });

  it('never marks a look the account does not have', () => {
    worn.theme = 'jade';
    expect(card(look('jade', 'theme', false))).not.toHaveClass(
      'look-card--worn',
    );
  });
});
