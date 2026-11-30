/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import VoicingIcon from '../../icons/VoicingIcon';
import { useTranslation } from '../../utils/I18nContext';
import PresetCardCurve from '../presetCard/PresetCardCurve';
import PresetMenu, {
  type IPresetMenuItem,
  usePresetMenu,
} from '../presetCard/PresetMenu';
import type { IPresetCurveDesign } from '../presetCard/presetCardDrawing';
import PeopleLikes from './PeopleLikes';
import type { IPeoplePreset } from './peoplePresets';

interface IPeoplePresetTileProps {
  preset: IPeoplePreset;
  design: IPresetCurveDesign;
  isPlaying: boolean;
  isDisabled: boolean;
  onPress: () => void;
  onPoint: () => void;
  onAdd: () => void;
  onCopyLink: () => void;
  onReport: () => void;
}

/**
 * A Featured or Community preset on the Preset tab: the same card as every
 * preset — glyph, name, a line under it and the curve along its foot — the
 * line saying who shared it and how many liked it, a pick saying "FluidEQ
 * pick" in place of who shared it. Pressed, it is tried, never kept
 * (`usePeopleTrial`).
 *
 * No star: a star files a preset first in the picks, and a preset that is
 * not the listener's yet is kept with Add, which its ⋯ offers beside Copy
 * link and Report, the presses its notes hold.
 */
const PeoplePresetTile = ({
  preset,
  design,
  isPlaying,
  isDisabled,
  onPress,
  onPoint,
  onAdd,
  onCopyLink,
  onReport,
}: IPeoplePresetTileProps) => {
  const { t } = useTranslation();
  const menu = usePresetMenu();
  const items: IPresetMenuItem[] = [
    {
      key: 'add',
      icon: 'download',
      label: t('presetShare.card.add'),
      run: onAdd,
      isDisabled,
    },
    {
      key: 'link',
      icon: 'copyText',
      label: t('presetCommunity.copyLink'),
      run: onCopyLink,
    },
    {
      key: 'report',
      icon: 'flag',
      label: t('presetCommunity.report'),
      run: onReport,
      startsGroup: true,
    },
  ];
  return (
    <div
      className="eq-preset-tab__cell people-preset-tile"
      data-preset-id={preset.id}
      onContextMenu={menu.onContextMenu}
    >
      <button
        type="button"
        className="eq-preset-tab__tile"
        aria-pressed={isPlaying}
        disabled={isDisabled}
        onPointerEnter={onPoint}
        onFocus={onPoint}
        onClick={onPress}
      >
        <VoicingIcon profileId="ownCurve" className="eq-preset-tab__glyph" />
        <span className="eq-preset-tab__words">
          <strong>{preset.name}</strong>
          <span className="people-preset-tile__line">
            {/* A pick wears its mark where the sharer's name goes: the
                name is in its notes, and both on one line cut the name
                to a letter. */}
            {preset.featured ? (
              <span className="people-preset-tile__pick">
                {t('presetCommunity.pick')}
              </span>
            ) : (
              <span className="people-preset-tile__author">
                {preset.author ?? t('presetCommunity.member')}
              </span>
            )}
            <PeopleLikes count={preset.likes} />
          </span>
        </span>
        <PresetCardCurve
          curve={preset.curve}
          design={design}
          tone={isPlaying ? 'playing' : 'plain'}
        />
      </button>
      <PresetMenu
        subject={preset.name}
        label={t('eq.own.more', { name: preset.name })}
        items={items}
        isOpen={menu.isOpen}
        onOpenChange={menu.setOpen}
        buttonClassName="own-preset-tile__more eq-preset-tab__more"
        onPoint={onPoint}
      />
    </div>
  );
};

export default PeoplePresetTile;
