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
 * What stands over the DSP page while one of the listener's presets is open
 * (Ivan, 2026-11-20, own presets, Direction A): which preset, whether there
 * is anything to keep, and Discard and Save.
 *
 * Over the DSP page alone (2026-12-02, "One Curve filter"): the preset's
 * curve and its rack are both filters on that page's rail, so the strip's
 * Curve | Rack switch, which jumped between the EQ page and this one, went
 * with the EQ page's draft view.
 */
const PresetEditStrip = () => {
  const { t } = useTranslation();
  const session = usePresetEditSession();
  const { discard, save, isBusy } = usePresetEditActions();
  if (!session) {
    return null;
  }
  return (
    <div
      className="own-preset-strip"
      role="region"
      aria-label={t('eq.own.editing')}
    >
      <div className="own-preset-strip__who">
        <span className="own-preset-strip__swatch" aria-hidden="true" />
        <span className="own-preset-strip__editing">{t('eq.own.editing')}</span>
        <strong title={session.name}>{session.name}</strong>
      </div>
      {/* Whether there is anything to keep, with the two answers to it: one
          group, so a narrow row wraps them together, at its end. */}
      <div className="own-preset-strip__actions">
        {session.isDirty && (
          <span className="own-preset-strip__unsaved" role="status">
            {t('eq.own.unsaved')}
          </span>
        )}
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
    </div>
  );
};

export default PresetEditStrip;
