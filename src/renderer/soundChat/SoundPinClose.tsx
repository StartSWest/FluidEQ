/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type RefObject, useEffect, useEffectEvent } from 'react';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';

/**
 * The two ways out of the pin picker besides Escape (Ivan, 2026-12-09: "add
 * a close button to close that and it also should close on click outside").
 */

/** The picker's own ×, at the end of its first line. */
export function SoundPinClose({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="sound-pins__close"
      aria-label={t('engine.close')}
      title={t('engine.close')}
      onClick={onClose}
    >
      <Glyph name="close" />
    </button>
  );
}

/**
 * A press anywhere outside `root` shuts the picker while it is open. The Pin
 * key is left alone: it opens the picker, and a press that shut it first
 * would open it again.
 */
export const useShutOutside = (
  root: RefObject<HTMLElement | null>,
  isOpen: boolean,
  shut: () => void,
) => {
  const onShut = useEffectEvent(shut);
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const pressed = (event: PointerEvent) => {
      const at = event.target;
      if (
        at instanceof Node &&
        !root.current?.contains(at) &&
        !(at instanceof Element && at.closest('.sound-pins__add'))
      ) {
        onShut();
      }
    };
    document.addEventListener('pointerdown', pressed, true);
    return () => document.removeEventListener('pointerdown', pressed, true);
  }, [isOpen, root]);
};
