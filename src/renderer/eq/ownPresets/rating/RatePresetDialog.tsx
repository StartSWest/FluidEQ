/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { TranslationKey } from 'common/i18n';
import {
  REVIEW_WORDS_MAX,
  cleanReviewWords,
  reviewWordsProblem,
  type IPresetRating,
  type TPresetRatingAct,
  type TStars,
} from '../../../../common/presetShare/presetRatings';
import { requestAccountPanel } from '../../../account/accountPanel';
import DialogFrame from '../../../components/DialogFrame';
import MenuIcon from '../../../icons/MenuIcon';
import { useTranslation } from '../../../utils/I18nContext';
import useModalKeys from '../../../utils/useModalKeys';
import refusalKey from './presetRatingText';
// The gallery's dialog parts: its backdrop, field label and error line.
import '../../../styles/Gallery.scss';

const STAR_WORDS: Record<TStars, TranslationKey> = {
  1: 'presetRating.star.1',
  2: 'presetRating.star.2',
  3: 'presetRating.star.3',
  4: 'presetRating.star.4',
  5: 'presetRating.star.5',
};
const FIVE: readonly TStars[] = [1, 2, 3, 4, 5];

interface IRatePresetDialogProps {
  sharedId: string;
  name: string;
  /** What the listener gave before, to change; null for a first rating. */
  mine: IPresetRating['mine'];
  /** `changed` is true once the server took a rating or its removal. */
  onClose: (changed: boolean) => void;
}

/**
 * Rating a shared preset: one to five stars and, if the listener wants, a few
 * words — 280 characters, one line, no addresses, which the window says
 * before the server would. The words show beside the account's name, in
 * FluidEQ and on the preset's page at fluideq.com, and the dialog says so.
 * A rating given before opens as it was, with its removal beside it.
 */
const RatePresetDialog = ({
  sharedId,
  name,
  mine,
  onClose,
}: IRatePresetDialogProps) => {
  const { t, locale } = useTranslation();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const wordsId = useId();
  const [stars, setStars] = useState<TStars | undefined>(mine?.stars);
  const [hovered, setHovered] = useState<TStars>();
  const [words, setWords] = useState(mine?.words ?? '');
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<TranslationKey>();
  const cancel = useCallback(() => onClose(false), [onClose]);
  useModalKeys(surfaceRef, firstRef, { busy: sending, onCancel: cancel });

  const problem = reviewWordsProblem(words);
  const { length } = Array.from(cleanReviewWords(words));
  const numbers = new Intl.NumberFormat(locale);
  const shown = hovered ?? stars;

  const settle = (sent: Promise<TPresetRatingAct>) => {
    setSending(true);
    setFailure(undefined);
    sent
      .then((outcome) => {
        setSending(false);
        if (outcome.ok) {
          onClose(true);
        } else if (outcome.reason === 'signed-out') {
          // Signed out since the dialog opened: the sign-in, not an error.
          onClose(false);
          requestAccountPanel('home');
        } else {
          setFailure(refusalKey(outcome.reason));
        }
        return undefined;
      })
      .catch(() => {
        setSending(false);
        setFailure(refusalKey('offline'));
      });
  };

  const post = () => {
    const bridge = window.electron?.ipcRenderer;
    if (!stars || problem || sending || !bridge?.ratePreset) {
      return;
    }
    settle(bridge.ratePreset(sharedId, stars, cleanReviewWords(words)));
  };

  const remove = () => {
    const bridge = window.electron?.ipcRenderer;
    if (sending || !bridge?.unratePreset) {
      return;
    }
    settle(bridge.unratePreset(sharedId));
  };

  return createPortal(
    <div
      className="gallery-dialog-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !sending) {
          cancel();
        }
      }}
    >
      <DialogFrame
        ref={surfaceRef}
        className="preset-rate-dialog"
        icon={<MenuIcon name="star" />}
        title={t('presetRating.rateTitle', { name })}
        titleId="preset-rate-title"
        description={
          <span id="preset-rate-lead">{t('presetRating.rateLead')}</span>
        }
        aria-describedby="preset-rate-lead"
        aria-busy={sending}
        closeLabel={t('support.close')}
        onClose={sending ? undefined : cancel}
        footer={
          <>
            {mine ? (
              <button
                type="button"
                className="button small plain"
                disabled={sending}
                onClick={remove}
              >
                {t('presetRating.remove')}
              </button>
            ) : (
              <span className="preset-rate-dialog__note">
                {t('presetRating.changeLater')}
              </span>
            )}
            <div className="dialog-frame__actions">
              <button
                type="button"
                className="button small subtle"
                disabled={sending}
                onClick={cancel}
              >
                {t('presetRating.cancel')}
              </button>
              <button
                type="button"
                className={`button small${sending ? ' is-running' : ''}`}
                aria-busy={sending}
                disabled={!stars || problem !== undefined}
                onClick={post}
              >
                {t(mine ? 'presetRating.update' : 'presetRating.post')}
              </button>
            </div>
          </>
        }
      >
        <div className="preset-rate-dialog__pick">
          <div
            className="preset-rate-dialog__stars"
            role="radiogroup"
            aria-labelledby="preset-rate-title"
          >
            {FIVE.map((value) => (
              <label
                key={value}
                className={`preset-rate-dialog__star${
                  shown !== undefined && value <= shown ? ' is-lit' : ''
                }`}
                htmlFor={`preset-rate-${value}`}
                onMouseEnter={() => setHovered(value)}
                onMouseLeave={() => setHovered(undefined)}
              >
                <input
                  ref={value === 1 ? firstRef : undefined}
                  id={`preset-rate-${value}`}
                  type="radio"
                  name="preset-rate-stars"
                  value={value}
                  checked={stars === value}
                  disabled={sending}
                  aria-label={t(STAR_WORDS[value])}
                  onChange={() => setStars(value)}
                />
                <MenuIcon name="star" />
              </label>
            ))}
          </div>
          <span className="preset-rate-dialog__word" aria-live="polite">
            {shown ? t(STAR_WORDS[shown]) : t('presetRating.pickStars')}
          </span>
        </div>
        <div className="dialog-frame__group preset-rate-dialog__words">
          <label className="gallery-dialog__label" htmlFor={wordsId}>
            {t('presetRating.words')}
          </label>
          <textarea
            id={wordsId}
            className="preset-rate-dialog__text"
            value={words}
            rows={3}
            disabled={sending}
            placeholder={t('presetRating.wordsPlaceholder')}
            onChange={(event) => setWords(event.target.value)}
          />
          <span className="preset-rate-dialog__count">
            <span className={problem === 'has-link' ? 'is-over' : undefined}>
              {problem === 'has-link'
                ? t('presetRating.error.hasLink')
                : t('presetRating.noLinks')}
            </span>
            <span className={length > REVIEW_WORDS_MAX ? 'is-over' : undefined}>
              {t('presetRating.wordsCount', {
                count: numbers.format(length),
                max: numbers.format(REVIEW_WORDS_MAX),
              })}
            </span>
          </span>
        </div>
        {failure && (
          <p className="gallery-dialog__error" role="alert">
            {t(failure)}
          </p>
        )}
      </DialogFrame>
    </div>,
    document.body,
  );
};

export default RatePresetDialog;
