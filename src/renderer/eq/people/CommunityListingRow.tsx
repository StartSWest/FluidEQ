/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import type { IDspCatalogEntry } from '../../dsp/dspPresetCatalog';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import listOutcomeKey from './communityListingText';
import {
  loadCommunityListing,
  setCommunityListed,
  useCommunityListing,
  type TListOutcome,
} from './communityListing';

interface ICommunityListingRowProps {
  preset: IDspCatalogEntry;
}

/**
 * In one of the listener's presets' notes: whether it is in Community, what
 * that means, and the quiet press that changes it. Nothing at all for a
 * preset that came from another member's link — it is theirs to share — or
 * on a server that has no Community yet.
 */
const CommunityListingRow = ({ preset }: ICommunityListingRowProps) => {
  const { t } = useTranslation();
  const known = useCommunityListing(preset.id);
  const [working, setWorking] = useState(false);
  const [outcome, setOutcome] = useState<TListOutcome | undefined>(undefined);

  useEffect(() => {
    loadCommunityListing(preset).catch(() => undefined);
  }, [preset]);

  if (known.state === 'unavailable' || known.state === 'theirs') {
    return null;
  }
  const listing = known.state === 'known' ? known.listing : undefined;
  const isListed = listing?.listed === true;
  const isHidden = listing !== undefined && !listing.visible;
  const problem =
    outcome && outcome !== 'listed' && outcome !== 'unlisted'
      ? listOutcomeKey(outcome)
      : undefined;

  let line = t('presetCommunity.notListed');
  if (isHidden) {
    line = t('presetCommunity.hidden');
  } else if (isListed) {
    line = t('presetCommunity.listedHint');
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
            {listing.featured
              ? `${t('presetCommunity.listed')} · ${t('presetCommunity.pick')}`
              : t('presetCommunity.listed')}
          </span>
        )}
      </span>
      <span className="community-listing__line">{line}</span>
      {problem && (
        <span className="community-listing__problem" role="status">
          {t(problem)}
        </span>
      )}
      {!isHidden && (
        <span className="own-preset-notes__actions">
          <button
            type="button"
            className={`button small subtle${working ? ' is-running' : ''}`}
            disabled={working}
            onClick={() => {
              setWorking(true);
              setOutcome(undefined);
              setCommunityListed(preset, !isListed)
                .then(setOutcome)
                .catch(() => setOutcome('offline'))
                .finally(() => setWorking(false));
            }}
          >
            <MenuIcon name={isListed ? 'clear' : 'forum'} />
            {working && t('presetCommunity.listing')}
            {!working && isListed && t('presetCommunity.unlist')}
            {!working && !isListed && t('presetCommunity.list')}
          </button>
        </span>
      )}
    </section>
  );
};

export default CommunityListingRow;
