/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import bluedSteel from '../../../../../assets/tour27/theme-blued-steel.jpg';
import marbleGold from '../../../../../assets/tour27/theme-marble-gold.jpg';
import walnutStudy from '../../../../../assets/tour27/theme-walnut-study.jpg';

/** The figure's own size, in its own pixels: a 5:3 window and two beside it. */
export const THEME_SHOTS = { width: 1380, height: 540 } as const;

/**
 * Where the slide's three points stand, as shares of the large window's
 * shown corner (its top left, 1000 by 600 of its 1600 by 960), measured on
 * the window the picture was taken of: just under the open tab's key in the
 * title bar (529 to 594 across, its foot at 57) and under the FluidEQ name
 * (62 to 233 across, its foot at 55), so the circle never hides what it
 * names, and on the centre pane's left rim (137 across).
 */
const SPOTS = [
  ['bar', '56.2%', '11.7%'],
  ['name', '14.7%', '10.7%'],
  ['rim', '13.7%', '55%'],
] as const;

/**
 * Three window themes wearing their frames, taken in the Help harness on
 * made-up music and a made-up output, never this computer's
 * (`assets/tour27`): Blued Steel, the theme FluidEQ opens wearing, large,
 * its top left corner where its title bar, name and rims are big enough to
 * read, the parts the points name marked on it; Marble gold, from Plus, on
 * the light window and Walnut study under it. Retaken on 2026-12-17 from
 * 3.0's main, after the theme came to dress the controls and the play and
 * window keys too, and with the title bar's version reading 3.0.
 */
export default function ThemeShots() {
  return (
    <div
      className="tour-themes"
      style={{ width: THEME_SHOTS.width, height: THEME_SHOTS.height }}
    >
      <div className="tour-themes__main">
        <img
          className="is-corner"
          src={bluedSteel}
          alt=""
          width={1600}
          height={960}
        />
        {SPOTS.map(([part, left, top]) => (
          <span
            key={part}
            className={`tour-themes__spot is-${part}`}
            style={{ left, top }}
          />
        ))}
      </div>
      <div className="tour-themes__more">
        <img src={marbleGold} alt="" width={960} height={576} />
        <img src={walnutStudy} alt="" width={960} height={576} />
      </div>
    </div>
  );
}
