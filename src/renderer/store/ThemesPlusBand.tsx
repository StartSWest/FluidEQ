/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { lookPackName } from '../../common/lookPack';
import { lookInPlus, type ILookListing } from '../../common/lookStore';
import GetPlusButton from '../plus/GetPlusButton';
import PlusMark from '../plus/PlusMark';
import { openPlusPlace } from '../plus/plusNavigation';
import { usePlusTrial } from '../plus/plusTrialStore';
import { useTranslation } from '../utils/I18nContext';
import { LookPicture } from './LookParts';
import ThemesCoverFlow from './ThemesCoverFlow';
import { useLookStore } from './lookStoreState';

/** How many of the themes in Plus the band shows, two by two. */
const SHOWN = 4;

/**
 * The window themes Plus includes, at the top of Featured (Ivan, 2026-12-15:
 * "create engagement with the existing ones"). It says what a theme dresses
 * and that Plus has them all; its key is the Plus sheet's, which leads with
 * the free week while that is on offer (`GetPlusButton`), and credits, to
 * keep one for good, are the quieter way beside it. To a member it says the
 * themes are theirs and takes them to the shelf.
 *
 * Somebody without Plus sees every theme in Plus in a cover flow
 * (`ThemesCoverFlow`; Ivan, 2026-12-16); a member sees Featured as it was,
 * four of them two by two ("once they got plus it shows the destacados as
 * normal").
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
  const { t, locale } = useTranslation();
  const { plusMember } = useLookStore();
  const trial = usePlusTrial();
  const now = Date.now();
  const inPlus = themes.filter((look) => lookInPlus(look, now));
  if (inPlus.length === 0) {
    return null;
  }
  const shown = inPlus.slice(0, SHOWN);
  return (
    <section
      className={`themes-band${plusMember ? '' : ' themes-band--flow'}`}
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
        <p className="themes-band__body">
          {plusMember ? t('lookStore.band.yours') : t('lookStore.band.body')}
        </p>
        <div className="themes-band__keys">
          {plusMember ? (
            <button
              type="button"
              className="button small"
              onClick={() => openPlusPlace('theme')}
            >
              {t('lookStore.band.see')}
            </button>
          ) : (
            <>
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
            </>
          )}
        </div>
        {!plusMember && trial?.offerable && (
          <p className="themes-band__note">{t('lookStore.band.trialNote')}</p>
        )}
      </div>
      {plusMember ? (
        <ul className="themes-band__pictures">
          {shown.map((look) => (
            <li key={look.id}>
              <button
                type="button"
                className="themes-band__theme"
                onClick={() => onOpen(look.id)}
              >
                <LookPicture
                  pack={look.id}
                  preview={look.previews[0]}
                  className="themes-band__picture"
                  fill
                />
                <span className="themes-band__name">
                  {lookPackName(look.names, locale)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ThemesCoverFlow themes={inPlus} onOpen={onOpen} />
      )}
    </section>
  );
}
