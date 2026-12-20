/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { TranslationKey } from 'common/i18n';
import {
  PRESET_REPORT_REASONS,
  type TPresetReportReason,
} from '../../../../common/presetShare/presetRatings';
import { requestAccountPanel } from '../../../account/accountPanel';
import DialogFrame from '../../../components/DialogFrame';
import MenuIcon from '../../../icons/MenuIcon';
import { useTranslation } from '../../../utils/I18nContext';
import useModalKeys from '../../../utils/useModalKeys';
import refusalKey from './presetRatingText';
// The gallery's dialog parts: its backdrop, the report's rows of reasons.
import '../../../styles/Gallery.scss';

const REASON_KEYS: Record<
  TPresetReportReason,
  { label: TranslationKey; hint: TranslationKey }
> = {
  loud: {
    label: 'presetRating.reason.loud',
    hint: 'presetRating.reason.loudHint',
  },
  offensive: {
    label: 'presetRating.reason.offensive',
    hint: 'presetRating.reason.offensiveHint',
  },
  copied: {
    label: 'presetRating.reason.copied',
    hint: 'presetRating.reason.copiedHint',
  },
  spam: {
    label: 'presetRating.reason.spam',
    hint: 'presetRating.reason.spamHint',
  },
};

interface IReportPresetDialogProps {
  sharedId: string;
  /** The preset's name, for the title of a report about the preset. */
  name: string;
  /** The review reported; null for the preset itself. */
  review: number | null;
  /** `sent` is true once the report reached the server. */
  onClose: (sent: boolean) => void;
}

/**
 * Reporting a shared preset or one of its reviews: four reasons and nothing
 * to type, as a scene's report (`plus/ReportDialog.tsx`) — a box of free text
 * is one more place somebody can write what nobody should read. The author
 * never sees who reported; three reports from different accounts hide the
 * preset or the review until it is looked at, and the dialog says so.
 */
const ReportPresetDialog = ({
  sharedId,
  name,
  review,
  onClose,
}: IReportPresetDialogProps) => {
  const { t } = useTranslation();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const [reason, setReason] = useState<TPresetReportReason>();
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<TranslationKey>();
  const cancel = useCallback(() => onClose(false), [onClose]);
  useModalKeys(surfaceRef, firstRef, { busy: sending, onCancel: cancel });

  const send = () => {
    const bridge = window.electron?.ipcRenderer;
    if (!reason || sending || !bridge?.reportPreset) {
      return;
    }
    setSending(true);
    setFailure(undefined);
    bridge
      .reportPreset(sharedId, reason, review)
      .then((outcome) => {
        setSending(false);
        if (outcome.ok) {
          onClose(true);
        } else if (outcome.reason === 'signed-out') {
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
        className="gallery-report-dialog preset-report-dialog"
        icon={<MenuIcon name="flag" />}
        title={
          review === null
            ? t('presetRating.reportTitle', { name })
            : t('presetRating.reportReviewTitle')
        }
        titleId="preset-report-title"
        description={
          <span id="preset-report-lead">{t('presetRating.reportLead')}</span>
        }
        aria-describedby="preset-report-lead"
        aria-busy={sending}
        closeLabel={t('support.close')}
        onClose={sending ? undefined : cancel}
        footer={
          <>
            <span className="preset-rate-dialog__note">
              {t('presetRating.reportNote')}
            </span>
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
                disabled={!reason}
                onClick={send}
              >
                {sending ? t('presetRating.sending') : t('presetRating.send')}
              </button>
            </div>
          </>
        }
      >
        <div
          className="dialog-frame__group gallery-report-dialog__reasons"
          role="radiogroup"
          aria-labelledby="preset-report-title"
        >
          {PRESET_REPORT_REASONS.map((entry, index) => (
            <label
              key={entry}
              className="gallery-report-dialog__reason preset-report-dialog__reason"
              htmlFor={`preset-report-${entry}`}
            >
              <input
                ref={index === 0 ? firstRef : undefined}
                id={`preset-report-${entry}`}
                type="radio"
                name="preset-report-reason"
                value={entry}
                checked={reason === entry}
                disabled={sending}
                onChange={() => setReason(entry)}
              />
              <span
                className="gallery-report-dialog__radio"
                aria-hidden="true"
              />
              <span className="preset-report-dialog__words">
                <span>{t(REASON_KEYS[entry].label)}</span>
                <small>{t(REASON_KEYS[entry].hint)}</small>
              </span>
            </label>
          ))}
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

export default ReportPresetDialog;
