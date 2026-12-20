/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId, type ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n';
import { PROJECT_STARTS, type TProjectStart } from 'common/studioProjectStart';
import { useTranslation } from '../utils/I18nContext';

const WORDS: Record<
  TProjectStart,
  { name: TranslationKey; about: TranslationKey }
> = {
  template: { name: 'studio.new.template', about: 'studio.new.templateAbout' },
  blank: { name: 'studio.new.blank', about: 'studio.new.blankAbout' },
};

/** The template's orb and bars, in the colours the template is drawn in. */
const TemplatePicture = () => {
  const id = useId();
  return (
    <svg viewBox="0 0 160 64" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0c22" />
          <stop offset="1" stopColor="#4a1d4f" />
        </linearGradient>
        <radialGradient id={`${id}orb`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ffd7ec" />
          <stop offset="0.5" stopColor="#ff5c9d" />
          <stop offset="1" stopColor="#8f2f74" />
        </radialGradient>
      </defs>
      <rect width="160" height="64" fill={`url(#${id}sky)`} />
      <circle cx="80" cy="27" r="24" fill="#ff5c9d" opacity="0.18" />
      <circle cx="80" cy="27" r="16" fill={`url(#${id}orb)`} />
      <g fill="#9fe6ff">
        {[5, 8, 12, 9, 15, 22, 17, 12, 19, 13, 9, 14, 10, 7, 4].map(
          (height, index) => (
            <rect
              // eslint-disable-next-line react/no-array-index-key -- a drawing's bars, which never move
              key={index}
              x={6 + index * 10}
              y={50 - height}
              width="7"
              height={height}
              rx="1"
              opacity="0.9"
            />
          ),
        )}
      </g>
      <rect y="50" width="160" height="14" fill="#0a0c22" opacity="0.85" />
    </svg>
  );
};

/** An empty screen, waiting. */
const BlankPicture = () => (
  <svg viewBox="0 0 160 64" aria-hidden>
    <rect
      className="studio-new__blank-edge"
      x="1.5"
      y="1.5"
      width="157"
      height="61"
      rx="5"
    />
    <path className="studio-new__blank-plus" d="M80 23v18M71 32h18" />
  </svg>
);

const PICTURE: Record<TProjectStart, ReactNode> = {
  template: <TemplatePicture />,
  blank: <BlankPicture />,
};

interface IStudioNewProjectStartProps {
  value: TProjectStart;
  disabled: boolean;
  onChange: (value: TProjectStart) => void;
}

/** What a new project starts with: the template, or nothing. */
export default function StudioNewProjectStart({
  value,
  disabled,
  onChange,
}: IStudioNewProjectStartProps) {
  const { t } = useTranslation();
  const group = useId();
  return (
    <div className="studio-new__field">
      <span className="studio-new__label" id={`${group}label`}>
        {t('studio.new.start')}
      </span>
      <div
        className="studio-new__starts"
        role="radiogroup"
        aria-labelledby={`${group}label`}
      >
        {PROJECT_STARTS.map((start) => (
          <label
            key={start}
            className="studio-new__start"
            htmlFor={`${group}${start}`}
          >
            <input
              id={`${group}${start}`}
              type="radio"
              name={group}
              checked={value === start}
              disabled={disabled}
              aria-describedby={`${group}${start}about`}
              aria-label={t(WORDS[start].name)}
              onChange={() => onChange(start)}
            />
            <span className="studio-new__start-picture">{PICTURE[start]}</span>
            <span className="studio-new__start-name">
              {t(WORDS[start].name)}
            </span>
            <span
              className="studio-new__start-about"
              id={`${group}${start}about`}
            >
              {t(WORDS[start].about)}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
