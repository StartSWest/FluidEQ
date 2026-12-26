/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { lookInPlus, type ILookListing } from '../../common/lookStore';
import { openPlusPlace } from '../plus/plusNavigation';
import SaleFrom from '../plus/saleFrom';
import { useTranslation } from '../utils/I18nContext';
import LookPlusWords from './LookPlusWords';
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
      <SaleFrom place="store-front">
        <LookPlusWords
          titleId="themes-band-title"
          eyebrow={t('lookStore.band.eyebrow')}
          title={t('lookStore.band.title')}
          body={t('lookStore.band.body')}
          keys={
            <button
              type="button"
              className="button small subtle"
              onClick={() => openPlusPlace('theme')}
            >
              {t('lookStore.band.credits')}
            </button>
          }
        />
      </SaleFrom>
      <ThemesCoverFlow themes={inPlus} onOpen={onOpen} />
    </section>
  );
}
