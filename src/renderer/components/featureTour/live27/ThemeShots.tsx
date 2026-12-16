/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import marbleGold from '../../../../../assets/tour27/theme-marble-gold.jpg';
import saddleLeather from '../../../../../assets/tour27/theme-saddle-leather.jpg';
import walnutStudy from '../../../../../assets/tour27/theme-walnut-study.jpg';

/** The figure's own size, in its own pixels: a 5:3 window and two beside it. */
export const THEME_SHOTS = { width: 1380, height: 540 } as const;

/**
 * Where the slide's three points stand, as shares of the large window's
 * shown corner (its top left, 1000 by 600 of its 1600 by 960): the mark under
 * the title bar's open tab, the theme's name, and the stitched rim of the
 * centre pane.
 */
const SPOTS = [
  ['bar', '56.2%', '11.7%'],
  ['name', '14%', '10.7%'],
  ['rim', '15%', '55%'],
] as const;

/**
 * Three of the Store's window themes wearing their frames, as the Store's
 * own pictures of them are made: the app drawn in its harness on made-up
 * music and a made-up output, never this computer's (`assets/tour27`).
 * Saddle leather's top left corner large, where its title bar, name and
 * rims are big enough to read, the parts the points name marked on it;
 * Marble gold on the light window and Walnut study under it.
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
          src={saddleLeather}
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
