/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  keepOwnStageLayout,
  useStageLayoutChoice,
} from '../store/wornStageLayout';
import { useTranslation } from '../utils/I18nContext';

/**
 * Whose arrangement the page draws its stages by, beside the page's name:
 * lit for the worn theme's, unlit for FluidEQ's own. A hand learns where a
 * dial is, and changing the look of the window must not cost it that.
 *
 * Only while the worn theme brings an arrangement: with none there is nothing
 * to choose, and a button that did nothing would stand there under most
 * themes.
 */
const StageLayoutButton = () => {
  const { t } = useTranslation();
  const choice = useStageLayoutChoice();
  if (choice === 'none') {
    return null;
  }
  const isTheme = choice === 'skin';
  return (
    <button
      type="button"
      className={`dsp-layout-choice${isTheme ? ' is-on' : ''}`}
      aria-pressed={isTheme}
      aria-label={t('dspLayout.theme')}
      title={t(isTheme ? 'dspLayout.isTheme' : 'dspLayout.isOwn')}
      onClick={() => keepOwnStageLayout(isTheme)}
    >
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M2.5 2.5h11v11h-11zM2.5 6h11M7.2 6v7.5M10.4 6v7.5" />
      </svg>
    </button>
  );
};

export default StageLayoutButton;
