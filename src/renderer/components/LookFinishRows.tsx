/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n';
import {
  BODY_CUTS,
  BODY_FINISHES,
  GRAPH_PARTICLES,
  MAX_CUT_SIZE,
  MAX_PARTICLE_AMOUNT,
  MAX_PULSE,
  MIN_CUT_SIZE,
  MIN_PARTICLE_AMOUNT,
  MIN_PULSE,
  type IGraphFinish,
  type TBodyCut,
  type TBodyFinish,
  type TGraphParticles,
} from 'common/graphFinish';
import { useTranslation } from '../utils/I18nContext';
import { SettingRow, SettingSlider } from './LookDesignerParts';

/**
 * The look designer's rows for how a figure is built up and how it answers
 * the music (`graphFinish.ts`): the body's cut and its light, while the form
 * has a body and is filled, and the beat's flare and the particles on every
 * form the page paints. Each choice carries a small drawing of itself, so
 * five words in German still say which one is which at a glance.
 */

/** A choice's little drawing, in the pill's own ink. */
const GLYPHS: Record<TBodyCut | TBodyFinish | TGraphParticles, ReactNode> = {
  none: <rect x="3" y="4" width="10" height="9" rx="1" />,
  flat: <rect x="3" y="4" width="10" height="9" rx="1" />,
  segments: (
    <>
      <rect x="3" y="11" width="10" height="2" />
      <rect x="3" y="7.5" width="10" height="2" />
      <rect x="3" y="4" width="10" height="2" />
    </>
  ),
  pixels: (
    <>
      <rect x="3" y="10" width="4" height="3" />
      <rect x="9" y="10" width="4" height="3" />
      <rect x="3" y="5.5" width="4" height="3" />
      <rect x="9" y="5.5" width="4" height="3" />
    </>
  ),
  lamps: (
    <>
      <circle cx="5" cy="11.5" r="1.7" />
      <circle cx="11" cy="11.5" r="1.7" />
      <circle cx="5" cy="6" r="1.7" />
      <circle cx="11" cy="6" r="1.7" />
    </>
  ),
  strata: (
    <>
      <rect x="3" y="4" width="10" height="9" rx="1" opacity="0.45" />
      <rect x="3" y="6.5" width="10" height="1" />
      <rect x="3" y="9.5" width="10" height="1" />
    </>
  ),
  glass: (
    <>
      <rect x="3" y="4" width="10" height="9" rx="1" opacity="0.45" />
      <rect x="4" y="5" width="8" height="2.2" rx="1" />
    </>
  ),
  satin: (
    <>
      <rect x="3" y="4" width="10" height="9" rx="2.5" opacity="0.45" />
      <rect x="3" y="4" width="10" height="4" rx="2" opacity="0.7" />
    </>
  ),
  sheen: (
    <>
      <rect x="3" y="4" width="10" height="9" rx="1" opacity="0.45" />
      <path d="M7 4h2.6l-2 9H5z" />
    </>
  ),
  sparks: (
    <path d="M8 2.5v3.5M8 10v3.5M2.5 8H6M10 8h3.5M4.3 4.3l2 2M9.7 9.7l2 2M11.7 4.3l-2 2M6.3 9.7l-2 2" />
  ),
  motes: (
    <>
      <circle cx="5" cy="10.5" r="1.6" />
      <circle cx="10.5" cy="7" r="2.1" />
      <circle cx="7" cy="4" r="1.1" />
    </>
  ),
  flakes: (
    <path d="M8 2.5l1.2 4.3L13.5 8l-4.3 1.2L8 13.5 6.8 9.2 2.5 8l4.3-1.2z" />
  ),
};

const Glyph = ({ name }: { name: keyof typeof GLYPHS }) => (
  <svg
    aria-hidden
    className={`look-finish__glyph look-finish__glyph--${name === 'sparks' ? 'stroke' : 'fill'}`}
    viewBox="0 0 16 16"
    width="14"
    height="14"
  >
    {GLYPHS[name]}
  </svg>
);

interface IChoiceRowProps<T extends keyof typeof GLYPHS> {
  label: string;
  choices: readonly T[];
  value: T;
  word: (choice: T) => string;
  onChoose: (choice: T) => void;
}

const ChoiceRow = <T extends keyof typeof GLYPHS>({
  label,
  choices,
  value,
  word,
  onChoose,
}: IChoiceRowProps<T>) => (
  <div className="look-designer__row">
    <span className="look-designer__caption">
      <span>{label}</span>
    </span>
    <div
      className="look-designer__choice look-designer__choice--wrap"
      role="group"
      aria-label={label}
    >
      {choices.map((choice) => (
        <button
          key={choice}
          type="button"
          className={`look-designer__pill look-finish__pill${
            value === choice ? ' is-on' : ''
          }`}
          aria-pressed={value === choice}
          onClick={() => onChoose(choice)}
        >
          <Glyph name={choice} />
          <span>{word(choice)}</span>
        </button>
      ))}
    </div>
  </div>
);

interface ILookFinishRowsProps {
  tuning: IGraphFinish;
  /** The body's rows: a form with a body, filled. */
  showsBody: boolean;
  /** The music's rows: a form the page paints. */
  showsMusic: boolean;
  onChange: (patch: Partial<IGraphFinish>) => void;
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

const LookFinishRows = ({
  tuning,
  showsBody,
  showsMusic,
  onChange,
}: ILookFinishRowsProps) => {
  const { t } = useTranslation();
  return (
    <>
      {showsBody && (
        <>
          <ChoiceRow
            label={t('look.cut')}
            choices={BODY_CUTS}
            value={tuning.cut}
            word={(choice) => t(`look.cut.${choice}` as TranslationKey)}
            onChoose={(cut) => onChange({ cut })}
          />
          {tuning.cut !== 'none' && (
            <SettingRow
              id="look-designer-cut-size"
              label={t('look.cutSize')}
              value={`${tuning.cutSize} px`}
            >
              <SettingSlider
                id="look-designer-cut-size"
                min={MIN_CUT_SIZE}
                max={MAX_CUT_SIZE}
                value={tuning.cutSize}
                onChange={(cutSize) => onChange({ cutSize })}
              />
            </SettingRow>
          )}
          <ChoiceRow
            label={t('look.finish')}
            choices={BODY_FINISHES}
            value={tuning.finish}
            word={(choice) => t(`look.finish.${choice}` as TranslationKey)}
            onChoose={(finish) => onChange({ finish })}
          />
        </>
      )}
      {showsMusic && (
        <>
          <SettingRow
            id="look-designer-pulse"
            label={t('look.pulse')}
            value={tuning.pulse > 0 ? percent(tuning.pulse) : t('look.off')}
            hint={t('look.pulseHint')}
          >
            <SettingSlider
              id="look-designer-pulse"
              min={MIN_PULSE}
              max={MAX_PULSE}
              step={0.05}
              value={tuning.pulse}
              onChange={(pulse) => onChange({ pulse })}
            />
          </SettingRow>
          <ChoiceRow
            label={t('look.particles')}
            choices={GRAPH_PARTICLES}
            value={tuning.particles}
            word={(choice) => t(`look.particles.${choice}` as TranslationKey)}
            onChoose={(particles) => onChange({ particles })}
          />
          {tuning.particles !== 'none' && (
            <SettingRow
              id="look-designer-particle-amount"
              label={t('look.particleAmount')}
              value={percent(tuning.particleAmount)}
            >
              <SettingSlider
                id="look-designer-particle-amount"
                min={MIN_PARTICLE_AMOUNT}
                max={MAX_PARTICLE_AMOUNT}
                step={0.05}
                value={tuning.particleAmount}
                onChange={(particleAmount) => onChange({ particleAmount })}
              />
            </SettingRow>
          )}
        </>
      )}
    </>
  );
};

export default LookFinishRows;
