/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import type { TranslationKey } from '../../common/i18n/en';
import {
  SOUND_BAND_HZ,
  type ISoundDraftCard,
  type ISoundFigures,
  type ISoundMeasureCard,
  type ISoundProfile,
  type TSoundBasis,
  type TSoundCard,
} from '../../common/soundChat/soundChat';
import { useTranslation } from '../utils/I18nContext';
import { useSoundChat } from './soundChatStore';
import SoundDraftActions, { SoundDraftAgain } from './SoundDraftActions';
import '../styles/SoundCard.scss';

/**
 * A sound tool's card in the chat, drawn from the very answer the assistant
 * was handed: a measurement's spectrum and figures, a draft's changes row by
 * row, a preset saved.
 */

const BASIS_WORDS: Record<TSoundBasis, TranslationKey> = {
  measured: 'soundChat.basis.measured',
  heard: 'soundChat.basis.heard',
  notes: 'soundChat.basis.notes',
  knowledge: 'soundChat.basis.knowledge',
};

export function SoundBasis({ basis }: { basis: TSoundBasis }) {
  const { t } = useTranslation();
  return (
    <span className={`sound-card__basis is-${basis}`}>
      {t(BASIS_WORDS[basis])}
    </span>
  );
}

const WIDTH = 360;
const HEIGHT = 104;
const DIFF = 44;
const xOf = (hz: number) => (Math.log(hz / 20) / Math.log(1000)) * WIDTH;

/** The spectrum, and under it how the same sound differs through the profile. */
function Spectrum({ card }: { card: ISoundMeasureCard }) {
  const { t } = useTranslation();
  const { spectrumDb } = card.figures;
  const through = card.through?.spectrumDb;
  const heard = [...spectrumDb, ...(through ?? [])].filter(
    (level) => level > -110,
  );
  const top = Math.ceil((Math.max(...heard, -60) + 3) / 6) * 6;
  const floor = top - 60;
  const yOf = (level: number) =>
    HEIGHT - ((Math.max(level, floor) - floor) / (top - floor)) * HEIGHT;
  const line = (levels: readonly number[]) =>
    levels
      .map(
        (level, index) =>
          `${index === 0 ? 'M' : 'L'}${xOf(SOUND_BAND_HZ[index]).toFixed(1)} ${yOf(level).toFixed(1)}`,
      )
      .join(' ');
  const area = `${line(spectrumDb)} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`;
  const middle = HEIGHT + DIFF / 2;
  return (
    <svg
      className="sound-card__spectrum"
      viewBox={`0 0 ${WIDTH} ${through ? HEIGHT + DIFF : HEIGHT}`}
      role="img"
      aria-label={t('soundChat.measure.spectrum', { title: card.title })}
    >
      {[100, 1000, 10000].map((hz) => (
        <g key={hz}>
          <line
            className="sound-card__rule"
            x1={xOf(hz)}
            x2={xOf(hz)}
            y1={0}
            y2={HEIGHT}
          />
          <text className="sound-card__tick" x={xOf(hz) + 3} y={HEIGHT - 4}>
            {hz >= 1000 ? `${hz / 1000}k` : hz}
          </text>
        </g>
      ))}
      <path className="sound-card__area" d={area} />
      <path className="sound-card__line" d={line(spectrumDb)} />
      {through && (
        <>
          <path className="sound-card__through" d={line(through)} />
          <line
            className="sound-card__rule is-zero"
            x1={0}
            x2={WIDTH}
            y1={middle}
            y2={middle}
          />
          {through.map((level, index) => {
            // Up: the profile adds here. Down: it takes away.
            const moved = level - spectrumDb[index];
            const tall = Math.min(DIFF / 2 - 3, Math.abs(moved) * 4);
            return (
              <rect
                // eslint-disable-next-line react/no-array-index-key -- the bands are fixed: index is the band
                key={index}
                className={`sound-card__moved${moved < 0 ? ' is-down' : ''}`}
                x={xOf(SOUND_BAND_HZ[index]) - 3.4}
                y={moved > 0 ? middle - tall : middle}
                width={6.8}
                height={tall}
                rx={1}
              />
            );
          })}
        </>
      )}
    </svg>
  );
}

const FIGURES: readonly {
  key: keyof ISoundFigures;
  label: TranslationKey;
  unit: string;
}[] = [
  { key: 'integratedLufs', label: 'soundChat.measure.loudness', unit: 'LUFS' },
  { key: 'truePeakDbtp', label: 'soundChat.measure.truePeak', unit: 'dBTP' },
  { key: 'crestDb', label: 'soundChat.measure.crest', unit: 'dB' },
  { key: 'rangeLu', label: 'soundChat.measure.range', unit: 'LU' },
];

const MINUS = String.fromCharCode(0x2212);
const said = (value: number) =>
  value < 0 ? `${MINUS}${Math.abs(value).toFixed(1)}` : value.toFixed(1);

function MeasureCard({ card }: { card: ISoundMeasureCard }) {
  const { t } = useTranslation();
  const shown = FIGURES.filter(
    ({ key }) => typeof card.figures[key] === 'number',
  );
  const who = [card.artist, card.album].filter(Boolean).join(' · ');
  return (
    <div className="sound-card">
      <div className="sound-card__head">
        <strong>{card.title}</strong>
        {who && <span className="sound-card__who">{who}</span>}
        <SoundBasis basis={card.basis} />
      </div>
      <Spectrum card={card} />
      {card.through && (
        <p className="sound-card__legend">
          <span className="is-song">{t('soundChat.measure.legendSong')}</span>
          <span className="is-through">
            {t('soundChat.measure.legendThrough')}
          </span>
        </p>
      )}
      {shown.length > 0 && (
        <dl className="sound-card__figures">
          {shown.map(({ key, label, unit }) => {
            const through = card.through?.[key];
            return (
              <div key={key}>
                <dt>{t(label)}</dt>
                <dd>
                  {said(card.figures[key] as number)}
                  <small>{unit}</small>
                </dd>
                {typeof through === 'number' && (
                  <span
                    className="sound-card__through-value"
                    // The white line of the legend, beside its figure.
                    title={t('soundChat.measure.through', {
                      value: said(through),
                    })}
                  >
                    {said(through)}
                  </span>
                )}
              </div>
            );
          })}
        </dl>
      )}
    </div>
  );
}

/** Two drafts are one when they sound the same: rack and Curve alike. */
const sameSound = (a: ISoundProfile, b: ISoundProfile): boolean => {
  const { presetId: _a, modifiedFrom: _am, ...one } = a.settings;
  const { presetId: _b, modifiedFrom: _bm, ...other } = b.settings;
  return (
    JSON.stringify([one, a.curve ?? null]) ===
    JSON.stringify([other, b.curve ?? null])
  );
};

function DraftCard({
  card,
  actions,
  keys,
  figure,
}: {
  card: ISoundDraftCard;
  actions: boolean;
  keys?: ReactNode;
  figure?: ReactNode;
}) {
  const { t } = useTranslation();
  const { kept } = useSoundChat();
  // The draft that is the chat's now has Before, Draft and Keep; an earlier
  // one has its own key, which makes it the chat's draft again. Drafts of
  // one preset share its name, so a card is told from the next by its sound.
  const playing =
    kept?.kind === 'draft' &&
    kept.profile.name === card.name &&
    (card.profile === undefined || sameSound(kept.profile, card.profile));
  return (
    <div className="sound-card is-draft">
      <div className="sound-card__head">
        <strong>{card.name}</strong>
        {card.from && (
          <span className="sound-card__who">
            {t('soundChat.draft.from', { name: card.from })}
          </span>
        )}
        <SoundBasis basis={card.basis} />
      </div>
      {figure}
      <ul className="sound-card__rows">
        {card.rows.map((row) => (
          <li key={`${row.what}/${row.detail ?? ''}`}>
            <span className="sound-card__what">
              {row.what}
              {row.detail && <small>{row.detail}</small>}
            </span>
            <span className={`sound-card__move${row.down ? ' is-down' : ''}`}>
              <s>{row.from}</s>
              <i aria-hidden="true">→</i>
              {row.to}
            </span>
            {row.why && <span className="sound-card__why">{row.why}</span>}
          </li>
        ))}
      </ul>
      <p className="sound-card__check">
        {card.check ? (
          <>
            <span>
              {t('soundChat.draft.checked', { title: card.check.title })}
            </span>
            <b>
              {t('soundChat.draft.peak', {
                value: said(card.check.truePeakDbtp),
              })}
            </b>
            <b>
              {t('soundChat.draft.level', {
                value: said(card.check.againstBeforeLu),
              })}
            </b>
            <span>
              {t('soundChat.draft.crest', { value: said(card.check.crestDb) })}
            </span>
          </>
        ) : (
          <span>{t('soundChat.draft.unchecked')}</span>
        )}
      </p>
      {card.curveOnly && (
        <p className="sound-card__note">{t('soundChat.draft.curveOnly')}</p>
      )}
      {actions && playing && <SoundDraftActions />}
      {actions && !playing && card.profile && (
        <SoundDraftAgain profile={card.profile} />
      )}
      {keys}
    </div>
  );
}

export default function SoundStepCard({
  card,
  actions = true,
  keys,
  figure,
}: {
  card: TSoundCard;
  /**
   * Whether a draft's card carries its own keys. Smart EQ's pane keeps
   * them at its foot, where a long card does not scroll them away.
   */
  actions?: boolean;
  /** Keys drawn in their place, by What's New's picture of a draft. */
  keys?: ReactNode;
  /** Drawn under a draft's head: the pane for an AI of the member's own draws its Curve. */
  figure?: ReactNode;
}) {
  const { t } = useTranslation();
  if (card.card === 'measure') {
    return <MeasureCard card={card} />;
  }
  if (card.card === 'draft') {
    return (
      <DraftCard card={card} actions={actions} keys={keys} figure={figure} />
    );
  }
  return (
    <p className="sound-card is-kept" role="status">
      {t('soundChat.draft.kept', { name: card.name })}
      <span>{t('soundChat.draft.keptWhere')}</span>
    </p>
  );
}
