/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { lookPackName } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import { useTranslation } from '../utils/I18nContext';
import CoverFlow from './CoverFlow';
import { LookPicture } from './LookParts';

export { flowDistance } from './CoverFlow';

/**
 * The window themes in Plus as a cover flow, for somebody without Plus
 * (Ivan, 2026-12-16: "A converflow", "this will be shown only if user
 * doesn't have plus"), each theme its own picture and name.
 */
export default function ThemesCoverFlow({
  themes,
  onOpen,
}: {
  themes: ILookListing[];
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  return (
    <CoverFlow
      items={themes.map((look) => ({
        id: look.id,
        name: lookPackName(look.names, locale),
        picture: <LookPicture pack={look.id} preview={look.previews[0]} fill />,
      }))}
      onOpen={onOpen}
      previousLabel={t('lookStore.band.previous')}
      nextLabel={t('lookStore.band.next')}
    />
  );
}
