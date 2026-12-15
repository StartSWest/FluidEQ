/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ErrorDescription } from '../../common/errors';
import {
  dspPresetRowHint,
  type IDspCatalogEntry,
} from '../dsp/dspPresetCatalog';
import { toggleFavouriteDspPreset } from '../dsp/favouriteDspPresets';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import OwnPresetTile from './ownPresets/OwnPresetTile';
import {
  copyPresetLink,
  sharePresetToForum,
} from './ownPresets/share/presetShareActions';
import type useOwnPresetActions from './ownPresets/useOwnPresetActions';
import PresetTile from './presetCard/PresetTile';
import { useFeatureOn } from '../utils/features';
import type { IPresetCurveDesign } from './presetCard/presetCardDrawing';

interface IEqPresetTilesProps {
  presets: readonly IDspCatalogEntry[];
  /** Every preset the app knows, so a star given here keeps the others. */
  catalog: readonly IDspCatalogEntry[];
  favourites: ReadonlySet<string>;
  activeId: string;
  isApo: boolean;
  isDisabled: boolean;
  curveDesign: IPresetCurveDesign;
  renamingId: string | undefined;
  own: ReturnType<typeof useOwnPresetActions>;
  onPlay: (presetId: string) => void;
  onRenamingChange: (presetId: string | undefined) => void;
  onAskDelete: (presetId: string) => void;
  onExport: (preset: IDspCatalogEntry) => void;
}

/**
 * The Preset tab's tiles for the presets the app holds: one of the
 * listener's own (`OwnPresetTile`) or a factory preset (`PresetTile`), each
 * with its star in the same list the preset picks keep.
 */
const EqPresetTiles = ({
  presets,
  catalog,
  favourites,
  activeId,
  isApo,
  isDisabled,
  curveDesign,
  renamingId,
  own,
  onPlay,
  onRenamingChange,
  onAskDelete,
  onExport,
}: IEqPresetTilesProps) => {
  const { t } = useTranslation();
  const { setGlobalError } = useFluidEqLayers();
  // With the DSP part switched off, a card's rack is said as not playing:
  // the same line, in the same place, cut short like any long one.
  const isRackHeard = useFeatureOn('dsp');
  return (
    <>
      {presets.map((preset) => {
        const isFavourite = favourites.has(preset.id);
        const starLabel = t(
          isFavourite
            ? 'library.playlist.removeFromFavorites'
            : 'library.playlist.addToFavorites',
        );
        const toggleStar = () =>
          toggleFavouriteDspPreset(
            preset.id,
            catalog.map((one) => one.id),
          );
        const rack = dspPresetRowHint(preset, t);
        let hint = rack;
        if (isApo) {
          hint = t('dsp.quick.apo');
        } else if (!isRackHeard) {
          hint = t('features.dspOff.hint', { rack });
        }
        if (preset.group === 'saved') {
          return (
            <OwnPresetTile
              key={preset.id}
              preset={preset}
              curveDesign={curveDesign}
              hint={hint}
              isPlaying={preset.id === activeId}
              isDisabled={isDisabled}
              isRenaming={renamingId === preset.id}
              isFavourite={isFavourite}
              starLabel={starLabel}
              onToggleStar={toggleStar}
              onApply={() => onPlay(preset.id)}
              onEdit={() => own.edit(preset.id)}
              onRenameStart={() => onRenamingChange(preset.id)}
              onRenameEnd={(name) => {
                onRenamingChange(undefined);
                if (name !== undefined) {
                  own.rename(preset.id, name);
                }
              }}
              onDuplicate={() => own.duplicate(preset.id)}
              onAskDelete={() => onAskDelete(preset.id)}
              onShare={() => {
                sharePresetToForum(preset, t).catch((error: unknown) =>
                  setGlobalError(error as ErrorDescription),
                );
              }}
              onCopyLink={() => copyPresetLink(preset)}
              onExport={() => onExport(preset)}
            />
          );
        }
        return (
          <PresetTile
            key={preset.id}
            preset={preset}
            hint={hint}
            isPlaying={preset.id === activeId}
            isDisabled={isDisabled}
            isFavourite={isFavourite}
            starLabel={starLabel}
            design={curveDesign}
            onToggleStar={toggleStar}
            onApply={() => onPlay(preset.id)}
            onEditCopy={() => own.editCopy(preset.id)}
          />
        );
      })}
    </>
  );
};

export default EqPresetTiles;
