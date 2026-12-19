/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { BRAND_MARK } from 'common/branding';
import { useAccount } from '../account/accountStore';
import LibraryPlayingBars from '../library/LibraryPlayingBars';
import { useTranslation } from '../utils/I18nContext';
import { useOnePlaying, useTileAttention } from '../utils/onePlaying';
import GraphSceneRemove from './GraphSceneRemove';
import GraphSceneReport from './GraphSceneReport';
import LookFavoriteStar from './LookFavoriteStar';
import { originOf, type TFreshness } from './lookPickerFilter';
import { openLookPickerMaker } from './lookPickerPlaces';
import {
  FAMILY_KEYS,
  favoriteKeyOfStyle,
  type IPlusRow,
  type IStyleRow,
} from './lookPickerRows';
import { LockBadge, SceneThumbnail } from './lookPickerParts';
import useTileClip from './lookTileClips';
import LookTileArt from './LookTileArt';
import SceneClip from '../plus/SceneClip';

/**
 * The picker's tiles: a scene's picture or a style's drawing, its name, and
 * under it who made it and which version is here (Ivan, 2026-11-19: "give me
 * more cues"). The cues sit where the eye already is - "New" or "Updated" on
 * the picture's corner, "Playing" on the look that is on the graph - instead
 * of in a list of words beside a 72px stamp.
 */

/**
 * Who made it, as a mark before the caption: FluidEQ's wave, the member's
 * own initial in the accent, another member's initial. The same three words
 * as the From tabs, so the tab and the tile say one thing.
 */
export function OriginMark({ row }: { row: IStyleRow | IPlusRow }) {
  const origin = originOf(row);
  if (origin === 'fluideq') {
    return (
      <svg
        className="look-picker__origin look-picker__origin--fluideq"
        viewBox={BRAND_MARK.viewBox}
        aria-hidden="true"
        focusable="false"
      >
        <path d={BRAND_MARK.path} />
      </svg>
    );
  }
  const name = 'author' in row && row.author ? row.author : '';
  return (
    <span
      className={`look-picker__origin look-picker__origin--${origin}`}
      aria-hidden="true"
    >
      {origin === 'yours' ? '' : name.slice(0, 1).toLocaleUpperCase()}
    </span>
  );
}

/** "Playing", on the picture of the look the graph is showing. */
function PlayingChip() {
  const { t } = useTranslation();
  return (
    <span className="look-picker__playing">
      <span className="library-list__playing-mark">
        <LibraryPlayingBars />
      </span>
      {t('graph.picker.playing')}
    </span>
  );
}

/**
 * What the caption under a scene says: who made it and its version, or -
 * for a version not played here yet - what its maker wrote about it, which
 * is the more useful line until it has been heard.
 */
export const useSceneCaption = (
  row: IPlusRow,
  fresh: TFreshness | undefined,
) => {
  const { t } = useTranslation();
  if (fresh === 'updated' && row.version !== undefined) {
    return {
      text: row.versionNote
        ? t('graph.version.caption', {
            version: String(row.version),
            note: row.versionNote,
          })
        : t('graph.version.captionBare', { version: String(row.version) }),
      version: undefined,
      namesMaker: false,
    };
  }
  let text = t('account.plus.eyebrow');
  if (row.maker === 'mine') {
    text = t('graph.member.mine');
  } else if (row.author) {
    text = t('graph.member.by', { name: row.author });
  }
  let version: string | undefined;
  if (row.latest !== undefined && row.version !== undefined) {
    version = t('graph.version.haveNewer', {
      have: String(row.version),
      version: String(row.latest),
    });
  } else if (row.version !== undefined) {
    version = t('graph.version.short', { version: String(row.version) });
  }
  return { text, version, namesMaker: true };
};

/**
 * Who made a scene, as its caption says it, and - where the row knows the
 * maker's gallery page and the picker can be left - the way there: the mark
 * and the words become one quiet button, as the gallery card's own "by ..."
 * is (`gallery-card__by`). Beside the tile's pick, never inside it: a
 * button in a button is no control at all, and a press on the maker must
 * not play the scene.
 */
export function SceneMaker({
  row,
  text,
  namesMaker,
  onLeave,
}: {
  row: IPlusRow;
  text: string;
  /** The words name the maker, not the version's note. */
  namesMaker: boolean;
  onLeave?: () => void;
}) {
  const { t } = useTranslation();
  const account = useAccount();
  const maker = row.makerPage;
  const words = <span className="look-picker__caption-text">{text}</span>;
  if (!namesMaker || !maker || !onLeave) {
    return (
      <>
        <OriginMark row={row} />
        {words}
      </>
    );
  }
  const label = t('graph.picker.seeMaker', {
    name: maker.name ?? maker.handle ?? row.author ?? text,
  });
  return (
    <button
      type="button"
      className="look-picker__maker"
      aria-label={label}
      title={label}
      onClick={() =>
        openLookPickerMaker(maker, onLeave, account.status === 'signed-in')
      }
    >
      <OriginMark row={row} />
      {words}
    </button>
  );
}

interface ISceneTileProps {
  row: IPlusRow;
  fresh: TFreshness | undefined;
  selected: boolean;
  /** Starred into Favorites (`lookFavorites.ts`). */
  starred: boolean;
  /** The grid's one Tab stop: the chosen look, or the first. */
  tabbable: boolean;
  onChoose: (lookId: string) => void;
  /** Leaves the picker, for the maker's page; none draws the maker plain. */
  onLeave?: () => void;
}

export function LookPickerSceneTile({
  row,
  fresh,
  selected,
  starred,
  tabbable,
  onChoose,
  onLeave,
}: ISceneTileProps) {
  const { t } = useTranslation();
  const caption = useSceneCaption(row, fresh);
  // The scene's published clip over its picture while this is the one tile
  // that plays - the pointer or the keyboard on it (`lookTileClips.tsx`);
  // the picture stays under it until a frame is painted. The whole item
  // answers, its report and remove buttons included.
  const { attention, handlers } = useTileAttention();
  const clip = useTileClip(row.thumbnail, attention);
  return (
    <div
      className="look-picker__item"
      onPointerEnter={handlers.onPointerEnter}
      onPointerLeave={handlers.onPointerLeave}
      onFocus={handlers.onFocus}
      onBlur={handlers.onBlur}
    >
      <button
        type="button"
        className={`look-picker__pick look-picker__tile${
          selected ? ' is-selected' : ''
        }${row.locked ? ' is-locked' : ''}`}
        aria-pressed={selected}
        tabIndex={tabbable ? 0 : -1}
        title={row.locked ? t('graph.scene.locked') : row.name}
        onClick={() => onChoose(row.id)}
      >
        <span className="look-picker__art">
          <SceneThumbnail row={row} />
          {clip && <SceneClip url={clip} className="look-picker__clip" />}
          {fresh === 'new' && (
            <span className="look-picker__flag">{t('graph.version.new')}</span>
          )}
          {fresh === 'updated' && (
            <span className="look-picker__flag look-picker__flag--quiet">
              {t('graph.picker.updated')}
            </span>
          )}
          {row.locked && <LockBadge label={t('graph.scene.badge')} />}
          {selected && <PlayingChip />}
        </span>
        <span className="look-picker__name">{row.name}</span>
      </button>
      {/* Under the pick rather than in it, so its maker can be a way to
          their gallery page (`SceneMaker`). */}
      <span className="look-picker__caption">
        <SceneMaker
          row={row}
          text={caption.text}
          namesMaker={caption.namesMaker}
          onLeave={onLeave}
        />
        {caption.version && (
          <span
            className={`look-picker__version${
              row.latest !== undefined ? ' has-newer' : ''
            }`}
          >
            {caption.version}
          </span>
        )}
      </span>
      {/* Another member's scene: theirs to be reported, from where it is
          played. Never one's own, which has no author name here. */}
      <LookFavoriteStar
        favoriteKey={row.id}
        name={row.name}
        starred={starred}
        tabbable={tabbable || attention}
      />
      {row.author && <GraphSceneReport lookId={row.id} name={row.name} />}
      <GraphSceneRemove lookId={row.id} name={row.name} />
    </div>
  );
}

interface IStyleTileProps {
  row: IStyleRow;
  selected: boolean;
  starred: boolean;
  tabbable: boolean;
  onChoose: (lookId: string) => void;
}

/**
 * A standard style or one the member saved: the look itself on its plate
 * (`LookTileArt`), live while it is the one tile that plays - the pointer or
 * the keyboard on it (`onePlaying.ts`) - and its still otherwise.
 */
export function LookPickerStyleTile({
  row,
  selected,
  starred,
  tabbable,
  onChoose,
}: IStyleTileProps) {
  const { t } = useTranslation();
  const { attention, handlers } = useTileAttention();
  const playing = useOnePlaying(attention);
  // The item, as a scene's is, so the star can stand beside the pick.
  return (
    <div
      className="look-picker__item"
      onPointerEnter={handlers.onPointerEnter}
      onPointerLeave={handlers.onPointerLeave}
      onFocus={handlers.onFocus}
      onBlur={handlers.onBlur}
    >
      <button
        type="button"
        className={`look-picker__pick look-picker__tile look-picker__tile--style${
          selected ? ' is-selected' : ''
        }`}
        aria-pressed={selected}
        tabIndex={tabbable ? 0 : -1}
        title={row.name}
        onClick={() => onChoose(row.id)}
      >
        <span className="look-picker__art look-picker__art--style">
          <LookTileArt look={row.look} playing={playing} />
          {selected && <PlayingChip />}
        </span>
        <span
          className={`look-picker__name${
            row.yours ? ' graph-look-name--custom' : ''
          }`}
        >
          {row.name}
        </span>
        <span className="look-picker__caption">
          {row.yours && <OriginMark row={row} />}
          <span className="look-picker__caption-text">
            {row.yours
              ? t('graph.picker.yourStyle')
              : t(FAMILY_KEYS[row.family])}
          </span>
        </span>
      </button>
      <LookFavoriteStar
        favoriteKey={favoriteKeyOfStyle(row)}
        name={row.name}
        starred={starred}
        tabbable={tabbable || attention}
      />
    </div>
  );
}
