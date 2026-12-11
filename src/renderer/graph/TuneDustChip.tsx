/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../utils/I18nContext';
import { useTuneDust, type ITuneDustSource } from '../soundChat/tuneDust';

/**
 * Whose points these are and how far the measuring has got, on the plot
 * where they are drawn: Smart EQ or Tune with AI by name, then what it is
 * doing. Smart correction's own word (`SmartEqChip`) stands in the same
 * place and wears the same look; the two are never out together, because a
 * record's measurement waits while Smart correction measures
 * (`tuneDust.ts`). It leaves with the dust once the draft plays.
 */
const TuneDustChip = ({
  source,
  left,
  top,
}: {
  source: ITuneDustSource;
  left: number;
  top: number;
}) => {
  const { t } = useTranslation();
  const dust = useTuneDust(source);
  if (dust.phase === 'idle') {
    return null;
  }
  let doing = t('smartPreset.graph.measuring', {
    percent: String(Math.round(dust.share * 100)),
  });
  if (dust.phase === 'settling') {
    doing = t('smartPreset.graph.checking');
  } else if (dust.phase === 'held') {
    doing = t('smartPreset.graph.done');
  }
  return (
    <div
      // Keyed by the hold, so each one plays its leaving once.
      key={dust.phase === 'held' ? `held-${dust.holdId}` : 'running'}
      className={`chart-smart-chip is-${dust.phase}`}
      style={{ left, top }}
      aria-hidden
    >
      <span className="chart-smart-chip__dot" />
      <span className="chart-smart-chip__word">
        {t(dust.by === 'ai' ? 'soundChat.title' : 'smartPreset.title')}
      </span>
      <span className="chart-smart-chip__heard">{doing}</span>
    </div>
  );
};

export default TuneDustChip;
