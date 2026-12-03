/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISharedGamingProfile } from '../../../common/gamingShare/gamingShareCode';
import type { Translate } from '../../../common/i18n';
import { rackStageNames } from '../../eq/ownPresets/share/presetShareText';

/**
 * A Gaming profile as the text its post carries (Ivan, 2026-12-03): its name,
 * the games it was made for, what it switches on, and its code in the fenced
 * block the feed reads first (`presets-feed.cjs`, `fluideq-gaming`).
 *
 * The code always travels: it is what any FluidEQ reads back from the post,
 * offline, and the whole profile. Everything above it is for the people
 * reading the post; nothing here is ever read back but the code.
 */
const gamingShareText = (
  profile: Pick<ISharedGamingProfile, 'name' | 'dsp' | 'madeFor'>,
  code: string,
  t: Translate,
): string => {
  const lines = [`**${t('gamingShare.text.title', { name: profile.name })}**`];
  if (profile.madeFor.length > 0) {
    lines.push(
      t('gamingShare.text.madeFor', { games: profile.madeFor.join(', ') }),
    );
  }
  const stages = rackStageNames(profile.dsp, t);
  if (stages.length > 0) {
    lines.push(t('presetShare.text.rack', { stages: stages.join(', ') }));
  }
  lines.push('```fluideq-gaming', code, '```', t('gamingShare.text.pasteHint'));
  return lines.join('\n');
};

export default gamingShareText;
