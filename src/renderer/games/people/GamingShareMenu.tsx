/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { IYoursGamingProfile } from '../../../common/gaming';
import PresetMenu from '../../eq/presetCard/PresetMenu';
import { useTranslation } from '../../utils/I18nContext';
import useGamingShare from './useGamingShare';

interface IGamingShareMenuProps {
  profile: IYoursGamingProfile;
  /** The games that took a copy of it: what Made for starts as. */
  usedBy: readonly string[];
}

const Caret = () => (
  <svg
    className="gaming-share__caret"
    viewBox="0 0 12 12"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3 4.5l3 3 3-3" />
  </svg>
);

/**
 * Share on one of the listener's own Gaming profiles' cards: every way out
 * in one menu (`useGamingShare`), and what a press came to said under the
 * button, where the press was.
 */
const GamingShareMenu = ({ profile, usedBy }: IGamingShareMenuProps) => {
  const { t } = useTranslation();
  const [isOpen, setOpen] = useState(false);
  const { items, said, isDone, isWorking } = useGamingShare(profile, usedBy);

  return (
    <span className="gaming-share">
      <PresetMenu
        subject={profile.name}
        label={t('gamingShare.menu.label')}
        items={items}
        isOpen={isOpen}
        onOpenChange={setOpen}
        buttonClassName={`button small subtle gaming-share__button${
          isWorking ? ' is-running' : ''
        }`}
        menuClassName="gaming-share-menu"
        buttonContent={
          <>
            <span>{t('gamingShare.menu.label')}</span>
            <Caret />
          </>
        }
      />
      {said && (
        <span
          className={`gaming-share__said${isDone ? ' is-done' : ''}`}
          role="status"
        >
          {said}
        </span>
      )}
    </span>
  );
};

export default GamingShareMenu;
