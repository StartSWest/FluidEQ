/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import { MAX_SKILL_PICKS, STUDIO_SKILL_GROUPS } from 'common/studioSkillPicks';
import type { TranslationKey } from 'common/i18n';
import Glyph from '../../community/Glyph';
import { useTranslation } from '../../utils/I18nContext';
import AnchoredMenu from '../../widgets/AnchoredMenu';
import StudioSkillGlyph from './StudioSkillGlyph';
import STUDIO_SKILL_NAMES from './studioSkillNames';
import type { IComposerKit } from './StudioChatComposer';
import useChatPopover from './useChatPopover';
import '../../styles/StudioChatAdd.scss';

const GROUP_NAMES: Record<
  (typeof STUDIO_SKILL_GROUPS)[number]['id'],
  TranslationKey
> = {
  analyzers: 'studioChat.skills.analyzers',
  materials: 'studioChat.skills.materials',
  music: 'studioChat.skills.music',
  finish: 'studioChat.skills.finish',
};

/**
 * The + in the scene chat's box (Ivan, 2026-12: "shall we add skill and +
 * button"): a picture of the stage, a picture from this computer, ideas to
 * look at, and the skills a message can ask for. A skill picked stands in
 * the box as a tag and goes with that one message; the assistant goes on
 * choosing its own for everything else.
 */
export default function StudioChatAdd({
  kit,
  onIdeas,
}: {
  kit: IComposerKit;
  /** Asks for ideas, with whatever is in the box. */
  onIdeas: () => void;
}) {
  const { t } = useTranslation();
  const popover = useChatPopover();
  const [skills, setSkills] = useState(false);
  const act = (what: () => void) => () => {
    popover.close();
    what();
  };
  const full = kit.picks.length >= MAX_SKILL_PICKS;
  return (
    <>
      <button
        ref={popover.setAnchor}
        type="button"
        className={`studio-chat__attach studio-chat__add${kit.capturing ? ' is-running' : ''}`}
        aria-label={t('studioChat.add')}
        title={t('studioChat.add')}
        aria-haspopup="dialog"
        aria-expanded={popover.isOpen}
        disabled={kit.blocked}
        onClick={() => {
          // It always opens on its first list, never where it was left.
          setSkills(false);
          popover.toggle();
        }}
      >
        <Glyph name="add" />
      </button>
      <AnchoredMenu
        anchor={popover.anchor}
        isOpen={popover.isOpen}
        align="left"
        role="dialog"
        className="studio-chat-pop studio-chat-pop--add"
        ariaLabel={t(skills ? 'studioChat.skills' : 'studioChat.add')}
      >
        {skills ? (
          <>
            <button
              type="button"
              className="studio-chat-pop__item studio-chat-pop__back"
              onClick={() => setSkills(false)}
            >
              <Glyph name="previous" />
              <span>{t('studioChat.skills')}</span>
            </button>
            <div className="studio-skills">
              {STUDIO_SKILL_GROUPS.map(({ id, picks }) => (
                <div
                  key={id}
                  className="studio-skills__group"
                  role="group"
                  aria-label={t(GROUP_NAMES[id])}
                >
                  <span className="studio-skills__caption" aria-hidden="true">
                    {t(GROUP_NAMES[id])}
                  </span>
                  <div className="studio-skills__picks">
                    {picks.map((pick) => {
                      const on = kit.picks.includes(pick);
                      return (
                        <button
                          key={pick}
                          type="button"
                          className="studio-skills__pick"
                          aria-pressed={on}
                          disabled={full && !on}
                          onClick={act(() => kit.togglePick(pick))}
                        >
                          <StudioSkillGlyph id={pick} />
                          <span>{t(STUDIO_SKILL_NAMES[pick])}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              className="studio-chat-pop__item"
              title={t('studioChat.attachHint')}
              disabled={!kit.canCapture || kit.capturing}
              onClick={act(kit.capture)}
            >
              <Glyph name="camera" />
              <span>{t('studioChat.attach')}</span>
            </button>
            <button
              type="button"
              className="studio-chat-pop__item"
              title={t('studioChat.attachPictureHint')}
              onClick={act(kit.choosePicture)}
            >
              <Glyph name="image" />
              <span>{t('studioChat.attachPicture')}</span>
            </button>
            <button
              type="button"
              className="studio-chat-pop__item"
              onClick={act(onIdeas)}
            >
              <Glyph name="feature-requests" />
              <span>{t('studioChat.ideas.start')}</span>
            </button>
            <button
              type="button"
              className="studio-chat-pop__item"
              onClick={() => setSkills(true)}
            >
              <Glyph name="studio" />
              <span>{t('studioChat.skills')}</span>
              <Glyph name="next" className="studio-chat-pop__on" />
            </button>
          </>
        )}
      </AnchoredMenu>
    </>
  );
}
