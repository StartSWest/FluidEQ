/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import type { IDspCatalogEntry } from '../../dsp/dspPresetCatalog';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import listOutcomeKey, { isListDone } from './communityListingText';
import {
  showInCommunity,
  soundChanged,
  takeOutOfCommunity,
  updateInCommunity,
  type TListOutcome,
} from './communityListing';

interface ICommunityListingRowProps {
  preset: IDspCatalogEntry;
}

type TPress = 'show' | 'take-out' | 'update';

/**
 * In one of the listener's presets' notes: whether it is in Community — a
 * post of theirs on the forum's Presets board — what that means, and the
 * quiet presses that change it: Show in Community, Take out of Community,
 * and Update in Community once the preset has been edited since it was
 * posted. Nothing at all for a preset that came from somebody else's post:
 * it is theirs to share, and its notes show their post instead.
 */
const CommunityListingRow = ({ preset }: ICommunityListingRowProps) => {
  const { t } = useTranslation();
  const [working, setWorking] = useState<TPress | undefined>(undefined);
  const [outcome, setOutcome] = useState<TListOutcome | undefined>(undefined);
  const [isChanged, setChanged] = useState(false);
  const kept = preset.forumPost;
  const isListed = kept?.own === true && kept.out !== true;

  useEffect(() => {
    let current = true;
    soundChanged(preset)
      .then((changed) => {
        if (current) {
          setChanged(changed);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [preset]);

  if (kept && !kept.own) {
    return null;
  }

  const press = (which: TPress) => {
    const run = {
      show: () => showInCommunity(preset, t),
      'take-out': () => takeOutOfCommunity(preset),
      update: () => updateInCommunity(preset),
    }[which];
    setWorking(which);
    setOutcome(undefined);
    run()
      .then(setOutcome)
      .catch(() => setOutcome('offline'))
      .finally(() => setWorking(undefined));
  };

  // A press's own answer, said where it was pressed; a success is said by
  // the state line above it, so only what went otherwise stands here.
  const problem = outcome && !isListDone(outcome) ? outcome : undefined;
  let line = t('presetCommunity.notListed');
  if (isListed) {
    line = isChanged
      ? t('presetCommunity.changed')
      : t('presetCommunity.listedHint');
  }

  const isToggling = working === 'show' || working === 'take-out';
  let toggleLabel = isListed
    ? t('presetCommunity.unlist')
    : t('presetCommunity.list');
  if (isToggling) {
    toggleLabel = t('presetCommunity.listing');
  }

  return (
    <section className="community-listing" aria-live="polite">
      <span className="community-listing__head">
        <span className="eq-preset-tab__eyebrow">
          {t('presetCommunity.community')}
        </span>
        {isListed && (
          <span className="community-listing__state">
            <MenuIcon name="check" />
            {t('presetCommunity.listed')}
          </span>
        )}
      </span>
      <span className="community-listing__line">{line}</span>
      {problem && (
        <span className="community-listing__problem" role="status">
          {t(listOutcomeKey(problem))}
        </span>
      )}
      <span className="own-preset-notes__actions">
        {isListed && isChanged && (
          <button
            type="button"
            className={`button small${working === 'update' ? ' is-running' : ''}`}
            disabled={working !== undefined}
            onClick={() => press('update')}
          >
            <MenuIcon name="upload" />
            {working === 'update'
              ? t('presetCommunity.listing')
              : t('presetCommunity.update')}
          </button>
        )}
        <button
          type="button"
          className={`button small subtle${isToggling ? ' is-running' : ''}`}
          disabled={working !== undefined}
          onClick={() => press(isListed ? 'take-out' : 'show')}
        >
          <MenuIcon name={isListed ? 'clear' : 'forum'} />
          {toggleLabel}
        </button>
      </span>
    </section>
  );
};

export default CommunityListingRow;
