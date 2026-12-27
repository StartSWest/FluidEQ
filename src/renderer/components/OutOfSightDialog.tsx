/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useEffectEvent, useRef } from 'react';
import { createPortal } from 'react-dom';
import { PRODUCT_NAME } from 'common/branding';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { setOutOfSight, useOutOfSight } from '../utils/outOfSight';
import DialogFrame from './DialogFrame';
import OutOfSightRows from './OutOfSightRows';
import '../styles/OutOfSight.scss';

/**
 * "Out of sight", from the main menu: what a video and a Karaoke song do when
 * the window is put away (`common/outOfSight.ts`). What was answered on the
 * desktop is marked here, and here is where it is changed
 * (`OutOfSightRows.tsx`).
 */

const OutOfSightDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation();
  const choices = useOutOfSight();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Escape reads whichever `onClose` is current, and focus is placed once.
  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  });
  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => closeOnEscape(event);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return createPortal(
    <div
      className="about-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        className="out-of-sight"
        icon={<MenuIcon name="away" />}
        eyebrow={t('outOfSight.menu')}
        title={t('outOfSight.title', { product: PRODUCT_NAME })}
        titleId="out-of-sight-title"
        aria-labelledby="out-of-sight-title-eyebrow out-of-sight-title"
        description={t('outOfSight.foot', { product: PRODUCT_NAME })}
        onClose={onClose}
        closeLabel={t('support.close')}
        closeRef={closeRef}
      >
        <OutOfSightRows choices={choices} onChoose={setOutOfSight} />
      </DialogFrame>
    </div>,
    document.body,
  );
};

export default OutOfSightDialog;
