/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Compact player's two sound faces are one height (Ivan, 2026-12-18:
 * "keep same ui height for both pages"): switching between Your EQ and the
 * Tone moves nothing under the section. The faders' card took a 6px inset
 * outside its height on 2026-12-14 and the Tone face did not, so the Tone
 * stood 12px shorter. jsdom lays nothing out, so the two faces are held by
 * their compiled boxes; Punch's line, under either face, is its own sheet.
 */

import { compileStylesheet, styleRules } from '../../../utils/stylesheetRules';

const amp = styleRules(compileStylesheet('MiniPlayer.scss'));

const face = (selector: string) => {
  const rules = amp.filter((rule) =>
    rule.selectors.some((one) => one.trim() === selector),
  );
  // Later rules win: the face's box is the last word on each property.
  const box = new Map<string, string>();
  rules.forEach((rule) =>
    rule.declarations.forEach((value, name) => box.set(name, value)),
  );
  return box;
};

/** Top plus bottom of a `padding` shorthand. */
const blockPadding = (padding: string | undefined) => {
  const parts = (padding ?? '0').split(/\s+/).map((part) => parseFloat(part));
  const [top, , bottom = top] = parts;
  return top + bottom;
};

describe('the Compact player’s two sound faces', () => {
  const faders = face('.player-sound .player-bands');
  const tone = face('.player-sound .player-tone');

  it('finds both faces’ boxes in the sheet', () => {
    // Positive control: a face that is not there would compare as equal.
    expect(faders.get('height')).toContain('--player-band-min');
    expect(tone.get('height')).toContain('--player-band-min');
  });

  it('gives both the same height, the same inset outside it, the same box', () => {
    expect(tone.get('height')).toBe(faders.get('height'));
    expect(tone.get('box-sizing')).toBe('content-box');
    expect(faders.get('box-sizing')).toBe('content-box');
    expect(blockPadding(tone.get('padding'))).toBe(
      blockPadding(faders.get('padding')),
    );
    expect(blockPadding(faders.get('padding'))).toBeGreaterThan(0);
  });

  it('carries Punch’s line in the amp’s sheet', () => {
    expect(
      amp.some((rule) =>
        rule.selectors.some((one) => one.trim().endsWith('.player-punch')),
      ),
    ).toBe(true);
  });
});
