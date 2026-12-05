/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  AUTHOR_NAME,
  BUNDLED_ENGINE,
  COPYRIGHT,
  LICENSE,
  OFFICIAL_SITE_URL,
  PRODUCT_NAME,
  PRODUCT_VERSION,
  REPOSITORY_URL,
  TRADEMARK,
  UPSTREAM,
} from 'common/branding';
import {
  DISCLAIMER_LANGUAGE_KEY,
  DISCLAIMER_PARAGRAPH_KEYS,
} from 'common/disclaimer';
import { LOCALES, LocaleCode, loadLocale, translate } from 'common/i18n';
import { I18nProvider } from 'renderer/utils/I18nContext';
import AboutDialog from '../../renderer/components/AboutDialog';

// The rail's pet listens through the live audio boundary (`usePetAudio`);
// here she renders against a silent one, as in the support panels' test,
// without starting capture or needing the app's provider hierarchy.
jest.mock('renderer/audio/LiveAudioContext', () => {
  const frame = { waveform: [], points: [], outputLevels: undefined };
  const control = { isActive: false, isPaused: false };
  return {
    ...jest
      .requireActual<typeof import('../utils/liveFrameHooks')>(
        '../utils/liveFrameHooks',
      )
      .liveFrameHooks(() => frame),
    useLiveAudioFrame: () => frame,
    useLiveAudioControl: () => control,
    useLiveAudioCapture: jest.fn(),
  };
});

/**
 * The four disclosures, and that they are actually on screen.
 *
 * This is the panel that discharges obligations rather than the one that makes
 * a sound, so what matters is presence: an attribution nobody can reach is the
 * same as no attribution. Asserted against the branding module rather than
 * against literal strings, so a rebrand carries the test with it instead of
 * failing on the name.
 *
 * Read off `textContent` rather than through `getByText`, because every one of
 * these sentences interpolates a constant and so arrives as several text nodes
 * that no single-node matcher can span.
 */
describe('AboutDialog', () => {
  // The app loads the stored language before its first frame
  // (renderer/index.tsx), and every language but English is its own
  // chunk, so these load theirs first too.
  beforeAll(() => Promise.all(LOCALES.map(({ code }) => loadLocale(code))));

  const openAndRead = () => {
    render(<AboutDialog hasContributed={false} onClose={() => undefined} />);
    return screen.getByRole('dialog').textContent ?? '';
  };

  /** The same, with the app set to one of the other nine languages. */
  const openAndReadIn = (locale: LocaleCode) => {
    window.localStorage.setItem('fluideq.locale', locale);
    render(
      <I18nProvider>
        <AboutDialog hasContributed={false} onClose={() => undefined} />
      </I18nProvider>,
    );
    return screen.getByRole('dialog').textContent ?? '';
  };

  it('names the product and its licence, and links to the full text', () => {
    const text = openAndRead();
    // Named by its eyebrow and its title together: "About" alone says about
    // what to nobody who cannot see the mark beside it.
    expect(screen.getByRole('dialog')).toHaveAccessibleName(
      `${translate('en', 'about.title')} ${PRODUCT_NAME}`,
    );
    expect(text).toContain(LICENSE.name);
    expect(
      screen.getByRole('link', { name: /full licence text/i }),
    ).toHaveAttribute('href', LICENSE.url);
  });

  it('introduces Fluid with the product version and official project links', () => {
    const text = openAndReadIn('es');
    const portrait = screen.getByRole('img', {
      name: translate('es', 'about.mascot'),
    });
    expect(portrait).toBeVisible();
    // Fluid is the live pet the titlebar draws, never a picture of an older
    // design (Ivan, 2026-12-02: "thats not our pet").
    expect(portrait.querySelector('canvas')).not.toBeNull();
    expect(portrait.querySelector('img')).toBeNull();
    expect(screen.getByRole('heading', { name: PRODUCT_NAME })).toBeVisible();
    expect(text).toContain(`v${PRODUCT_VERSION}`);
    expect(text).toContain(
      translate('es', 'about.author', { author: AUTHOR_NAME }),
    );
    expect(
      screen.getByRole('link', { name: translate('es', 'about.website') }),
    ).toHaveAttribute('href', OFFICIAL_SITE_URL);
    expect(
      screen.getByRole('link', { name: translate('es', 'about.source') }),
    ).toHaveAttribute('href', REPOSITORY_URL);
  });

  it('credits the upstream project and links to it', () => {
    const text = openAndRead();
    expect(text).toContain(UPSTREAM.copyright);
    expect(text).toContain(COPYRIGHT);
    expect(
      screen.getByRole('link', { name: new RegExp(UPSTREAM.name) }),
    ).toHaveAttribute('href', UPSTREAM.url);
  });

  it('states the trademark reservation as a section 7(e) term', () => {
    const text = openAndRead();
    expect(text).toContain(`marks of ${AUTHOR_NAME}`);
    expect(text).toContain('section 7(e)');
  });

  it('discloses that the audio engine is a separate bundled program', () => {
    // The one conclusion a user must not draw is that Equalizer APO is this
    // app's own work, so all three are asserted: whose it is, under what
    // licence, and that nothing of it is compiled in.
    const text = openAndRead();
    expect(text).toContain(BUNDLED_ENGINE.author);
    expect(text).toContain(BUNDLED_ENGINE.license);
    expect(text).toContain('separate programs');
  });

  it('states the warranty and liability disclaimer in readable words', () => {
    // Sections 15 and 16 were already in LICENSE, in every file header and on
    // the installer's licence page, all three in the register of a licence
    // rather than of a sentence — which is a way of being present without
    // being read. Asserted paragraph by paragraph against the same keys the
    // first-run acknowledgement renders, so the text somebody agreed to and
    // the text they can come back and re-read cannot drift apart.
    const text = openAndRead();
    DISCLAIMER_PARAGRAPH_KEYS.forEach((key) => {
      expect(text).toContain(translate('en', key, { author: AUTHOR_NAME }));
    });
    expect(text).toContain(translate('en', DISCLAIMER_LANGUAGE_KEY));
  });

  it('shows the disclaimer in the language the app is running in', () => {
    // The one translated section in an otherwise untranslated panel. Somebody
    // who accepted this in Portuguese on first run must not come back to it
    // here and find only English — they would be right to wonder which of the
    // two they had agreed to.
    const text = openAndReadIn('pt');
    DISCLAIMER_PARAGRAPH_KEYS.forEach((key) => {
      expect(text).toContain(translate('pt', key, { author: AUTHOR_NAME }));
    });
  });

  it('leaves the rest of the panel in English, whatever the language', () => {
    // The other sections are identifiers — a licence name, an attribution, a
    // copyright line, a trademark reservation — and translating an identifier
    // changes what it names. Asserted here so that the exception made for the
    // disclaimer does not quietly spread to its neighbours.
    const text = openAndReadIn('ja');
    expect(text).toContain(LICENSE.name);
    expect(text).toContain(UPSTREAM.copyright);
    expect(text).toContain(COPYRIGHT);
    expect(text).toContain(TRADEMARK.notice);
    expect(text).toContain(BUNDLED_ENGINE.license);
  });
});

describe('AboutDialog keyboard', () => {
  // Marked modal, it used to let Tab walk out into the window behind, and
  // closing it left focus nowhere.
  it('keeps Tab inside the panel, through its links', () => {
    render(<AboutDialog hasContributed={false} onClose={() => undefined} />);
    const dialog = screen.getByRole('dialog');
    const reached = new Set<Element | null>();
    const stops = dialog.querySelectorAll('button, a[href]').length;
    for (let press = 0; press <= stops; press += 1) {
      const allowed = fireEvent.keyDown(
        document.activeElement ?? document.body,
        { key: 'Tab' },
      );
      expect(allowed).toBe(false);
      expect(dialog.contains(document.activeElement)).toBe(true);
      reached.add(document.activeElement);
    }
    expect(reached).toContain(
      screen.getByRole('link', { name: 'Read the full licence text' }),
    );
  });

  it('closes on Escape and gives focus back to what opened it', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const onClose = jest.fn();
    const view = render(
      <AboutDialog hasContributed={false} onClose={onClose} />,
    );
    expect(opener).not.toHaveFocus();
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: 'Escape',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(opener).toHaveFocus();
    opener.remove();
  });
});
