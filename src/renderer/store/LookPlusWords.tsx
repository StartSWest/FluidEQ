/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import GetPlusButton from '../plus/GetPlusButton';
import PlusMark from '../plus/PlusMark';
import { usePlusTrial } from '../plus/plusTrialStore';
import { useTranslation } from '../utils/I18nContext';

/**
 * What a Plus band says, for any kind of look: whose looks Plus holds, what
 * they change, and the Plus key, which leads with the free week while that is
 * on offer (`GetPlusButton`) and says so under it. Featured's window themes
 * band (`ThemesPlusBand`) and every shelf's (`LooksPlusBand`) say it the same
 * way; what stands beside the words is each band's own.
 */
export default function LookPlusWords({
  titleId,
  eyebrow,
  title,
  body,
  keys,
  note,
}: {
  titleId: string;
  eyebrow: string;
  title: string;
  body: string;
  /** Any key after the Plus key, quieter than it. */
  keys?: ReactNode;
  /** A last line, under the free week's. */
  note?: string;
}) {
  const { t } = useTranslation();
  const trial = usePlusTrial();
  return (
    <div className="themes-band__words">
      <span className="themes-band__eyebrow">
        <PlusMark />
        {eyebrow}
      </span>
      <h3 id={titleId} className="themes-band__title">
        {title}
      </h3>
      <p className="themes-band__body">{body}</p>
      <div className="themes-band__keys">
        <GetPlusButton label={t('subscription.get')} className="button small" />
        {keys}
      </div>
      {trial?.offerable && (
        <p className="themes-band__note">{t('lookStore.band.trialNote')}</p>
      )}
      {note !== undefined && <p className="themes-band__note">{note}</p>}
    </div>
  );
}
