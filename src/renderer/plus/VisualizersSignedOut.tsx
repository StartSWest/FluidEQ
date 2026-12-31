import type { TranslationKey } from 'common/i18n/en';
import type { TLookPackKind } from 'common/lookPack';
import { STARTER_CREDITS } from 'common/sceneStore';
import { requestAccountPanel } from '../account/accountPanel';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { pluralCategory } from '../utils/pluralCategory';
import useShown from '../utils/useShown';
import ground from '../../../assets/plus/gallery-ground.jpg';
import hyperdrive from '../../../assets/plus/hyperdrive.jpg';
import lanternLake from '../../../assets/plus/lantern-lake.jpg';
import nebulaHeart from '../../../assets/plus/nebula-heart.jpg';
import neonHorizon from '../../../assets/plus/neon-horizon.jpg';
import prismBloom from '../../../assets/plus/prism-bloom.jpg';
import reefLight from '../../../assets/plus/reef-light.jpg';
import kintsugi from '../../../assets/store/graph-kintsugi.jpg';
import jukebox from '../../../assets/store/knob-jukebox.jpg';
import cathedral from '../../../assets/store/meter-cathedral.jpg';
import lapisGold from '../../../assets/store/skin-lapis-gold.jpg';
import arcade from '../../../assets/store/slider-arcade.jpg';
import cardTable from '../../../assets/store/theme-card-table.jpg';
import springGarden from '../../../assets/store/wave-spring-garden.jpg';
import { KIND_GLYPH } from '../store/LookCard';
import CreditCoin from './CreditCoin';
import PublicSceneWall, { type TWallPlace } from './PublicSceneWall';
import { landInGalleryOnSignIn } from './signedOutLanding';
import SignedOutPlus from './SignedOutPlus';
import '../styles/VisualizersSignedOutOffer.scss';
import '../styles/VisualizersSignedOut.scss';

/**
 * Six of FluidEQ's scenes, as pictures: frames of the real scenes, shipped
 * as images, so the page needs no GPU and no server. The wall's scene place
 * shows the gallery's own public poster and clip when it can
 * (`PublicSceneWall`); these fill in where it cannot, and one stands in the
 * offer's fan. Each is named by its pack id, so the wall never shows one
 * twice.
 */
const WALL: readonly {
  id: string;
  key: TranslationKey;
  picture: string;
}[] = [
  {
    id: 'neon-horizon',
    key: 'plus.welcome.scene.neonHorizon',
    picture: neonHorizon,
  },
  {
    id: 'nebula-heart',
    key: 'plus.welcome.scene.nebulaHeart',
    picture: nebulaHeart,
  },
  {
    id: 'lantern-lake',
    key: 'plus.welcome.scene.lanternLake',
    picture: lanternLake,
  },
  {
    id: 'hyperdrive',
    key: 'plus.welcome.scene.hyperdrive',
    picture: hyperdrive,
  },
  { id: 'reef-light', key: 'plus.welcome.scene.reefLight', picture: reefLight },
  {
    id: 'prism-bloom',
    key: 'plus.welcome.scene.prismBloom',
    picture: prismBloom,
  },
];

/**
 * Looks from the Store, one of each kind, as pictures shipped with the app
 * (their Store previews, never a pack): the wall is whole offline and from
 * its first frame. Seven themes for seven kinds, all of them of 3.1, so what
 * is new is what somebody without an account sees (Ivan, 2026-12-26).
 */
const LOOKS = {
  theme: {
    id: 'card-table',
    kind: 'theme',
    key: 'plus.welcome.look.cardTable',
    picture: cardTable,
  },
  rack: {
    id: 'skin-lapis-gold',
    kind: 'rack',
    key: 'plus.welcome.look.lapisGold',
    picture: lapisGold,
  },
  knob: {
    id: 'knob-jukebox',
    kind: 'knob',
    key: 'plus.welcome.look.jukebox',
    picture: jukebox,
  },
  slider: {
    id: 'slider-arcade',
    kind: 'slider',
    key: 'plus.welcome.look.arcade',
    picture: arcade,
  },
  graph: {
    id: 'graph-kintsugi',
    kind: 'graph',
    key: 'plus.welcome.look.kintsugi',
    picture: kintsugi,
  },
  wave: {
    id: 'wave-spring-garden',
    kind: 'wave',
    key: 'plus.welcome.look.springGarden',
    picture: springGarden,
  },
  meter: {
    id: 'meter-cathedral',
    kind: 'meter',
    key: 'plus.welcome.look.cathedral',
    picture: cathedral,
  },
} as const;

/**
 * The wall in reading order (Ivan, 2026-12-14, option A: "the mixed mosaic
 * with each picture naming its kind"): a window theme leads, then a scene,
 * a DSP skin, a knob, a slider and a graph style; then a top wave and a
 * meter (2026-12-15: "also mention meters and waves"), eight on four
 * columns.
 */
const MOSAIC = [
  LOOKS.theme,
  'scene',
  LOOKS.rack,
  LOOKS.knob,
  LOOKS.slider,
  LOOKS.graph,
  LOOKS.wave,
  LOOKS.meter,
] as const;

/** The offer's fan, left to right: a theme, a scene, a knob. */
const FAN = [
  { key: 'theme', picture: cardTable, className: 'is-theme' },
  { key: 'scene', picture: WALL[0].picture, className: undefined },
  { key: 'knob', picture: jukebox, className: 'is-knob' },
] as const;

/**
 * Every kind the Store holds, by its shelf's name and glyph, in the colour
 * its pictures on the wall are named in.
 */
const STORE_KINDS: readonly {
  kind: TLookPackKind | 'scene';
  glyph: TCommunityGlyph;
  key: TranslationKey;
}[] = [
  { kind: 'scene', glyph: 'looks', key: 'lookStore.place.scenes' },
  { kind: 'theme', glyph: KIND_GLYPH.theme, key: 'lookStore.place.theme' },
  { kind: 'rack', glyph: KIND_GLYPH.rack, key: 'lookStore.place.rack' },
  { kind: 'knob', glyph: KIND_GLYPH.knob, key: 'lookStore.place.knobs' },
  { kind: 'slider', glyph: KIND_GLYPH.slider, key: 'lookStore.place.sliders' },
  { kind: 'graph', glyph: KIND_GLYPH.graph, key: 'lookStore.place.graphs' },
  { kind: 'wave', glyph: KIND_GLYPH.wave, key: 'lookStore.place.waves' },
  { kind: 'meter', glyph: KIND_GLYPH.meter, key: 'lookStore.place.meters' },
];

const POINTS: readonly {
  glyph: TCommunityGlyph;
  title: TranslationKey;
  body: TranslationKey;
}[] = [
  {
    glyph: 'looks',
    title: 'plus.signedOut.gallery.title',
    body: 'plus.signedOut.gallery.body',
  },
  {
    glyph: 'studio',
    title: 'plus.signedOut.studio.title',
    body: 'plus.signedOut.studio.body',
  },
  {
    glyph: 'general',
    title: 'plus.signedOut.forum.title',
    body: 'plus.signedOut.forum.body',
  },
];

const STEPS: readonly TranslationKey[] = [
  'plus.signedOut.step.create',
  'plus.signedOut.step.confirm',
  'plus.signedOut.step.pick',
];

/** Creating an account from here lands in the gallery once it is done. */
const createAccount = () => {
  landInGalleryOnSignIn();
  requestAccountPanel('signUp');
};

/** The loud way in, the reward in the button itself. */
function CreateButton({ size }: { size: 'l' | 'm' }) {
  const { t, locale } = useTranslation();
  const plural = pluralCategory(STARTER_CREDITS, locale);
  return (
    <button
      type="button"
      className={`button signed-out__create signed-out__create--${size}`}
      onClick={createAccount}
    >
      <span className="signed-out__create-main">
        {t('plus.signedOut.create')}
      </span>
      <span className="signed-out__create-sub">
        <Glyph name="credit" />
        {t(`plus.signedOut.createSub.${plural}` as TranslationKey, {
          count: String(STARTER_CREDITS),
        })}
      </span>
    </button>
  );
}

function SignInLink({ onSignIn }: { onSignIn: () => void }) {
  const { t } = useTranslation();
  return (
    <p className="signed-out__sign-in">
      {t('plus.signedOut.haveAccount')}{' '}
      <button
        type="button"
        className="account-link"
        onClick={() => {
          landInGalleryOnSignIn();
          onSignIn();
        }}
      >
        {t('account.signIn')}
      </button>
    </p>
  );
}

/**
 * The Scenes tab before signing in: the gallery behind, and over it one flat
 * modal, the Library's card (Ivan, 2026-11-25, mockup A of three: "a single
 * modal like the library screen", "with only the divider"). The scenes and
 * what they do on the left; the offer of the starter credit as the one loud
 * way in on the right, with what an account opens under it, so the two
 * halves end together. Narrow, it folds to one column: the way in moves
 * under the headline and the offer follows the scenes.
 *
 * The lead picture's drift and the coin's motion stand still while nobody
 * can see them (`useShown`), and with the app's Animations switch.
 */
export default function VisualizersSignedOut({
  onSignIn,
}: {
  onSignIn: () => void;
}) {
  const { t, locale } = useTranslation();
  const plural = pluralCategory(STARTER_CREDITS, locale);
  const count = { count: String(STARTER_CREDITS) };
  const [wallRef, wallShown] = useShown<HTMLDivElement>();
  const [fanRef, fanShown] = useShown<HTMLDivElement>();
  return (
    <div className="signed-out">
      <img className="signed-out__ground" src={ground} alt="" />
      <span className="signed-out__veil" aria-hidden="true" />
      {/* Only the modal scrolls; the gallery stays put behind it. */}
      <div className="signed-out__scroll">
        <div className="signed-out__modal">
          <section
            className="signed-out__story"
            aria-labelledby="signed-out-title"
          >
            <span className="signed-out__eyebrow">
              <Glyph name="looks" />
              {t('tabs.plus')}
            </span>
            <h2 className="signed-out__title" id="signed-out-title">
              {t('plus.signedOut.storeTitle')}
            </h2>
            <p className="signed-out__line">{t('plus.signedOut.line')}</p>

            {/* What needs no account and what one is for: words and a glyph
                each, no tile. The account's glyph is lit, as the side being
                offered. */}
            <div className="signed-out__sides">
              <div className="signed-out__side">
                <Glyph name="music" className="signed-out__glyph" />
                <b>{t('plus.signedOut.free.title')}</b>
                <span>{t('plus.signedOut.free.body')}</span>
              </div>
              <div className="signed-out__side is-account">
                <Glyph name="person" className="signed-out__glyph" />
                <b>{t('plus.signedOut.account.title')}</b>
                <span>{t('plus.signedOut.account.body')}</span>
              </div>
            </div>

            <div className="signed-out__quick">
              <CreateButton size="m" />
              <SignInLink onSignIn={onSignIn} />
            </div>

            <PublicSceneWall
              places={MOSAIC.map((place): TWallPlace =>
                place === 'scene'
                  ? place
                  : {
                      id: place.id,
                      kind: place.kind,
                      name: t(place.key),
                      picture: place.picture,
                    },
              )}
              stills={WALL.map((still) => ({
                id: still.id,
                name: t(still.key),
                picture: still.picture,
              }))}
              onOpen={createAccount}
              shownRef={wallRef}
              shown={wallShown}
            />

            <div className="signed-out__places">
              <span className="signed-out__places-title">
                {t('plus.signedOut.storeKinds')}
              </span>
              <ul className="signed-out__place-list">
                {STORE_KINDS.map((kind) => (
                  <li key={kind.key} className={`is-${kind.kind}`}>
                    <Glyph name={kind.glyph} className="signed-out__glyph" />
                    {t(kind.key)}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <aside
            className="signed-out__offer"
            aria-labelledby="signed-out-offer"
          >
            {/* What credits are for, fanned like a hand of cards behind
                the coin: a theme, a scene, a knob. */}
            <div
              ref={fanRef}
              className={`signed-out__fan${fanShown ? '' : ' is-still'}`}
            >
              {FAN.map((card) => (
                <img
                  key={card.key}
                  className={card.className}
                  src={card.picture}
                  alt=""
                />
              ))}
              <CreditCoin size="l" badge={STARTER_CREDITS} />
            </div>
            <h3 className="signed-out__offer-title" id="signed-out-offer">
              {t(
                `plus.signedOut.offerTitle.${plural}` as TranslationKey,
                count,
              )}
            </h3>
            <p className="signed-out__offer-body">
              {t('plus.signedOut.offerBody')}
            </p>
            <CreateButton size="l" />
            <ol className="signed-out__steps">
              {STEPS.map((step, index) => (
                <li key={step}>
                  <span className="signed-out__step-n">{index + 1}</span>
                  {t(step)}
                </li>
              ))}
            </ol>
            <SignInLink onSignIn={onSignIn} />

            {/* Plus, under the free offer that stays the lead: every scene,
                in both apps, got once signed in. */}
            <SignedOutPlus onSignIn={onSignIn} />

            {/* What an account opens, under the offer it is for: it fills
                what was the offer pane's empty middle, and the two halves
                end together. */}
            <ul className="signed-out__points">
              {POINTS.map((point) => (
                <li key={point.title}>
                  <Glyph name={point.glyph} className="signed-out__glyph" />
                  <span>
                    <b>{t(point.title)}</b>
                    <span>{t(point.body)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
}
