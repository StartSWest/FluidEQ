/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import type { TCommunitySort } from '../../../common/presetShare/presetCommunity';
import { sharedPresetPageUrl } from '../../../common/presetShare/sharedPresetLink';
import type { ErrorDescription } from '../../../common/errors';
import type { IDspCatalogEntry } from '../../dsp/dspPresetCatalog';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import useAddSharedPreset from '../ownPresets/share/useAddSharedPreset';
import ReportPresetDialog from '../ownPresets/rating/ReportPresetDialog';
import type { IPresetCurveDesign } from '../presetCard/presetCardDrawing';
import PeoplePresetNotes from './PeoplePresetNotes';
import PeoplePresetTile from './PeoplePresetTile';
import {
  ensureCommunity,
  ensureFeatured,
  searchCommunity,
  usePeoplePresets,
  type IPeopleList,
  type IPeoplePreset,
} from './peoplePresets';
import usePeopleTrial from './usePeopleTrial';

export type TPeopleGroup = 'featured' | 'community';

export const isPeopleGroup = (group: string): group is TPeopleGroup =>
  group === 'featured' || group === 'community';

interface IPeopleTabOptions {
  catalog: readonly IDspCatalogEntry[];
  query: string;
  isDisabled: boolean;
  curveDesign: IPresetCurveDesign;
  onPoint: (id: string) => void;
}

/**
 * Featured and Community in the Preset tab: the two lists, which order
 * Community is in, the trial, Add, Copy link and Report, and the tiles and
 * notes they are drawn with — everything the tab needs from "From people",
 * so the tab itself only places them.
 *
 * Both lists are asked for when the tab first opens, and kept for the
 * window's life (`peoplePresets.ts`). A server without them (0135 not
 * deployed) hides the groups, as it hides a preset's stars.
 */
const usePeopleTab = ({
  catalog,
  query,
  isDisabled,
  curveDesign,
  onPoint,
}: IPeopleTabOptions) => {
  const { setGlobalError } = useFluidEqLayers();
  const lists = usePeoplePresets();
  const trial = usePeopleTrial();
  const add = useAddSharedPreset();
  const [sort, setSort] = useState<TCommunitySort>('top');
  const [reporting, setReporting] = useState<IPeoplePreset | undefined>(
    undefined,
  );
  const [reported, setReported] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    ensureFeatured().catch(() => undefined);
  }, []);
  useEffect(() => {
    ensureCommunity(sort).catch(() => undefined);
  }, [sort]);
  // The server holds far more of Community than a page: a search asks it.
  useEffect(() => {
    searchCommunity(query).catch(() => undefined);
  }, [query]);

  const community = lists.community[sort];
  const listOf = (group: TPeopleGroup): IPeopleList =>
    group === 'featured' ? lists.featured : community;
  // A server with no such lists shows no such groups; a pick list with
  // nothing in it yet is no group either, as an empty Favourites is none.
  const groups: TPeopleGroup[] = [
    ...(lists.featured.state !== 'unavailable' &&
    !(lists.featured.state === 'ready' && lists.featured.presets.length === 0)
      ? (['featured'] as const)
      : []),
    ...(lists.community.top.state !== 'unavailable'
      ? (['community'] as const)
      : []),
  ];

  const held = [
    ...lists.featured.presets,
    ...lists.community.top.presets,
    ...lists.community.new.presets,
    ...lists.community.week.presets,
    ...lists.search.presets,
  ];
  const find = (id: string | undefined): IPeoplePreset | undefined =>
    id === undefined ? undefined : held.find((preset) => preset.id === id);
  const searched = Array.from(
    new Map(held.map((preset) => [preset.id, preset] as const)).values(),
  ).filter((preset) => preset.name.toLocaleLowerCase().includes(query));

  const keptIds = new Set(
    catalog.flatMap((entry) =>
      entry.group === 'saved' && entry.sharedId ? [entry.sharedId] : [],
    ),
  );

  /** Pressed: tried; pressed again while it plays, the listener's sound back. */
  const press = (preset: IPeoplePreset) => {
    if (trial.trying === preset.id) {
      trial.stop();
    } else if (trial.canTry) {
      trial.start(preset);
    }
  };

  const keep = async (preset: IPeoplePreset) => {
    trial.forget();
    try {
      await add(
        {
          name: preset.name,
          settings: preset.settings,
          ...(preset.curve ? { curve: preset.curve } : {}),
        },
        preset.sharedId,
      );
    } catch (error) {
      setGlobalError(error as ErrorDescription);
      throw error;
    }
  };

  const tile = (preset: IPeoplePreset) => (
    <PeoplePresetTile
      key={preset.id}
      preset={preset}
      design={curveDesign}
      isPlaying={trial.trying === preset.id}
      isDisabled={isDisabled}
      onPress={() => press(preset)}
      onPoint={() => onPoint(preset.id)}
      onAdd={() => {
        keep(preset).catch(() => undefined);
      }}
      onCopyLink={() => {
        navigator.clipboard
          .writeText(sharedPresetPageUrl(preset.sharedId))
          .catch(() => undefined);
      }}
      onReport={() => setReporting(preset)}
    />
  );

  const notes = (preset: IPeoplePreset) => (
    <PeoplePresetNotes
      preset={preset}
      isTrying={trial.trying === preset.id}
      canTry={trial.canTry}
      isInYours={keptIds.has(preset.sharedId)}
      isReported={reported.has(preset.sharedId)}
      isDisabled={isDisabled}
      onAdd={() => keep(preset)}
      onReport={() => setReporting(preset)}
    />
  );

  const dialogs = reporting && (
    <ReportPresetDialog
      sharedId={reporting.sharedId}
      name={reporting.name}
      review={null}
      onClose={(sent) => {
        if (sent) {
          const { sharedId } = reporting;
          setReported((before) => new Set(before).add(sharedId));
        }
        setReporting(undefined);
      }}
    />
  );

  return {
    groups,
    listOf,
    /** The rail's count: all of Community, whichever order is showing. */
    railListOf: (group: TPeopleGroup): IPeopleList =>
      group === 'featured' ? lists.featured : lists.community.top,
    sort,
    setSort,
    /** Searching: the presets held whose names match, and the server's. */
    searched,
    isSearching: lists.search.state === 'loading',
    find,
    trying: trial.trying,
    press,
    /** The listener's own sound back: Featured and Community left. */
    stop: trial.stop,
    tile,
    notes,
    dialogs,
    retry: (group: TPeopleGroup) => {
      (group === 'featured' ? ensureFeatured() : ensureCommunity(sort)).catch(
        () => undefined,
      );
    },
    more: () => {
      ensureCommunity(sort, true).catch(() => undefined);
    },
  };
};

export default usePeopleTab;
