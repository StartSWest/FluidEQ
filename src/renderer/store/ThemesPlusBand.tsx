/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { lookInPlus, type ILookListing } from '../../common/lookStore';
import GetPlusButton from '../plus/GetPlusButton';
import PlusMark from '../plus/PlusMark';
import { openPlusPlace } from '../plus/plusNavigation';
import { usePlusTrial } from '../plus/plusTrialStore';
import { useTranslation } from '../utils/I18nContext';
import ThemesCoverFlow from './ThemesCoverFlow';
import { useLookStore } from './lookStoreState';

/**
 * The window themes Plus includes, at the top of Featured (Ivan, 2026-12-15:
 * "create engagement with the existing ones"). It says what a theme dresses
 * and that Plus has them all; its key is the Plus sheet's, which leads with
 * the free week while that is on offer (`GetPlusButton`), and credits, to
 * keep one for good, are the quieter way beside it.
 *
 * Only for somebody without Plus, every theme in Plus in a cover flow
 * (`ThemesCoverFlow`; Ivan, 2026-12-16). A member, an admin included (the
 * server counts one as a member), gets no band at all and Featured starts
 * with its own pieces: "if user is plus or admin dont show then the other
 * crap and show destacados".
 *
 * Shown only when at least one theme is in Plus today, so it never promises
 * what Plus does not hold yet; the pictures are those themes' own.
 */
export default function ThemesPlusBand({
  themes,
  onOpen,
}: {
  themes: ILookListing[];
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { plusMember } = useLookStore();
  const trial = usePlusTrial();
  const now = Date.now();
  const inPlus = themes.filter((look) => lookInPlus(look, now));
  if (plusMember || inPlus.length === 0) {
    return null;
  }
  return (
    <section
      className="themes-band themes-band--flow"
      aria-labelledby="themes-band-title"
    >
      <div className="themes-band__words">
        <span className="themes-band__eyebrow">
          <PlusMark />
          {t('lookStore.band.eyebrow')}
        </span>
        <h3 id="themes-band-title" className="themes-band__title">
          {t('lookStore.band.title')}
        </h3>
        <p className="themes-band__body">{t('lookStore.band.body')}</p>
        <div className="themes-band__keys">
          <GetPlusButton
            label={t('subscription.get')}
            className="button small"
          />
          <button
            type="button"
            className="button small subtle"
            onClick={() => openPlusPlace('theme')}
          >
            {t('lookStore.band.credits')}
          </button>
        </div>
        {trial?.offerable && (
          <p className="themes-band__note">{t('lookStore.band.trialNote')}</p>
        )}
      </div>
      <ThemesCoverFlow themes={inPlus} onOpen={onOpen} />
    </section>
  );
}
