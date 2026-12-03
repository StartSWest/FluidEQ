/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import type { IPresetEditSession } from './presetEditSession';

interface IEditSessionStripProps {
  session: IPresetEditSession;
  /** What Save keeps: "Save preset" or "Save profile". */
  saveLabel: string;
  isBusy: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

/**
 * The violet bar over whatever an open session edits (Ivan, 2026-11-20, own
 * presets, Direction A): which copy, whether there is anything to keep, and
 * Discard and Save. One bar for a preset over the DSP page and for a Gaming
 * profile over the Lab ("One Curve filter", frames 3 and 5): only what Save
 * keeps differs, and the bar that shows it decides which.
 */
const EditSessionStrip = ({
  session,
  saveLabel,
  isBusy,
  onDiscard,
  onSave,
}: IEditSessionStripProps) => {
  const { t } = useTranslation();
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
          onClick={onDiscard}
        >
          {t('eq.own.discard')}
        </button>
        <button
          type="button"
          className="button small"
          disabled={isBusy}
          onClick={onSave}
        >
          <MenuIcon name="save" className="own-preset-strip__icon" />
          <span>{saveLabel}</span>
        </button>
      </div>
    </div>
  );
};

export default EditSessionStrip;
