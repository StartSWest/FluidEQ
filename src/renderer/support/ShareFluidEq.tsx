/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, useState } from 'react';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import ShareFluidEqDialog from './ShareFluidEqDialog';

interface IShareFluidEqProps {
  /** The button's own classes beside the app's `button small`. */
  className?: string;
}

/**
 * "Share FluidEQ": opens the share window with FluidEQ's own card. Quiet,
 * because where it stands - the support note, the last page of What's New -
 * Support is the recommended answer and this is the one for whoever cannot
 * give.
 */
export default function ShareFluidEq({ className }: IShareFluidEqProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);

  return (
    <>
      <button
        type="button"
        className={`button small subtle support-dialog__action${className ? ` ${className}` : ''}`}
        onClick={() => setIsOpen(true)}
      >
        <MenuIcon name="share" />
        {t('supportNote.shareOpen')}
      </button>
      {isOpen && <ShareFluidEqDialog onClose={close} />}
    </>
  );
}
