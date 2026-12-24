/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The glass of the Compact player's panes, as the scene under them is asked
 * to frost it (`stageFrost.ts`): the header's strip, and one pane from the
 * transport's top to the foot, blurred by the player's own Blur.
 */

import { stageFrostPanes } from 'renderer/player/stageFrost';

const GLASS = { height: 800, headerFoot: 40, frostTop: 600 };

it('frosts the header and everything from the transport down, by the Blur', () => {
  expect(stageFrostPanes(GLASS, 24)).toEqual([
    { rect: [0, 0, 1, 0.05], blur: 0.03, saturate: 1.15 },
    { rect: [0, 0.75, 1, 1], blur: 0.03, saturate: 1.15 },
  ]);
  // The Blur is in the page's pixels, whatever the stage's height.
  expect(stageFrostPanes({ ...GLASS, height: 400 }, 8)[0].blur).toBe(0.02);
});

it('frosts the lower half of the folded line, which has no header', () => {
  const line = stageFrostPanes({ height: 64, headerFoot: 0, frostTop: 32 }, 24);
  expect(line.map(({ rect }) => rect)).toEqual([[0, 0.5, 1, 1]]);
});

it('asks for nothing at Blur 0, and nothing before the stage has a size', () => {
  expect(stageFrostPanes(GLASS, 0)).toEqual([]);
  expect(stageFrostPanes({ ...GLASS, height: 0 }, 24)).toEqual([]);
});

it('keeps a transport below the stage’s foot from turning a pane inside out', () => {
  expect(stageFrostPanes({ ...GLASS, frostTop: 900 }, 24)).toHaveLength(1);
});
