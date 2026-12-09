/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../../utils/I18nContext';
import Dropdown from '../../widgets/Dropdown';

/**
 * The chat's message box's model pick and effort dots, as drawings: the
 * real ones ask the app for the reader's own models and keep the reader's
 * own picks, which a picture must neither show nor change. Shared by the
 * Studio chapter's bench (`studioFigures.tsx`) and What's New's Tune with
 * AI, which cannot import that bench: it reaches the Plus pages, and they
 * reach What's New.
 */

const nothing = () => undefined;

/** The five effort dots, Low to Max, as `StudioChatEffortDots` draws them. */
const EFFORT_DOTS = [
  'studioChat.effortLow',
  'studioChat.effortMedium',
  'studioChat.effortHigh',
  'studioChat.effortXhigh',
  'studioChat.effortMax',
] as const;
const EFFORT_AT = 1;

/** The box's model pick, closed on Default (`ClaudeModelPick`). */
export const ModelPick = () => {
  const { t } = useTranslation();
  const label = t('studioChat.modelDefault');
  return (
    <Dropdown
      name={t('studioChat.model')}
      className="studio-chat__model"
      menuClassName="studio-chat__model-menu"
      placement="up"
      isDisabled={false}
      value="default"
      options={[{ value: 'default', label, display: label }]}
      handleChange={nothing}
    />
  );
};

/** The box's effort dots on Medium (`StudioChatEffortDots`). */
export const EffortDots = () => {
  const { t } = useTranslation();
  return (
    <div className="studio-chat__effort" title={t('studioChat.effortHint')}>
      <div
        className="studio-chat__effort-dots"
        role="radiogroup"
        aria-label={t('studioChat.effort')}
      >
        {EFFORT_DOTS.map((word, index) => (
          <button
            key={word}
            type="button"
            role="radio"
            aria-checked={index === EFFORT_AT}
            aria-label={t(word)}
            className={index <= EFFORT_AT ? 'is-lit' : undefined}
            tabIndex={index === EFFORT_AT ? 0 : -1}
          />
        ))}
      </div>
      <span className="studio-chat__effort-name" aria-hidden="true">
        {t(EFFORT_DOTS[EFFORT_AT])}
      </span>
    </div>
  );
};
