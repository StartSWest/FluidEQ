/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The stylesheet's half of a plate and a glass that say which side they are
 * (`_dspStageSides.scss`): every token of the window is handed on from the
 * one the app writes for that side. One left out stays the window's own, and
 * is the one word on a silver plate nobody can read.
 *
 * The node environment, because Sass cannot read files under jsdom's.
 */

import { compile } from 'sass';
import path from 'path';
import { INK_TOKENS } from '../../../renderer/utils/themeInk';
import {
  WINDOW_ACCENTS,
  WINDOW_EDGES,
  WINDOW_LABELS,
  WINDOW_STATES,
  WINDOW_SURFACES,
} from '../../../renderer/utils/windowTokens';

const STYLES_DIR = path.join(__dirname, '..', '..', '..', 'renderer', 'styles');
const { css } = compile(path.join(STYLES_DIR, 'Dsp.scss'), {
  loadPaths: [STYLES_DIR],
  quietDeps: true,
});

const rulesFor = (attribute: string): string =>
  css
    .split('}')
    .filter((rule) => rule.includes(`[${attribute}]`))
    .join('}');

const TOKENS = [
  ...WINDOW_SURFACES,
  ...WINDOW_EDGES,
  ...WINDOW_ACCENTS,
  ...WINDOW_STATES,
  ...WINDOW_LABELS,
  ...INK_TOKENS,
];

/** The skin's own quiet inks stand in for the side's on a plate. */
const PLATE_OWN = ['--text-muted', '--text-faint'];

describe('the side of a plate and of its glass, in the stylesheet', () => {
  it.each([
    ['rack-plate-side', 'light'],
    ['rack-plate-side', 'dark'],
    ['rack-screen-side', 'light'],
    ['rack-screen-side', 'dark'],
  ])('hands every token on for data-%s=%s', (attribute, side) => {
    const rules = rulesFor(`data-${attribute}=${side}`);
    expect(rules).not.toBe('');
    const missing = TOKENS.filter(
      (token) => !rules.includes(`var(--side-${side}-${token.slice(2)}`),
    );
    expect(missing).toEqual([]);
    expect(rules).toContain(`--drawn-on: ${side}`);
  });

  it("keeps the skin's own quiet inks on its plate, over the side's", () => {
    const rules = rulesFor('data-rack-plate-side=light');
    PLATE_OWN.forEach((token) => {
      const side = rules.indexOf(`${token}: var(--side-light`);
      const own = rules.indexOf(`${token}: var(--rack-ink`);
      expect(side).toBeGreaterThan(-1);
      expect(own).toBeGreaterThan(side);
    });
  });
});
