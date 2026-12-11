/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TStudioSkillPick } from 'common/studioSkillPicks';
import Glyph from '../../community/Glyph';
import { useTranslation } from '../../utils/I18nContext';
import StudioSkillGlyph from './StudioSkillGlyph';
import STUDIO_SKILL_NAMES from './studioSkillNames';
import '../../styles/StudioChatAdd.scss';

/** The skills a message was sent with, as tags over its words. */
export default function StudioSkillTags({
  picks,
  onRemove,
}: {
  picks: readonly TStudioSkillPick[];
  /** Takes one off, while the message is still being written. */
  onRemove?: (id: TStudioSkillPick) => void;
}) {
  const { t } = useTranslation();
  if (picks.length === 0) {
    return null;
  }
  return (
    <ul className="studio-skill-tags">
      {picks.map((id) => {
        const name = t(STUDIO_SKILL_NAMES[id]);
        return (
          <li key={id} className="studio-skill-tag">
            <StudioSkillGlyph id={id} />
            <span>{name}</span>
            {onRemove && (
              <button
                type="button"
                aria-label={t('studioChat.skill.remove', { name })}
                title={t('studioChat.skill.remove', { name })}
                onClick={() => onRemove(id)}
              >
                <Glyph name="close" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
