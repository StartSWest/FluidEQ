/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import MenuIcon from '../../../../icons/MenuIcon';
import { useTranslation } from '../../../../utils/I18nContext';

/**
 * The keys on a draft's card, as `SoundDraftActions` draws them for a song's
 * draft: the real ones act on the listener's own draft.
 */
export default function TourDraftKeys({
  state,
}: {
  /** The side being heard, or that the draft has been kept. */
  state: 'before' | 'draft' | 'kept';
}) {
  const { t } = useTranslation();
  const isBefore = state === 'before';
  if (state === 'kept') {
    return (
      <div className="sound-card__actions">
        <span className="sound-card__spring" />
        <button type="button" className="button small subtle">
          <MenuIcon name="play" />
          {t('soundChat.draft.playThis')}
        </button>
      </div>
    );
  }
  return (
    <div className="sound-card__actions">
      <div className="segmented">
        <button
          type="button"
          className={`segmented__option${isBefore ? ' is-selected' : ''}`}
        >
          {t('soundChat.draft.hearBefore')}
        </button>
        <button
          type="button"
          className={`segmented__option${isBefore ? '' : ' is-selected'}`}
        >
          {t('soundChat.draft.hearDraft')}
        </button>
      </div>
      <button
        type="button"
        className="button small subtle sound-card__mark"
        aria-label={t('soundChat.draft.asPreset')}
        disabled={isBefore}
      >
        <MenuIcon name="duplicate" />
      </button>
      <button type="button" className="button small" disabled={isBefore}>
        <MenuIcon name="save" />
        {t('soundChat.draft.keepSong')}
      </button>
    </div>
  );
}
