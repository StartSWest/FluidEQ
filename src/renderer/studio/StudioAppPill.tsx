/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import appIcon from '../../../assets/icons/64x64.png';

/**
 * Which app a project is from, on its row (Ivan, 2026-12-21: "in both apps I
 * wanna show a pill with the logo on each scene to tell in studio which came
 * from which"). FluidEQ's Studio lists its own alone, so it is FluidEQ's here;
 * FluidWallpapers' Studio, which may show both, draws the same pill.
 */
export default function StudioAppPill() {
  return (
    <span
      className="studio-projects__app"
      role="img"
      aria-label="FluidEQ"
      title="FluidEQ"
    >
      <img src={appIcon} alt="" aria-hidden />
    </span>
  );
}
