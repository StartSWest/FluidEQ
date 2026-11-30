/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { placeholderFamilies } from '../../../../.erb/scripts/check-release-desktop-share';

// A release is refused while FluidWallpapers' Store package is still named by
// Partner Center's placeholder (FluidWallpapers' one-engine design, §9.3
// FEQ-2). The list itself is FluidWallpapers' to fill, so this holds the rule
// and that packaging runs it, not today's list.

describe("the release check on FluidWallpapers' package families", () => {
  it("finds Partner Center's placeholder", () => {
    expect(
      placeholderFamilies([
        'PartnerCenter.IdentityName.TODO_za71yyrnabky0',
        'IvancoSoftware.FluidWallpapers_8wekyb3d8bbwe',
      ]),
    ).toEqual(['PartnerCenter.IdentityName.TODO_za71yyrnabky0']);
  });

  it('passes real names', () => {
    expect(
      placeholderFamilies(['IvancoSoftware.FluidWallpapers_8wekyb3d8bbwe']),
    ).toEqual([]);
  });

  it('runs first in every package', () => {
    const { scripts } = JSON.parse(
      readFileSync(
        join(__dirname, '..', '..', '..', '..', 'package.json'),
        'utf8',
      ),
    ) as { scripts: Record<string, string> };
    expect(
      scripts.package.startsWith(
        'ts-node ./.erb/scripts/check-release-desktop-share.ts && ',
      ),
    ).toBe(true);
  });
});
