/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useTranslation } from '../utils/I18nContext';

interface IStudioResetButtonProps {
  canReset: boolean;
  /** Where Reset puts these, read on the button before it is pressed. */
  resetsTo?: string;
  onReset: () => void;
  /**
   * Present only while the group still stands where its Reset put it: the
   * same word then puts back what it held before (`useResetUndo.ts`).
   */
  onUndo?: (() => void) | undefined;
  /** Nothing is on the stage: the word waits, unlit, like the sliders. */
  idle?: boolean;
}

/**
 * The quiet word at the end of a Tune group's heading: Reset, and right
 * after a Reset, Undo in its place (Ivan, 2026-12-07: "add undo for when I
 * reset what AI did on those parameters to go back to prev changes"). One
 * word in one place, so the heading never grows a second control and the
 * row keeps its width in every language.
 */
export default function StudioResetButton({
  canReset,
  resetsTo,
  onReset,
  onUndo,
  idle = false,
}: IStudioResetButtonProps) {
  const { t } = useTranslation();
  if (onUndo) {
    return (
      <button
        type="button"
        className="studio-settings__reset"
        title={t('studio.settings.undoHint')}
        disabled={idle}
        onClick={onUndo}
      >
        {t('studio.settings.undo')}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="studio-settings__reset"
      title={resetsTo}
      disabled={idle || !canReset}
      onClick={onReset}
    >
      {t('studio.settings.reset')}
    </button>
  );
}
