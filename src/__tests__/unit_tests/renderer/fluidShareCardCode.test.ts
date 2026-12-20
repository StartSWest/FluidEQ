/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { OFFICIAL_SITE_URL } from 'common/branding';
import { encodeQr } from 'common/qr';
import { supportCodeOf } from 'renderer/support/fluidShareCardArt';

/**
 * The Share FluidEQ card's code to the support page (Ivan, 2026-12-09: "can
 * the share card also have the QR for support the work?"). The card is a
 * canvas jsdom cannot paint, so the code is held where it is decided: what
 * it opens, that it is the encoder's own code for that address (held to a
 * reference encoder in qr.test.ts), and that it is large enough and clear of
 * the window. The rendered card itself was
 * decoded in a browser when this landed, in all twelve languages.
 */
describe('the share card’s support code', () => {
  const code = supportCodeOf(OFFICIAL_SITE_URL);

  it('opens the site’s support page with the encoder’s own code for it', () => {
    expect(code?.url).toBe('https://fluideq.com/support');
    expect(code?.matrix).toEqual(encodeQr('https://fluideq.com/support'));
  });

  it('is a fifth of the card high or more, so a phone reads it in a feed', () => {
    expect(code?.side).toBeGreaterThanOrEqual((code?.cardHeight ?? 0) / 5);
  });

  it('stands on the card, clear of the window, with room for its words', () => {
    expect(code?.top).toBeGreaterThan(0);
    expect((code?.top ?? 0) + (code?.side ?? 0)).toBeLessThanOrEqual(
      code?.cardHeight ?? 0,
    );
    expect(code?.wordsRight).toBeLessThan(code?.windowLeft ?? 0);
    expect((code?.wordsRight ?? 0) - (code?.wordsLeft ?? 0)).toBeGreaterThan(
      240,
    );
  });

  it('leaves a site too long to encode with its address alone', () => {
    expect(supportCodeOf(`https://example.com/${'x'.repeat(300)}`)).toBe(
      undefined,
    );
  });
});
