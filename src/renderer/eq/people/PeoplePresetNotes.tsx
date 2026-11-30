/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import { sharedPresetPageUrl } from '../../../common/presetShare/sharedPresetLink';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import PresetCurveSpark from '../ownPresets/PresetCurveSpark';
import { rackStageNames } from '../ownPresets/share/presetShareText';
import PeopleLikes from './PeopleLikes';
import type { IPeoplePreset } from './peoplePresets';

/** The day a preset was shared, the year only when it is not this one. */
const shareDay = (at: string, locale: string): string => {
  const day = new Date(at);
  const sameYear = day.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(day);
};

type TAddState = 'idle' | 'adding' | 'added';

interface IPeoplePresetNotesProps {
  preset: IPeoplePreset;
  isTrying: boolean;
  canTry: boolean;
  /** One of the listener's presets already came from this link. */
  isInYours: boolean;
  isReported: boolean;
  isDisabled: boolean;
  onAdd: () => Promise<void>;
  onReport: () => void;
}

/**
 * Beside the grid, for a Featured or Community preset: what it is — a pick
 * or Community's, its name, who shared it and when — its curve as it plays,
 * its rack's stages as chips and its likes; then the presses. Add to my
 * presets is the loud one, the one this pane is for; Copy link and Report
 * are quiet beside and under it. While it plays on trial the line beside the
 * likes says so, and that the listener's own sound comes back.
 *
 * Keyed by its preset in the tab, so a press's answer ("Link copied",
 * "Added") belongs to the preset it was made on and goes with it.
 */
const PeoplePresetNotes = ({
  preset,
  isTrying,
  canTry,
  isInYours,
  isReported,
  isDisabled,
  onAdd,
  onReport,
}: IPeoplePresetNotesProps) => {
  const { t, locale } = useTranslation();
  const [adding, setAdding] = useState<TAddState>('idle');
  const [isCopied, setCopied] = useState(false);
  const bands = preset.curve?.bands.filter((band) => band.enabled).length ?? 0;
  const stages = rackStageNames(preset.settings, t);
  const author = preset.author ?? t('presetCommunity.member');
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
            author,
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
      <div className="people-notes__likes">
        <PeopleLikes count={preset.likes} isPill />
        {isTrying && (
          <span className="people-notes__note">
            {t('presetCommunity.trying')}
          </span>
        )}
        {!canTry && !isKept && (
          <span className="people-notes__note">
            {t('presetCommunity.cantTry')}
          </span>
        )}
      </div>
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
        <button
          type="button"
          className="button small subtle"
          onClick={() => {
            navigator.clipboard
              .writeText(sharedPresetPageUrl(preset.sharedId))
              .then(() => setCopied(true))
              .catch(() => setCopied(false));
          }}
        >
          <MenuIcon name={isCopied ? 'check' : 'copyText'} />
          {isCopied
            ? t('presetCommunity.linkCopied')
            : t('presetCommunity.copyLink')}
        </button>
      </div>
      <button
        type="button"
        className="button small subtle people-notes__report"
        disabled={isReported}
        onClick={onReport}
      >
        <MenuIcon name="flag" />
        {isReported
          ? t('presetCommunity.reported')
          : t('presetCommunity.report')}
      </button>
    </>
  );
};

export default PeoplePresetNotes;
