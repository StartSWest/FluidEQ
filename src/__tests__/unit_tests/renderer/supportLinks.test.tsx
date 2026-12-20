/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { LOCALES, loadLocale, translate } from 'common/i18n';
import { SUPPORT_CONFIG } from 'common/support';
import AboutDialog from 'renderer/components/AboutDialog';
import SupportNoteDialog from 'renderer/support/SupportNoteDialog';
import {
  isAdBlockRevealed,
  toggleAdBlockRevealed,
} from 'renderer/utils/adBlockReveal';
import { I18nProvider } from 'renderer/utils/I18nContext';
import installFakeIpcRenderer from '../../utils/fakeIpcRenderer';

// The real support UI renders against a silent audio boundary, without
// starting capture or requiring the app's hardware/provider hierarchy.
// The frame store's hooks too (`liveFrameHooks`): the pet reads its level
// from the store since 2026-11-16, not from a rendered frame.
jest.mock('renderer/audio/LiveAudioContext', () => {
  const frame = { waveform: [], points: [], outputLevels: undefined };
  const control = { isActive: false, isPaused: false };
  return {
    ...jest
      .requireActual<typeof import('../../utils/liveFrameHooks')>(
        '../../utils/liveFrameHooks',
      )
      .liveFrameHooks(() => frame),
    useLiveAudioFrame: () => frame,
    useLiveAudioControl: () => control,
    useLiveAudioCapture: jest.fn(),
  };
});

const COFFEE = 'https://www.buymeacoffee.com/startswest';
const SPONSOR = 'https://github.com/sponsors/StartSWest';
const originalCoffee = SUPPORT_CONFIG.coffeeUrl;

const about = () => <AboutDialog hasContributed={false} onClose={jest.fn()} />;

const note = ({
  hasContributed = false,
  onSupported = jest.fn(),
}: { hasContributed?: boolean; onSupported?: () => void } = {}) => (
  <SupportNoteDialog
    hasContributed={hasContributed}
    onClose={jest.fn()}
    onSupported={onSupported}
    onResetContribution={jest.fn()}
  />
);

beforeAll(() => Promise.all(LOCALES.map(({ code }) => loadLocale(code))));
beforeEach(() => {
  installFakeIpcRenderer();
  window.localStorage.clear();
  SUPPORT_CONFIG.coffeeUrl = COFFEE;
});
afterEach(() => {
  SUPPORT_CONFIG.coffeeUrl = originalCoffee;
});

describe('About support links', () => {
  it.each(LOCALES)(
    'keeps coffee first and offers Sponsors in $code',
    ({ code }) => {
      window.localStorage.setItem('fluideq.locale', code);
      const view = render(<I18nProvider>{about()}</I18nProvider>);
      const coffee = screen.getByRole('link', {
        name: translate(code, 'support.coffee'),
      });
      const sponsor = screen.getByRole('link', {
        name: translate(code, 'support.github'),
      });
      expect(coffee).toHaveAttribute('href', COFFEE);
      expect(coffee).toHaveClass('button', 'small');
      expect(coffee).not.toHaveClass('subtle');
      expect(
        screen.getByRole('img', { name: translate(code, 'support.qr.coffee') }),
      ).toHaveAttribute('width', '168');
      expect(sponsor).toHaveAttribute('href', SPONSOR);
      expect(sponsor).toHaveAttribute('target', '_blank');
      expect(sponsor).toHaveAttribute('rel', 'noreferrer noopener');
      expect(sponsor).toHaveClass('subtle');
      const links = screen.getAllByRole('link');
      expect(links.indexOf(coffee)).toBeLessThan(links.indexOf(sponsor));
      expect(view.container.querySelector('iframe, webview')).toBeNull();

      // Opening the optional support destination must not unlock anything or
      // change preferences. Stop jsdom's navigation after the event propagates.
      const before = JSON.stringify(window.localStorage);
      const stopNavigation = (event: MouseEvent) => event.preventDefault();
      document.addEventListener('click', stopNavigation);
      fireEvent.click(sponsor);
      document.removeEventListener('click', stopNavigation);
      expect(JSON.stringify(window.localStorage)).toBe(before);
    },
  );

  it('still offers Sponsors in a build with no coffee destination', () => {
    SUPPORT_CONFIG.coffeeUrl = '';
    render(about());
    expect(
      screen.getByRole('link', { name: 'Sponsor on GitHub' }),
    ).toHaveAttribute('href', SPONSOR);
    expect(screen.queryByRole('link', { name: 'Buy me a coffee' })).toBeNull();
    expect(screen.queryByRole('img', { name: /coffee/i })).toBeNull();
  });
});

// The maker's note replaced the support window with the pet's beat game
// (2026-12-08): the two ways to give, each with its code, and the foot's one
// loud button.
describe("the maker's note's support links", () => {
  it('offers Buy Me a Coffee then GitHub Sponsors, each with its code', () => {
    render(<I18nProvider>{note()}</I18nProvider>);
    const coffee = screen.getByRole('link', { name: 'Buy me a coffee' });
    const sponsor = screen.getByRole('link', { name: 'Sponsor on GitHub' });
    expect(coffee).toHaveAttribute('href', COFFEE);
    expect(sponsor).toHaveAttribute('href', SPONSOR);
    expect(sponsor).toHaveAttribute('rel', 'noreferrer noopener');
    const links = screen.getAllByRole('link');
    expect(links.indexOf(coffee)).toBeLessThan(links.indexOf(sponsor));
    expect(
      screen.getByRole('img', { name: 'QR code for the Buy me a coffee page' }),
    ).toHaveAttribute('width', '124');
    // The foot's Support is the loud one, and goes to the coffee page.
    const support = screen.getByRole('link', { name: 'Support FluidEQ' });
    expect(support).toHaveAttribute('href', COFFEE);
    expect(support).not.toHaveClass('subtle');
  });

  it('sends the foot to GitHub Sponsors in a build with no coffee page', () => {
    SUPPORT_CONFIG.coffeeUrl = '';
    render(<I18nProvider>{note()}</I18nProvider>);
    expect(
      screen.getByRole('link', { name: 'Support FluidEQ' }),
    ).toHaveAttribute('href', SPONSOR);
    expect(screen.queryByRole('link', { name: 'Buy me a coffee' })).toBeNull();
  });

  it('asks who has not said, and thanks who has', () => {
    const onSupported = jest.fn();
    const view = render(<I18nProvider>{note({ onSupported })}</I18nProvider>);
    // The control: the weekly promise is made to who has not answered.
    expect(screen.getByText(/once a week/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'I already support FluidEQ' }),
    );
    expect(onSupported).toHaveBeenCalledTimes(1);
    view.unmount();

    render(<I18nProvider>{note({ hasContributed: true })}</I18nProvider>);
    expect(
      screen.queryByRole('button', { name: 'I already support FluidEQ' }),
    ).toBeNull();
    expect(
      screen.getByText('Thank you for supporting FluidEQ'),
    ).toBeInTheDocument();
    // Never by itself to a supporter, so it does not say it comes back.
    expect(screen.queryByText(/once a week/)).toBeNull();
  });

  // The ad blocker's hidden switch moved here with the window it lived in:
  // the chord works only while the note is open, and says nothing.
  it('toggles the hidden ad blocker switch on its chord while open', () => {
    const before = isAdBlockRevealed();
    const chord = { code: 'KeyB', ctrlKey: true, shiftKey: true, altKey: true };
    // The control: with the note closed, the chord does nothing.
    fireEvent.keyDown(document, chord);
    expect(isAdBlockRevealed()).toBe(before);

    const view = render(<I18nProvider>{note()}</I18nProvider>);
    fireEvent.keyDown(document, chord);
    expect(isAdBlockRevealed()).toBe(!before);
    view.unmount();
    // Put the flag back for whatever runs next.
    act(() => toggleAdBlockRevealed());
    expect(isAdBlockRevealed()).toBe(before);
  });
});
