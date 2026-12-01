import { useId } from 'react';
import {
  WALLPAPER_MOTIONS,
  type IWallpaperDaylight,
  type IWallpaperWave,
  type TWallpaperError,
  type TWallpaperMotion,
} from 'common/wallpaper';
import {
  WALLPAPER_FRAME_RATES,
  type TWallpaperFrameRate,
} from 'common/wallpaperFrameRate';
import Glyph from '../community/Glyph';
import { MIN_GRAPH_WAVE_HEIGHT } from '../utils/graphOverlaySettings';
import { snapPercent } from '../utils/percentSnaps';
import { useTranslation } from '../utils/I18nContext';
import SegmentedControl from '../widgets/SegmentedControl';
import Switch from '../widgets/Switch';
import { useMonitorName } from './MonitorStage';
import type { IMonitorPlacement } from './monitorLayout';
import { ERROR_KEYS, FRAME_RATE_COPY, MOTION_COPY } from './wallpaperCopy';
import WallpaperDaylightControl from './WallpaperDaylightControl';
import rangeFill from '../utils/rangeFill';
import '../styles/Dsp.scss';
import './frameRate.scss';

/**
 * The desktop dialog's choices under its monitors (`WallpaperDialog`): how
 * the visualizer moves, and the settings it keeps. Their own components,
 * handed their values, because Help draws the dialog too, for made-up
 * monitors (`help/live/desktopFigures`).
 */

interface IWallpaperMotionPickerProps {
  motion: TWallpaperMotion;
  onMotion: (motion: TWallpaperMotion) => void;
  disabled: boolean;
}

/** With the music, or calm: one of the two, each with what it does. */
export function WallpaperMotionPicker({
  motion,
  onMotion,
  disabled,
}: IWallpaperMotionPickerProps) {
  const { t } = useTranslation();
  const motionName = useId();
  return (
    <fieldset className="wallpaper-motion" disabled={disabled}>
      <legend className="eyebrow">{t('wallpaper.motion')}</legend>
      <div className="wallpaper-motion__options">
        {WALLPAPER_MOTIONS.map((entry) => {
          const copy = MOTION_COPY[entry];
          return (
            <label
              key={entry}
              htmlFor={`${motionName}-${entry}`}
              className={`wallpaper-motion__option wallpaper-motion__option--${entry}`}
            >
              <input
                id={`${motionName}-${entry}`}
                type="radio"
                name={motionName}
                value={entry}
                checked={motion === entry}
                onChange={() => onMotion(entry)}
              />
              <span className="wallpaper-motion__mark" aria-hidden="true">
                <Glyph name={copy.glyph} />
              </span>
              <span className="wallpaper-motion__copy">
                <span className="wallpaper-motion__name">{t(copy.name)}</span>
                <span className="wallpaper-motion__hint">{t(copy.hint)}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

interface IWallpaperDialogSettingsProps {
  wave: IWallpaperWave;
  onWave: (wave: IWallpaperWave) => void;
  follows: boolean;
  onFollows: (follows: boolean) => void;
  /** The chosen monitors' own time of day, for when they do not follow. */
  daylight: IWallpaperDaylight;
  onDaylight: (daylight: IWallpaperDaylight) => void;
  /** The chosen monitors' scenes answer the mouse over the bare desktop. */
  interactive: boolean;
  onInteractive: (interactive: boolean) => void;
  /** How often every background draws: one setting, like the battery's. */
  frameRate: TWallpaperFrameRate;
  onFrameRate: (frameRate: TWallpaperFrameRate) => void;
  pauseOnBattery: boolean;
  onPauseOnBattery: (pause: boolean) => void;
  disabled: boolean;
  /**
   * FluidWallpapers' engine plays the desktop, and how its wallpapers play is
   * set there (`PeerDesktopNotice` says so): everything here but the frame
   * rate, which travels with each scene, stands still.
   */
  heldElsewhere?: boolean;
}

/**
 * The wave's height and place, following the graph, the time of day when it
 * does not, the mouse, how often the backgrounds draw, and battery power.
 */
export function WallpaperDialogSettings({
  wave,
  onWave,
  follows,
  onFollows,
  daylight,
  onDaylight,
  interactive,
  onInteractive,
  frameRate,
  onFrameRate,
  pauseOnBattery,
  onPauseOnBattery,
  disabled: busy,
  heldElsewhere = false,
}: IWallpaperDialogSettingsProps) {
  const { t } = useTranslation();
  const disabled = busy || heldElsewhere;
  const waveHeightId = useId();
  const wavePositionId = useId();
  const followId = useId();
  const mouseId = useId();
  const batteryId = useId();
  return (
    <div className="wallpaper-dialog__settings">
      <div className="wallpaper-dialog__setting wallpaper-wave">
        <label htmlFor={waveHeightId} title={t('graph.waveHeightHint')}>
          {t('graph.waveHeight')}
        </label>
        <input
          id={waveHeightId}
          type="range"
          min={MIN_GRAPH_WAVE_HEIGHT * 100}
          max={100}
          step={1}
          value={Math.round(wave.height * 100)}
          style={rangeFill(
            Math.round(wave.height * 100),
            MIN_GRAPH_WAVE_HEIGHT * 100,
            100,
          )}
          disabled={disabled}
          onChange={(event) =>
            onWave({
              ...wave,
              height: snapPercent(Number(event.target.value)) / 100,
            })
          }
        />
        <span className="wallpaper-wave__value">
          {t('graph.scene.percent', {
            percent: String(Math.round(wave.height * 100)),
          })}
        </span>
      </div>
      <div className="wallpaper-dialog__setting wallpaper-wave">
        <label htmlFor={wavePositionId} title={t('graph.wavePositionHint')}>
          {t('graph.wavePosition')}
        </label>
        <input
          id={wavePositionId}
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(wave.position * 100)}
          style={rangeFill(Math.round(wave.position * 100), 0, 100)}
          disabled={disabled}
          onChange={(event) =>
            onWave({
              ...wave,
              position: Number(event.target.value) / 100,
            })
          }
        />
        <span className="wallpaper-wave__value">
          {t('graph.scene.percent', {
            percent: String(Math.round(wave.position * 100)),
          })}
        </span>
      </div>
      <div className="wallpaper-dialog__setting">
        <span className="wallpaper-dialog__setting-copy">
          <label htmlFor={followId}>{t('wallpaper.follow')}</label>
          <span>{t('wallpaper.follow.choice')}</span>
        </span>
        <Switch
          id={followId}
          isOn={follows}
          isDisabled={disabled}
          ariaLabel={t('wallpaper.follow')}
          handleToggle={() => onFollows(!follows)}
        />
      </div>
      <WallpaperDaylightControl
        value={daylight}
        onChange={onDaylight}
        onLive={onDaylight}
        followsGraph={follows}
        disabled={disabled}
      />
      <div className="wallpaper-dialog__setting">
        <span className="wallpaper-dialog__setting-copy">
          <label htmlFor={mouseId}>{t('wallpaper.interactive')}</label>
          <span>{t('wallpaper.interactive.hint')}</span>
        </span>
        <Switch
          id={mouseId}
          isOn={interactive}
          isDisabled={disabled}
          ariaLabel={t('wallpaper.interactive')}
          handleToggle={() => onInteractive(!interactive)}
        />
      </div>
      {/* The words under the name say what the choice is for, the same
          whichever is chosen: a line that changed with it would move the
          rows under it each time it wrapped differently. What each segment
          costs is on its own title. */}
      <div className="wallpaper-dialog__setting wallpaper-rate">
        <span className="wallpaper-dialog__setting-copy">
          <span className="wallpaper-rate__name">
            {t('wallpaper.frameRate')}
          </span>
          <span>{t('wallpaper.frameRate.hint')}</span>
        </span>
        <SegmentedControl
          name={t('wallpaper.frameRate')}
          value={frameRate}
          isDisabled={busy}
          options={WALLPAPER_FRAME_RATES.map((rate) => ({
            value: rate,
            label: t(FRAME_RATE_COPY[rate].name),
            title: t(FRAME_RATE_COPY[rate].hint),
          }))}
          onChange={(next) => {
            const rate = WALLPAPER_FRAME_RATES.find((entry) => entry === next);
            if (rate) {
              onFrameRate(rate);
            }
          }}
        />
      </div>
      <div className="wallpaper-dialog__setting">
        <span className="wallpaper-dialog__setting-copy">
          <label htmlFor={batteryId}>{t('wallpaper.pauseOnBattery')}</label>
          <span>{t('wallpaper.pauseOnBattery.hint')}</span>
        </span>
        <Switch
          id={batteryId}
          isOn={pauseOnBattery}
          isDisabled={disabled}
          ariaLabel={t('wallpaper.pauseOnBattery')}
          handleToggle={() => onPauseOnBattery(!pauseOnBattery)}
        />
      </div>
    </div>
  );
}

/** Why each chosen monitor did not take the visualizer, under the choices. */
export function WallpaperDialogErrors({
  failures,
  placements,
}: {
  failures: readonly { displayId: number; error?: TWallpaperError }[];
  placements: readonly IMonitorPlacement[];
}) {
  const { t } = useTranslation();
  const monitorName = useMonitorName();
  if (failures.length === 0) {
    return null;
  }
  return (
    <ul className="wallpaper-dialog__errors" role="alert">
      {failures.map((failure) => {
        const placement = placements.find(
          (entry) => entry.display.id === failure.displayId,
        );
        return (
          <li key={failure.displayId}>
            {placement && (
              <span className="wallpaper-dialog__error-monitor">
                {monitorName(placement)}
              </span>
            )}
            <span>{t(ERROR_KEYS[failure.error ?? 'unavailable'])}</span>
          </li>
        );
      })}
    </ul>
  );
}
