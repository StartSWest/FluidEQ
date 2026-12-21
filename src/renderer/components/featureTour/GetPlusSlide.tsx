/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { TRIAL_DAYS_DEFAULT } from '../../../common/plusTrial';
import { usePlusTrial } from '../../plus/plusTrialStore';
import type { TranslationKey } from '../../../common/i18n';
import type { TLookPackKind } from '../../../common/lookPack';
import type { ILookListing } from '../../../common/lookStore';
import hanami from '../../../../assets/plus/hanami.jpg';
import jellyfish from '../../../../assets/plus/jellyfish.jpg';
import neonHorizon from '../../../../assets/plus/neon-horizon.jpg';
import jadeHandle from '../../../../assets/store/handle-jade.jpg';
import jadeTemple from '../../../../assets/store/jade-temple.jpg';
import chronograph from '../../../../assets/store/knob-chrono.jpg';
import Glyph from '../../community/Glyph';
import { FluidWallpapersMark } from '../../fluidWallpapers/FluidWallpapersPointers';
import BrandMark from '../../icons/BrandMark';
import GetPlusButton from '../../plus/GetPlusButton';
import SaleFrom from '../../plus/saleFrom';
import PlusMark from '../../plus/PlusMark';
import { KIND_GLYPH } from '../../store/LookCard';
import LookCardFace from '../../store/LookCardFace';
import { kindKeyOf } from '../../store/LookParts';
import { LookStillsContext } from '../../store/useLookPreview';
import { useTranslation } from '../../utils/I18nContext';
import type { ISlideActions } from './slides';
import '../../styles/Gallery.scss';

/**
 * Three of FluidEQ's own scenes as they play today, each drawn by FluidEQ's
 * scene engine on the GPU at full screen (1280 by 720) under the Studio's
 * test music, at the first kick after its warm-up, the moment the gallery
 * pictures every scene at (Ivan, 2026-12-16: "take pic of real scenes and
 * put there neon horizon and others too"). Neon Horizon at Daylight 50, its
 * sun on the city; Hanami and Jellyfish as they open, drawn the same way
 * as every still Plus ships (`plusStills.ts`). Never fetched, so the page
 * is whole offline and from its first frame.
 */
const LEAD_SCENE = neonHorizon;
const MORE_SCENES = [hanami, jellyfish] as const;

interface IShippedLook {
  id: string;
  kind: TLookPackKind;
  picture: string;
  width: number;
  height: number;
}

/**
 * Looks from the Store, as the previews the app ships (`assets/store`, the
 * signed-out page's wall), drawn by the Store's own card faces
 * (`LookCardFace`) from those previews (`LookStillsContext`), never fetched:
 * the page is whole offline and from its first frame.
 */
const THEME: IShippedLook = {
  id: 'jade-temple',
  kind: 'theme',
  picture: jadeTemple,
  width: 1280,
  height: 720,
};
const KNOB: IShippedLook = {
  id: 'knob-chrono',
  kind: 'knob',
  picture: chronograph,
  width: 640,
  height: 400,
};
const SLIDER: IShippedLook = {
  id: 'handle-jade',
  kind: 'slider',
  picture: jadeHandle,
  width: 640,
  height: 400,
};

const STILLS: ReadonlyMap<string, string> = new Map(
  [THEME, KNOB, SLIDER].map((look) => [look.id, look.picture]),
);

/** A shipped look as the Store lists one; only its kind and picture are drawn. */
const listing = (look: IShippedLook): ILookListing => ({
  id: look.id,
  kind: look.kind,
  version: 1,
  price: 0,
  names: {},
  previews: [{ sha12: 'shipped', width: look.width, height: look.height }],
  parts: [],
  owned: false,
  onSale: true,
});

/** What a place on the wall is: its kind's glyph, and on a large one its name. */
function Kind({
  kind,
  named,
}: {
  kind: TLookPackKind | 'scene';
  named: boolean;
}) {
  const { t } = useTranslation();
  return (
    <span className="look-card__kind tour-getplus__kind">
      <Glyph name={kind === 'scene' ? 'looks' : KIND_GLYPH[kind]} />
      {named && t(kind === 'scene' ? 'lookStore.kind.scene' : kindKeyOf(kind))}
    </span>
  );
}

/** Plus, said on a picture: the Store's own chip, with its pass. */
function PlusChip({ label }: { label: TranslationKey }) {
  const { t } = useTranslation();
  return (
    <span className="look-chip look-chip--plus tour-getplus__chip">
      <PlusMark />
      {t(label)}
    </span>
  );
}

/** A look in the Store's card frame, coloured by its kind. */
function LookPlace({ look, lead }: { look: IShippedLook; lead: boolean }) {
  return (
    <span
      className={`look-card look-card--${look.kind} tour-getplus__place is-${look.kind}`}
    >
      <span className="gallery-card__thumb look-card__thumb">
        <LookCardFace look={listing(look)} />
      </span>
      <Kind kind={look.kind} named={lead} />
      {lead && <PlusChip label="tour.v27.getPlus.joins" />}
    </span>
  );
}

/**
 * The wall: the lead scene large, two more beside it, then the Store's looks
 * (a window theme, a knob, a slider), each saying what it is, and Plus said
 * on each side as the Store says it: every scene included, a look joining
 * on its date.
 */
function PlusWall() {
  const { t } = useTranslation();
  return (
    <LookStillsContext.Provider value={STILLS}>
      <div className="tour-getplus__wall" aria-hidden="true" inert>
        <span className="tour-getplus__place is-lead">
          <img src={LEAD_SCENE} alt="" draggable={false} />
          <span className="tour-getplus__caption">
            <Kind kind="scene" named />
            <b>{t('plus.welcome.scene.neonHorizon')}</b>
          </span>
          <PlusChip label="lookStore.plus.included" />
        </span>
        {MORE_SCENES.map((picture) => (
          <span key={picture} className="tour-getplus__place is-scene">
            <img src={picture} alt="" draggable={false} />
            <Kind kind="scene" named={false} />
          </span>
        ))}
        <LookPlace look={THEME} lead />
        <LookPlace look={KNOB} lead={false} />
        <LookPlace look={SLIDER} lead={false} />
      </div>
    </LookStillsContext.Provider>
  );
}

/** The two apps and the one pass between them, as the third point's mark. */
function TwoApps() {
  return (
    <div className="tour-getplus__apps" aria-hidden="true">
      <BrandMark className="tour-getplus__app" />
      <span className="tour-getplus__pass">
        <PlusMark />
      </span>
      <FluidWallpapersMark className="tour-getplus__app" />
    </div>
  );
}

/**
 * Get Plus, in the Scenes What's New of 2.7, beside the free week's page
 * (Ivan, 2026-12-15: "add 1 that is get plus to get amazing things"). It says
 * only what Plus is, as the terms put it: every scene in the Store, new ones
 * as they come, on the graph, the lights and the desktop; the Store's looks
 * joining it, each on its own date; and one Plus for FluidEQ and
 * FluidWallpapers. The Studio is not on it, because the Studio is free. No
 * price and no payment: the button is the Get Plus sheet's own, which leads
 * with the free week while it is on offer and signs a signed-out person in
 * first, and the note beside it says what credits are instead.
 *
 * The picture is the Store's own pieces on the pictures the app ships: the
 * looks in the Store's card faces and chips, the scenes as FluidEQ's engine
 * draws them, the two apps by their own marks. Only the lead scene moves, the
 * way the signed-out wall's does, and it stands still with reduced motion.
 */
export default function GetPlusSlide({ actions }: { actions: ISlideActions }) {
  const { t } = useTranslation();
  // The free week, said beside the button (2026-12-15: "make sure to mention
  // get plus free trial 7 days no card"), its length the server's once known.
  // A small grey note at the row's far end went unseen (2026-12-20: "lo que
  // te pedí de que se viera más"): it is a bold accent tag of its own right
  // after the buttons, and only the credits line stays a quiet note.
  const days = usePlusTrial()?.days ?? TRIAL_DAYS_DEFAULT;
  return (
    <div className="tour-slide tour-getplus">
      <header className="tour-lit__name">
        <span className="tour-slide__kicker">
          {t('tour.v27.getPlus.kicker')}
        </span>
        <h3 className="tour-slide__title">{t('tour.v27.getPlus.title')}</h3>
        <p className="tour-getplus__lead">{t('tour.v27.getPlus.lead')}</p>
      </header>
      <PlusWall />
      <ul className="tour-getplus__points">
        <li>
          <Glyph name="looks" className="tour-getplus__glyph" />
          <span className="tour-getplus__words">
            <strong>{t('tour.v27.getPlus.scenes')}</strong>
            <span>{t('tour.v27.getPlus.scenesLine')}</span>
          </span>
        </li>
        <li>
          <Glyph name="store" className="tour-getplus__glyph" />
          <span className="tour-getplus__words">
            <strong>{t('tour.v27.getPlus.looks')}</strong>
            <span>{t('tour.v27.getPlus.looksLine')}</span>
          </span>
        </li>
        <li>
          <TwoApps />
          <span className="tour-getplus__words">
            <strong>{t('tour.v27.getPlus.apps')}</strong>
            <span>{t('tour.v27.getPlus.appsLine')}</span>
          </span>
        </li>
      </ul>
      <div className="tour-getplus__actions">
        <SaleFrom place="whats-new">
          <GetPlusButton
            className="button small"
            label={t('subscription.get')}
          />
        </SaleFrom>
        <button
          type="button"
          className="button small subtle"
          onClick={() => actions.openTab('community')}
        >
          {t('tour.v27.store.open')}
        </button>
        <span className="tour-getplus__trial">
          <Glyph name="gift" className="tour-getplus__trial-glyph" />
          {t('tour.v27.getPlus.trial', { days })}
        </span>
        <span className="tour-getplus__note">
          {t('tour.v27.getPlus.credits')}
        </span>
      </div>
    </div>
  );
}
