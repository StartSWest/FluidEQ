/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import DspRailRow from '../dsp/DspRailRow';
import DspSectionIcon, { type TRailIcon } from '../dsp/DspSectionIcon';
import { pieceOfStage, pressForDevice } from '../device/aheadDevices';
import { approachDevice } from '../device/wornDevices';
import { useTranslation } from '../utils/I18nContext';
import {
  GAMING_GROUP_KEYS,
  GAMING_GROUPS,
  GAMING_STAGES,
  TGamingStage,
} from './gamingStages';

/** The game's own sound, while it is the one on. */
interface IGamingPlaying {
  /** Which parts are doing something. */
  lamps: Partial<Record<TGamingStage, boolean>>;
  /** A part's switch on its row: what its card's power switch does. */
  onToggle: (part: TGamingStage) => void;
  /** The parts with a switch: the Curve only while a curve plays. */
  hasSwitch: (part: TGamingStage) => boolean;
}

interface IGamingStageRailProps {
  /**
   * The part open beside the rail; absent while the game's sound is not the
   * one on, when no part is open - only the summary of the sound stands
   * there - and a row marked as chosen over it read as a filter that showed
   * nothing (Ivan, 2026-12-08: "is confusing not showing nothing on the
   * filters"). A row pressed then puts the sound on and opens that part.
   */
  active?: TGamingStage;
  onSelect: (stage: TGamingStage) => void;
  /**
   * Absent while the game's sound is not the one on: there is then no card to
   * switch a stage from either (`GamingStageWaiting` stands in its place),
   * so the rail has no lamps and no switches.
   */
  playing?: IGamingPlaying;
  tuned: readonly TGamingStage[];
}

/**
 * Every part of a game's sound down the side, as the DSP page lists its
 * stages, so tuning a game is one page and not three (Ivan, 2026-11-02).
 * Grouped as the DSP page groups its rail, with the Game filter on top (Ivan,
 * 2026-12-02). While the game's sound is the one on, every part has its own
 * switch on its row, the same rows as the Mic tab's (`DspRailRow`, Ivan,
 * 2026-11-25) — the Curve's is its layer's, there while a curve plays;
 * "tuned" is whether this game's copy has moved away from its profile there.
 */
const GamingStageRail = ({
  active,
  onSelect,
  playing,
  tuned,
}: IGamingStageRailProps) => {
  const { t } = useTranslation();
  return (
    <nav className="dsp-rail gaming-rail" aria-label={t('gaming.tab')}>
      {GAMING_GROUPS.map((group) => (
        <div key={group} className="gaming-rail__group">
          <span className="dsp-rail-group-label">
            {t(GAMING_GROUP_KEYS[group])}
          </span>
          {GAMING_STAGES.filter((stage) => stage.group === group).map(
            ({ id, labelKey }) => {
              const isOn = Boolean(playing?.lamps[id]);
              return (
                <DspRailRow
                  key={id}
                  name={t(labelKey)}
                  isActive={id === active}
                  isOff={playing !== undefined && !isOn}
                  power={
                    playing?.hasSwitch(id)
                      ? {
                          id: `gaming-rail-${id}`,
                          isOn,
                          isDisabled: false,
                          onToggle: () => playing.onToggle(id),
                        }
                      : undefined
                  }
                >
                  <button
                    type="button"
                    className={`dsp-rail-tab${
                      id === active ? ' is-active' : ''
                    }${isOn ? ' is-on' : ''}`}
                    aria-current={id === active ? 'true' : undefined}
                    title={t(labelKey)}
                    onPointerEnter={() =>
                      approachDevice('rack', pieceOfStage(id))
                    }
                    onPointerDown={() => {
                      if (id !== active) {
                        pressForDevice('games', pieceOfStage(id));
                      }
                    }}
                    onClick={() => onSelect(id)}
                  >
                    <DspSectionIcon section={id as TRailIcon} />
                    <span className="dsp-rail-name">{t(labelKey)}</span>
                    {tuned.includes(id) && (
                      <span className="gaming-rail__tuned">
                        {t('gaming.rail.tuned')}
                      </span>
                    )}
                    {playing && (
                      <span className="dsp-rail-lamp" aria-hidden="true" />
                    )}
                  </button>
                </DspRailRow>
              );
            },
          )}
        </div>
      ))}
    </nav>
  );
};

export default GamingStageRail;
