/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The collars of two dials side by side never lie on each other (Ivan,
 * 2026-12-22, the Equaliser's four overall dials in Arcade: "make sure this
 * overlap doesn't happen"). A collar is a shadow round the dial and takes no
 * room of its own, so the row has to keep two of them apart.
 *
 * The node environment, because Sass cannot read files under jsdom's.
 */

import path from 'path';
import { compile } from 'sass';

const STYLES_DIR = path.join(__dirname, '..', '..', '..', 'renderer', 'styles');
const { css } = compile(path.join(STYLES_DIR, 'Dsp.scss'), {
  loadPaths: [STYLES_DIR],
  quietDeps: true,
});

/** Every rule for one collar, as its selector and its declarations. */
const rulesOf = (collar: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selector]) => selector.includes(`data-rack-collar=${collar}`))
    .map(([, selector, body]) => ({ selector, body }));

const ROWS = [
  'dsp-band-dials',
  'dsp-eq-global-controls',
  'dsp-eq-strip-dials',
  'dsp-dimension-group-dials',
  'dsp-normalizer-dials',
  'dsp-crossovers',
  'dsp-knob-eq__dials',
];

describe.each(['ring', 'deep'])('The %s collar', (collar) => {
  const rules = rulesOf(collar);
  const spread = Math.max(
    ...rules.flatMap(({ body }) =>
      [...body.matchAll(/0 0 0 (\d+)px/g)].map(([, px]) => Number(px)),
    ),
  );
  const row = rules.find(({ body }) => body.includes('column-gap'));

  it('is drawn past the dial, by a figure this test can read', () => {
    expect(spread).toBeGreaterThan(0);
  });

  it('has room for two of it between the dials of every row', () => {
    const room = Number(row?.body.match(/max\([^,]+,\s*(\d+)px\)/)?.[1]);
    expect(room).toBeGreaterThan(2 * spread);
    ROWS.forEach((name) => expect(row?.selector).toContain(`.${name}`));
  });
});
