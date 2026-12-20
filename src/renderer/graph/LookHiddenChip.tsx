/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { tuneDustOnGraph, useTuneDust } from '../soundChat/tuneDust';
import { useTranslation } from '../utils/I18nContext';
import { useSmartEqPreview } from '../utils/smartEqPreview';

/**
 * The look switched off, said where it would be drawn, with the way back
 * (Ivan, 2026-12-15: "not working the graph", then "I can't even choose a
 * viz"). Every look is drawn as the wave, so with the wave off (Ctrl+W's
 * "curves only", the legend's Live output) the plot showed the curves on
 * black and nothing said why; the one way back was a dimmed chip in the
 * legend's corner.
 *
 * In the place the measuring words take over the plot's middle
 * (`SmartEqChip`, `TuneDustChip`), laid over the plot, so nothing moves
 * when it comes or goes. While one of those is out it waits: they are
 * brief, and two words in one place read as neither.
 */
const LookHiddenChip = ({
  left,
  top,
  onShow,
}: {
  left: number;
  top: number;
  onShow: () => void;
}) => {
  const { t } = useTranslation();
  const smart = useSmartEqPreview();
  const tune = useTuneDust(tuneDustOnGraph);
  if (smart.phase !== 'idle' || tune.phase !== 'idle') {
    return null;
  }
  return (
    <button
      type="button"
      className="chart-look-hidden"
      style={{ left, top }}
      onClick={onShow}
      title={t('graph.show', { item: t('graph.item.wave') })}
    >
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d="M2 8c1.6-2.7 3.6-4 6-4s4.4 1.3 6 4c-1.6 2.7-3.6 4-6 4S3.6 10.7 2 8z" />
        <path d="M3 13 13 3" />
      </svg>
      <span className="chart-look-hidden__word">{t('graph.lookHidden')}</span>
      <span className="chart-look-hidden__show">
        {t('graph.lookHidden.show')}
      </span>
    </button>
  );
};

export default LookHiddenChip;
