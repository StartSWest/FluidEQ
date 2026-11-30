/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import PresetCurveSpark from '../ownPresets/PresetCurveSpark';
import { rackStageNames } from '../ownPresets/share/presetShareText';
import ForumPostPanel from './ForumPostPanel';
import type { IPeoplePreset } from './peoplePresets';
import shareDay from './peopleText';

type TAddState = 'idle' | 'adding' | 'added';

interface IPeoplePresetNotesProps {
  preset: IPeoplePreset;
  isTrying: boolean;
  canTry: boolean;
  /** One of the listener's presets already came from this post. */
  isInYours: boolean;
  /** The listener posted it: theirs already, nothing to add. */
  isOwn: boolean;
  isDisabled: boolean;
  onAdd: () => Promise<void>;
}

/**
 * Beside the grid, for a Featured or Community preset: what it is — a pick
 * or Community's, its name, who posted it and when — its curve, its rack's
 * stages as chips and what the trial says; Add to my presets, the loud one,
 * the press this pane is for; then its post on the forum, with its likes,
 * its newest comments, Like, Review and Report (`ForumPostPanel`).
 *
 * Keyed by its preset in the tab, so a press's answer ("Added") belongs to
 * the preset it was made on and goes with it.
 */
const PeoplePresetNotes = ({
  preset,
  isTrying,
  canTry,
  isInYours,
  isOwn,
  isDisabled,
  onAdd,
}: IPeoplePresetNotesProps) => {
  const { t, locale } = useTranslation();
  const [adding, setAdding] = useState<TAddState>('idle');
  const bands = preset.curve?.bands.filter((band) => band.enabled).length ?? 0;
  const stages = rackStageNames(preset.settings, t);
  const isKept = isInYours || adding === 'added';

  return (
    <>
      <div className="eq-preset-tab__about people-notes__about">
        <span className="eq-preset-tab__eyebrow">
          {preset.featured
            ? t('presetCommunity.pick')
            : t('presetCommunity.community')}
        </span>
        <strong>{preset.name}</strong>
        <span>
          {t('presetCommunity.byline', {
            author: preset.author,
            date: shareDay(preset.at, locale),
          })}
        </span>
      </div>
      {bands > 0 && (
        <div className="own-preset-notes__curve">
          <PresetCurveSpark curve={preset.curve} size="wide" />
        </div>
      )}
      <ul className="preset-share-card__stages people-notes__chips">
        {bands > 0 && (
          <li className="preset-share-card__chip is-curve">
            {t('presetShare.chip.curve', { count: bands })}
          </li>
        )}
        {stages.map((stage) => (
          <li key={stage} className="preset-share-card__chip">
            {stage}
          </li>
        ))}
        {bands === 0 && stages.length === 0 && (
          <li className="preset-share-card__chip">
            {t('presetShare.chip.flat')}
          </li>
        )}
      </ul>
      {(isTrying || (!canTry && !isKept)) && (
        <p className="people-notes__note">
          {isTrying
            ? t('presetCommunity.trying')
            : t('presetCommunity.cantTry')}
        </p>
      )}
      <div className="own-preset-notes__actions">
        <button
          type="button"
          className={`button small${adding === 'adding' ? ' is-running' : ''}`}
          disabled={isDisabled || isKept || adding === 'adding'}
          onClick={() => {
            setAdding('adding');
            onAdd()
              .then(() => setAdding('added'))
              .catch(() => setAdding('idle'));
          }}
        >
          <MenuIcon name={isKept ? 'check' : 'download'} />
          {isKept && adding === 'added' && t('presetShare.card.added')}
          {isKept && adding !== 'added' && t('presetCommunity.inYours')}
          {!isKept && t('presetShare.card.add')}
        </button>
      </div>
      <ForumPostPanel post={preset.post} url={preset.url} isOwn={isOwn} />
    </>
  );
};

export default PeoplePresetNotes;
