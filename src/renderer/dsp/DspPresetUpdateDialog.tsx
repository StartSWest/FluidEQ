/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useEffectEvent, useRef } from 'react';
import { createPortal } from 'react-dom';
import DialogFrame from '../components/DialogFrame';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';

/**
 * The question before a preset of the listener's own is replaced by the
 * sound that is playing (Ivan, 2026-12-09: "add a new button Update with a
 * confirmation that will update the preset so it doesnt say modified").
 * What the preset held is gone once it is answered, so it is asked.
 */
export default function DspPresetUpdateDialog({
  name,
  onUpdate,
  onClose,
}: {
  name: string;
  onUpdate: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const confirm = useRef<HTMLButtonElement>(null);
  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  });
  useEffect(() => {
    confirm.current?.focus();
    const onKey = (event: KeyboardEvent) => closeOnEscape(event);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Portalled to the window like the Save dialog: `.dsp-card` is a query
  // container, which would hold the fixed backdrop inside the card.
  return createPortal(
    <div
      className="dsp-import-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        className="dsp-save-dialog"
        icon={<MenuIcon name="save" />}
        title={t('dsp.chainUpdate.title', { name })}
        titleId="dsp-update-title"
        description={t('dsp.chainUpdate.body', { name })}
        onClose={onClose}
        closeLabel={t('support.close')}
        footer={
          <div className="dialog-frame__actions">
            <button
              type="button"
              className="button small subtle"
              onClick={onClose}
            >
              {t('dsp.eqImport.cancel')}
            </button>
            <button
              ref={confirm}
              type="button"
              className="button small"
              onClick={onUpdate}
            >
              {t('dsp.chainUpdate.button')}
            </button>
          </div>
        }
      >
        <p className="dsp-import__warning" role="status">
          {t('dsp.chainUpdate.warning')}
        </p>
      </DialogFrame>
    </div>,
    document.body,
  );
}
