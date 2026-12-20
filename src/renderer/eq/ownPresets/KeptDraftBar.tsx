/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import { usePresetEditSession } from './presetEditSession';
import usePresetEditActions from './usePresetEditActions';

/**
 * A preset's draft kept while the listener goes elsewhere (Ivan,
 * 2026-12-15: "we need something there to keep the draft but be able to
 * navigate"): its name, whether it plays — still heard while its editor is
 * elsewhere, or parked by a preset picked over it — and Back to it, Discard
 * and Save. Over the presets wherever they are, and over the DSP page while
 * the draft is parked, in the violet the editing bar wears.
 *
 * Asked to edit another preset over it, it says to keep or drop this one
 * first: one draft at a time, never lost unasked.
 */
const KeptDraftBar = () => {
  const { t } = useTranslation();
  const session = usePresetEditSession();
  const { backTo, discard, save, isBusy } = usePresetEditActions();
  if (!session || session.gaming) {
    return null;
  }
  return (
    <div
      className="own-preset-strip own-preset-strip--kept"
      role="region"
      aria-label={t('eq.own.draft')}
    >
      <div className="own-preset-strip__who">
        <span className="own-preset-strip__swatch" aria-hidden="true" />
        <span className="own-preset-strip__editing">{t('eq.own.draft')}</span>
        <strong title={session.name}>{session.name}</strong>
        <span className="own-preset-strip__state">
          {t(session.parked ? 'eq.own.draftParked' : 'eq.own.draftPlaying')}
        </span>
      </div>
      <div className="own-preset-strip__actions">
        <button
          type="button"
          className="button small subtle"
          disabled={isBusy}
          onClick={backTo}
        >
          <MenuIcon name="eqBars" className="own-preset-strip__icon" />
          <span>{t('eq.own.backTo')}</span>
        </button>
        <button
          type="button"
          className="button small subtle"
          disabled={isBusy}
          onClick={() => {
            discard().catch(() => undefined);
          }}
        >
          {t('eq.own.discard')}
        </button>
        <button
          type="button"
          className="button small"
          disabled={isBusy}
          onClick={() => {
            save().catch(() => undefined);
          }}
        >
          <MenuIcon name="save" className="own-preset-strip__icon" />
          <span>{t('eq.own.save')}</span>
        </button>
      </div>
      {session.isAskedFirst && (
        <p className="own-preset-strip__first" role="status">
          {t('eq.own.draftFirst')}
        </p>
      )}
    </div>
  );
};

export default KeptDraftBar;
