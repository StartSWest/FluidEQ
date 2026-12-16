/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useLayoutEffect, useRef, useState } from 'react';
import { findRecordPreset } from '../dsp/recordPresets';
import type { TranslationKey } from '../../common/i18n/en';
import { searchMatcher } from '../../common/searchText';
import {
  NONE_CHAIN_ID,
  QUICK_DSP_PRESETS,
  activeDspPresetId,
  useDspPresetCatalog,
  type IDspCatalogEntry,
} from '../dsp/dspPresetCatalog';
import {
  applyDspSettings,
  persistDspSettings,
  useDspSettings,
} from '../dsp/store';
import { useDspPresetSelection } from '../dsp/useDspPresetSelection';
import MenuIcon from '../icons/MenuIcon';
import GameSoundPresetButton from '../games/GameSoundPresetButton';
import { useSoundingGame } from '../games/useGameSound';
import VoicingIcon from '../icons/VoicingIcon';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import {
  takeEqPresetToShow,
  useEqPresetQuery,
  useEqPresetToShow,
} from './eqLayerTab';
import NewPresetTile from './ownPresets/NewPresetTile';
import {
  OwnPresetNotes,
  OwnPresetsEmptyNotes,
} from './ownPresets/OwnPresetNotes';
import useOwnPresetActions from './ownPresets/useOwnPresetActions';
import { FactoryPresetNotes } from './presetCard/PresetNotes';
import EqPresetTiles from './EqPresetTiles';
import usePresetCurveDesign from './presetCard/usePresetCurveDesign';
import OwnPresetExportDialog from './ownPresets/share/OwnPresetExportDialog';
import SharedPresetImportDialog from './ownPresets/share/SharedPresetImportDialog';
import {
  CommunitySort,
  PeopleListBody,
  PeopleRailGroups,
  peopleGroupLabel,
} from './people/PeopleRail';
import { takePeopleTry, usePeopleTryAsked } from './people/peopleTrialState';
import PresetCurveEdit from './ownPresets/PresetCurveEdit';
import KeptDraftBar from './ownPresets/KeptDraftBar';
import { usePresetEditSession } from './ownPresets/presetEditSession';
import { useFeatureOn } from '../utils/features';
import usePeopleTab, {
  isPeopleGroup,
  type TPeopleGroup,
} from './people/usePeopleTab';

type TPresetGroup = 'favorites' | 'saved' | 'classic' | 'genre';

const GROUP_LABEL: Record<TPresetGroup, TranslationKey> = {
  favorites: 'dsp.favorites.title',
  saved: 'dsp.eqPreset.saved',
  classic: 'dsp.quick.classics',
  genre: 'voicing.groupGenre',
};

/**
 * Yours first, and there even when it is empty (Ivan, 2026-11-20, own
 * presets): it is where New preset is, and a group that came and went with
 * its first preset would leave nowhere to make one.
 */
const GROUPS: readonly TPresetGroup[] = [
  'saved',
  'favorites',
  'classic',
  'genre',
];

/**
 * The Preset tab: every preset the toolbar's pick offers, laid out to be
 * browsed rather than scrolled in a menu (Ivan, 2026-11-16, "One pane, inset
 * cards", EQ · Preset tab): the groups down the side, the presets of one as
 * a grid, and what the one under the pointer (or the one playing) does,
 * beside it. The same list as `VoicingQuickPick` and the same press: a
 * preset picked here is the one the pick shows, and the other way round.
 */
const EqPresetTab = () => {
  const { t } = useTranslation();
  const settings = useDspSettings();
  const { favorites, catalog } = useDspPresetCatalog(t);
  const { isEnabled, isBlockingError, voicing } = useFluidEqLayers();
  const status = useKnownAudioEngineStatus();
  const isApo = status?.engine === 'apo';
  const query = useEqPresetQuery().trim().toLocaleLowerCase();
  const { apply } = useDspPresetSelection(
    settings,
    applyDspSettings,
    persistDspSettings,
    true,
  );
  const chosen = activeDspPresetId(settings, voicing);
  const activeId =
    chosen === undefined || chosen === NONE_CHAIN_ID ? 'none' : chosen;
  const sounding = useSoundingGame();
  const favourites = new Set(favorites.map((preset) => preset.id));

  const members: Record<TPresetGroup, IDspCatalogEntry[]> = {
    favorites,
    saved: catalog.filter((preset) => preset.group === 'saved'),
    // Equalizer APO takes a chain's EQ curve and nothing else, so there a
    // Room copy is the chain it copies under a name that promises a room.
    classic: QUICK_DSP_PRESETS.flatMap((id) => {
      const preset = catalog.find((one) => one.id === id);
      return preset && !(isApo && preset.settings.room.enabled) ? [preset] : [];
    }),
    genre: catalog.filter((preset) => preset.group === 'genre'),
  };
  const groups = GROUPS.filter(
    (group) => group === 'saved' || members[group].length > 0,
  );
  const playingGroup = groups.find((group) =>
    members[group].some((preset) => preset.id === activeId),
  );
  const [picked, setPicked] = useState<TPresetGroup | TPeopleGroup | undefined>(
    undefined,
  );
  // A preset the tab was asked to show (`showEqPreset`): asked, then held
  // once taken, until the listener plays one here, another starts playing
  // from anywhere (the titlebar's plate, a song's sound), or the tab is asked
  // for another — so the notes never go on describing a shown preset after
  // the sound has moved on. Its group is the one open from the render the
  // ask arrives in, so the tab is never drawn on the group it was left on
  // first.
  const toShow = useEqPresetToShow();
  const [held, setHeld] = useState<
    { id: string; whilePlaying: string } | undefined
  >(undefined);
  const heldId =
    held !== undefined && held.whilePlaying === activeId ? held.id : undefined;
  const shownId = toShow ?? heldId;
  const shownGroup =
    shownId === undefined
      ? undefined
      : groups.find((one) => members[one].some((p) => p.id === shownId));
  const [renamingId, setRenamingId] = useState<string | undefined>(undefined);
  const [askingId, setAskingId] = useState<string | undefined>(undefined);
  const [exporting, setExporting] = useState<IDspCatalogEntry | undefined>(
    undefined,
  );
  const [isImporting, setImporting] = useState(false);
  const own = useOwnPresetActions();
  const editSession = usePresetEditSession();
  const isDspOn = useFeatureOn('dsp');
  const isDraftHere = editSession !== undefined && !editSession.gaming;
  // With DSP off a draft is edited here, unless it was put aside to browse
  // or parked by a pick; then it waits in its bar over the presets.
  const isEditingCurveHere =
    isDraftHere && !isDspOn && !editSession.parked && !editSession.isAside;
  const curveDesign = usePresetCurveDesign();
  const gridRef = useRef<HTMLDivElement>(null);
  // Not while a preset is being put on: disabling every tile for that half
  // second dimmed the whole grid and brought it back, which read as every
  // preset blinking at each press (Ivan, 2026-11-17). A second press needs
  // no guard either: `apply` counts its presses and only the last one lands.
  const isDisabled = isBlockingError || !isEnabled;
  const people = usePeopleTab({
    catalog,
    query,
    isDisabled,
    curveDesign,
  });
  const peopleGroups: readonly string[] = people.groups;
  // A people group the server no longer offers falls back like any other.
  const pickedGroup =
    picked !== undefined &&
    (!isPeopleGroup(picked) || peopleGroups.includes(picked))
      ? picked
      : undefined;
  const group: TPresetGroup | TPeopleGroup =
    (toShow === undefined ? pickedGroup : undefined) ??
    shownGroup ??
    playingGroup ??
    'genre';
  const peopleGroup = !query && isPeopleGroup(group) ? group : undefined;

  // A Featured or Community row picked in the preset picker: its group
  // opened, and the preset tried here, where the trial lives.
  const askedTry = usePeopleTryAsked();
  const askedPreset = people.find(askedTry);
  useLayoutEffect(() => {
    if (!askedPreset) {
      return;
    }
    takePeopleTry();
    setPicked(askedPreset.featured ? 'featured' : 'community');
    people.press(askedPreset);
    gridRef.current
      ?.querySelector(`[data-preset-id="${CSS.escape(askedPreset.id)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
    // `people.press` is a new function each render; the ask is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per ask
  }, [askedPreset]);

  /** A group chosen in the rail: leaving From people ends a trial. */
  const pickGroup = (next: TPresetGroup | TPeopleGroup) => {
    if (!isPeopleGroup(next)) {
      people.stop();
    }
    setPicked(next);
  };

  // The ask taken: held from now on, the group the listener had picked let
  // go of, and its tile brought into view in the grid that now holds it.
  useLayoutEffect(() => {
    if (toShow === undefined) {
      return;
    }
    setHeld({ id: toShow, whilePlaying: activeId });
    setPicked(undefined);
    takeEqPresetToShow();
    gridRef.current
      ?.querySelector(`[data-preset-id="${CSS.escape(toShow)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [toShow, activeId]);

  // A preset played is the one the notes follow, not one shown before it.
  // A shared preset on trial is let go by the pick, which is written down
  // (`usePeopleTrial`), so the tab's own sound is never put back over it.
  const play = (presetId: string) => {
    setHeld(undefined);
    apply(presetId).catch(() => undefined);
  };

  // A search looks in every group at once, each preset once, with the app's
  // one smart search: "jpop" finds J-pop (`common/searchText.ts`).
  const matchesQuery = searchMatcher(query);
  const searched = Array.from(
    new Map(
      groups
        .flatMap((one) => members[one])
        .map((preset) => [preset.id, preset] as const),
    ).values(),
  ).filter((preset) => matchesQuery(preset.name));
  let shown: IDspCatalogEntry[] = [];
  if (query) {
    shown = searched;
  } else if (!isPeopleGroup(group)) {
    shown = members[group];
  }
  // Yours, with its New preset tile ahead of what it holds.
  const isYours = !query && group === 'saved';
  const peopleShown = query
    ? people.searched
    : (peopleGroup && people.listOf(peopleGroup).presets) || [];
  const shownCount = query
    ? shown.length + peopleShown.length
    : (peopleGroup && people.listOf(peopleGroup).total) || shown.length;

  // The notes are the selected preset's, never the one under the pointer
  // (Ivan, 2026-12-15: "that detail pane only should show when user clicks
  // it, not on hover"): a preset whose deletion is being asked holds them
  // until answered, then one the tab was asked to show, then the shared
  // preset on trial, then the one playing.
  const notedId = askingId ?? shownId;
  const focusedPeople = people.find(
    notedId === undefined ? people.trying : notedId,
  );
  const focused = focusedPeople
    ? undefined
    : catalog.find((preset) => preset.id === (notedId ?? activeId));
  const isOwnFocused = focused?.group === 'saved';
  const showsEmptyYours =
    !query && group === 'saved' && members.saved.length === 0;
  // Nothing in the catalogue: no preset at all, or a curve that is none of
  // them, which the tab's chip calls Custom (`EqLayerTabs`) and so does this.
  const isCustom = activeId !== 'none';

  // A game's own sound loaded: the game is the preset, changed only in the
  // Gaming Lab, which the button's place opens.
  if (sounding) {
    return (
      <div className="eq-preset-tab eq-preset-tab--game">
        <GameSoundPresetButton game={sounding} />
      </div>
    );
  }

  // A preset's copy opened with the DSP part switched off: its curve is
  // edited here, across the whole tab, with its own Save and Discard, and its
  // rack is kept as it is (`usePresetEditActions`). The groups and the notes
  // stand aside meanwhile, and its Browse presets brings them back with the
  // draft kept and still playing (`KeptDraftBar`).
  if (isEditingCurveHere) {
    return (
      <div className="eq-preset-tab eq-preset-tab--editing">
        <PresetCurveEdit />
      </div>
    );
  }

  return (
    <div className="eq-preset-tab">
      <nav className="eq-preset-tab__groups" aria-label={t('eq.preset.groups')}>
        {groups.map((one) => (
          <button
            key={one}
            type="button"
            className="eq-preset-tab__group"
            aria-pressed={!query && one === group}
            onClick={() => pickGroup(one)}
          >
            <span>{t(GROUP_LABEL[one])}</span>
            <span className="eq-preset-tab__count">{members[one].length}</span>
          </button>
        ))}
        <PeopleRailGroups
          groups={people.groups}
          active={peopleGroup}
          listOf={people.railListOf}
          onPick={pickGroup}
        />
      </nav>

      <div className="eq-preset-tab__list">
        {/* A draft kept while the presets are browsed: back to it, or keep
          or drop it, from where the next preset is picked. */}
        {isDraftHere && <KeptDraftBar />}
        <div className="eq-preset-tab__head">
          <strong>
            {query && t('eq.preset.results')}
            {!query &&
              t(
                isPeopleGroup(group)
                  ? peopleGroupLabel(group)
                  : GROUP_LABEL[group],
              )}
          </strong>
          {/* A shared list still on its way, or that did not come, has no
              count to give: its grid says why. */}
          {(!peopleGroup || people.listOf(peopleGroup).state === 'ready') && (
            <span>{t('eq.preset.count', { count: shownCount })}</span>
          )}
          {peopleGroup === 'community' && (
            <CommunitySort sort={people.sort} onSort={people.setSort} />
          )}
          {/* A preset somebody shared comes in where the listener's own
              live: a forum post, a link or a file. */}
          {isYours && (
            <button
              type="button"
              className="button small subtle eq-preset-tab__import"
              onClick={() => setImporting(true)}
            >
              <MenuIcon name="download" />
              {t('presetShare.import.button')}
            </button>
          )}
        </div>
        {shown.length === 0 &&
        peopleShown.length === 0 &&
        !isYours &&
        !peopleGroup ? (
          <p className="eq-preset-tab__empty">{t('eq.preset.empty')}</p>
        ) : (
          <div
            className={`eq-preset-tab__grid${
              isYours ? ' eq-preset-tab__grid--own' : ''
            }`}
            ref={gridRef}
          >
            {isYours && <NewPresetTile isDisabled={isDisabled} />}
            {/* Off is a preset of its own, first in the classics, where the
                pick lists it first. */}
            {!query && group === 'classic' && (
              <button
                type="button"
                className="eq-preset-tab__tile"
                aria-pressed={activeId === 'none'}
                disabled={isDisabled}
                onClick={() => {
                  play('none');
                }}
              >
                <VoicingIcon className="eq-preset-tab__glyph" />
                <span className="eq-preset-tab__words">
                  <strong>{t('voicing.none')}</strong>
                  <span>{t('voicing.none.hint')}</span>
                </span>
              </button>
            )}
            <EqPresetTiles
              presets={shown}
              catalog={catalog}
              favourites={favourites}
              activeId={activeId}
              isApo={isApo}
              isDisabled={isDisabled}
              curveDesign={curveDesign}
              renamingId={renamingId}
              own={own}
              onPlay={play}
              onRenamingChange={setRenamingId}
              onAskDelete={setAskingId}
              onExport={setExporting}
            />
            {/* Shared presets the search found, after the tab's own. */}
            {query && people.searched.map(people.tile)}
            {peopleGroup && (
              <PeopleListBody
                group={peopleGroup}
                list={people.listOf(peopleGroup)}
                sort={people.sort}
                onRetry={people.retry}
                onMore={people.more}
              >
                {people.listOf(peopleGroup).presets.map(people.tile)}
              </PeopleListBody>
            )}
          </div>
        )}
      </div>

      <aside className="eq-preset-tab__detail" aria-live="polite">
        {/* Keyed by the preset it describes, so each one comes in on its
          own short fade rather than the words swapping in place (Ivan,
          2026-11-17: "a smooth transition between one and the other, nicely
          but fast"). */}
        <div
          className="eq-preset-tab__detail-body"
          key={
            showsEmptyYours
              ? 'yours-empty'
              : (focusedPeople?.id ?? focused?.id ?? '')
          }
        >
          {focusedPeople && people.notes(focusedPeople)}
          {showsEmptyYours && <OwnPresetsEmptyNotes />}
          {!showsEmptyYours && isOwnFocused && focused && (
            <OwnPresetNotes
              preset={focused}
              isAskingDelete={askingId === focused.id}
              isDisabled={isDisabled}
              onEdit={() => own.edit(focused.id)}
              onDuplicate={() => own.duplicate(focused.id)}
              onRename={() => {
                // Renamed in its tile, so the tile is put in view first.
                if (query === '') {
                  setPicked('saved');
                }
                setRenamingId(focused.id);
              }}
              onAskDelete={() => setAskingId(focused.id)}
              onKeep={() => setAskingId(undefined)}
              onDelete={() => {
                setAskingId(undefined);
                own.remove(focused.id);
              }}
            />
          )}
          {!showsEmptyYours && !isOwnFocused && focused && (
            <FactoryPresetNotes
              preset={focused}
              isDisabled={isDisabled}
              onEditCopy={() => own.editCopy(focused.id)}
            />
          )}
          {!showsEmptyYours && !focused && !focusedPeople && (
            <div className="eq-preset-tab__about">
              <strong>
                {isCustom
                  ? (findRecordPreset(activeId)?.name ??
                    t('dsp.eqPreset.custom'))
                  : t('voicing.none')}
              </strong>
              {!isCustom && <span>{t('voicing.none.hint')}</span>}
            </div>
          )}
        </div>
      </aside>
      {exporting && (
        <OwnPresetExportDialog
          preset={exporting}
          onClose={() => setExporting(undefined)}
        />
      )}
      {isImporting && (
        <SharedPresetImportDialog
          mode="paste"
          onClose={() => setImporting(false)}
        />
      )}
    </div>
  );
};

export default EqPresetTab;
