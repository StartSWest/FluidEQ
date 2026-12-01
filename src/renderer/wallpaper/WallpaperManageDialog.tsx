import { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import type {
  IWallpaperDaylight,
  IWallpaperScreen,
  TWallpaperError,
} from '../../common/wallpaper';
import Glyph from '../community/Glyph';
import { authoredDaylight } from '../graph/sceneDaylight';
import DialogFrame from '../components/DialogFrame';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import useModalKeys from '../utils/useModalKeys';
import LookSwatch from './LookSwatch';
import PeerDesktopNotice, {
  usePlayedByFluidWallpapers,
} from './PeerDesktopNotice';
import { useMonitorScene } from './MonitorScenePreview';
import {
  MonitorFace,
  MonitorStage,
  monitorPosition,
  useMonitorName,
  useMonitorLayout,
} from './MonitorStage';
import {
  pausedByPerson,
  playsHere,
  screenDetailKey,
  screenStatusKey,
} from './wallpaperCopy';
import WallpaperDaylightControl from './WallpaperDaylightControl';
import useWallpaperLooks, { type IWallpaperLook } from './wallpaperLooks';
import {
  pauseWallpaper,
  startWallpaper,
  stopWallpaper,
  useWallpaperMutation,
  useWallpaperState,
} from './wallpaperStore';
import '../styles/Button.scss';
import '../styles/WallpaperControls.scss';

/**
 * Failures another try can fix; the rest need something else to change.
 *
 * `refused` is one of them now. Nothing on disk remembers a scene that failed
 * on this computer's graphics any more, so pressing this actually runs it
 * again instead of meeting a refusal; a monitor still never retries one by
 * itself, which is what kept a driver-resetting scene from resetting it again
 * and again.
 */
const RETRYABLE: readonly TWallpaperError[] = [
  'unavailable',
  'host',
  'renderer',
  'audio',
  'refused',
  'peer-failed',
];

/**
 * One monitor's time of day under its row. With no choice of its own it plays
 * at the hour its visualizer was made at, so that is what Off shows: the
 * scene is loaded for it, as the tile in the Set dialog loads it.
 */
function ManageDaylight({
  screen,
  look,
  disabled,
  onChange,
}: {
  screen: IWallpaperScreen;
  look: IWallpaperLook;
  disabled: boolean;
  onChange: (daylight: IWallpaperDaylight) => void;
}) {
  const scene = useMonitorScene(look);
  return (
    <div className="wallpaper-screen__daylight">
      <WallpaperDaylightControl
        value={
          screen.daylight ?? {
            source: 'own',
            daylight: Math.round(scene ? authoredDaylight(scene.pack) : 0),
          }
        }
        onChange={onChange}
        followsGraph={screen.followsGraph === true}
        disabled={disabled}
      />
    </div>
  );
}

/** What every monitor shows, and a Stop for each of them. */
export default function WallpaperManageDialog({
  onClose,
}: {
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { displays, screens, pauseOnBattery } = useWallpaperState();
  const operation = useWallpaperMutation();
  const lookOf = useWallpaperLooks();
  const playedByPeer = usePlayedByFluidWallpapers();
  const monitorName = useMonitorName();
  const layout = useMonitorLayout(displays);
  const { placements } = layout;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  useModalKeys(surfaceRef, doneRef, { busy: false, onCancel: onClose });

  const placementOf = (screen: IWallpaperScreen) =>
    placements.find((entry) => entry.display.id === screen.displayId);
  // In the order the monitors stand; a disconnected one goes last.
  const rows = [...screens].sort(
    (a, b) =>
      (placementOf(a)?.number ?? Infinity) -
      (placementOf(b)?.number ?? Infinity),
  );
  const reachable = rows.filter(playsHere);
  // Pause all, or Resume all once every monitor that plays is held.
  const playingRows = reachable.filter((screen) => screen.phase !== 'error');
  const allPaused = playingRows.length > 0 && playingRows.every(pausedByPerson);

  return createPortal(
    <div
      className="wallpaper-dialog-backdrop"
      role="presentation"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        ref={surfaceRef}
        className="wallpaper-dialog"
        icon={<MenuIcon name="monitor" />}
        title={t('wallpaper.title')}
        titleId={`${headingId}-title`}
        description={t('wallpaper.manage.description')}
        closeLabel={t('wallpaper.done')}
        onClose={onClose}
        footer={
          <>
            {/* Every monitor's Stop is on its row; this one stops them all,
                apart from Done so it is never read as the dialog's answer. */}
            {playingRows.length > 1 && (
              <button
                type="button"
                className="button small subtle"
                disabled={operation.pending}
                onClick={() => pauseWallpaper({ paused: !allPaused })}
              >
                {t(allPaused ? 'wallpaper.resumeAll' : 'wallpaper.pauseAll')}
              </button>
            )}
            {reachable.length > 1 && (
              <button
                type="button"
                className="button small subtle"
                disabled={operation.pending}
                onClick={() => stopWallpaper()}
              >
                {t('wallpaper.stopAll')}
              </button>
            )}
            <div className="dialog-frame__actions">
              <button
                ref={doneRef}
                type="button"
                className="button small"
                onClick={onClose}
              >
                {t('wallpaper.done')}
              </button>
            </div>
          </>
        }
      >
        <PeerDesktopNotice />
        <MonitorStage layout={layout} label={t('wallpaper.monitors')}>
          {(placement) => {
            const screen = screens.find(
              (entry) => entry.displayId === placement.display.id,
            );
            const look = screen
              ? lookOf(screen.lookId, screen.peer)
              : undefined;
            return (
              <div
                key={placement.display.id}
                className="wallpaper-monitor"
                style={monitorPosition(placement)}
                role="img"
                aria-label={[
                  monitorName(placement),
                  look ? look.name : t('wallpaper.monitor.ordinary'),
                  screen ? t(screenStatusKey(screen)) : '',
                  screen?.followsGraph ? t('wallpaper.follow') : '',
                ]
                  .filter(Boolean)
                  .join(', ')}
              >
                <MonitorFace
                  placement={placement}
                  look={look}
                  screen={screen}
                  faded={false}
                  calm={screen?.motion === 'calm'}
                  follows={screen?.followsGraph === true}
                />
              </div>
            );
          }}
        </MonitorStage>

        {rows.length > 0 ? (
          <ul className="wallpaper-screens">
            {rows.map((screen) => {
              const placement = placementOf(screen);
              const look = lookOf(screen.lookId, screen.peer);
              // How it plays is set as a set is, which needs a scene this
              // library knows; Pause and Stop reach any monitor that plays.
              // While FluidWallpapers' engine plays it, how it plays is set
              // there (the notice above says so): none of these reach it.
              const tunable =
                playsHere(screen) &&
                screen.phase !== 'error' &&
                !(playedByPeer && screen.peer !== undefined) &&
                (screen.peer === undefined || look.picture !== undefined);
              const paused = pausedByPerson(screen);
              return (
                <li
                  key={screen.displayId}
                  className={`wallpaper-screen wallpaper-screen--${screen.phase}`}
                >
                  <span className="wallpaper-screen__number" aria-hidden="true">
                    {placement?.number ?? '–'}
                  </span>
                  <LookSwatch look={look} />
                  <span className="wallpaper-screen__copy">
                    <span className="wallpaper-screen__look">{look.name}</span>
                    <span className="wallpaper-screen__status">
                      <span className="wallpaper-screen__monitor">
                        {placement
                          ? monitorName(placement)
                          : t('wallpaper.monitor.disconnected')}
                      </span>
                      <span>{t(screenDetailKey(screen))}</span>
                    </span>
                  </span>
                  <span className="wallpaper-screen__actions">
                    {tunable && (
                      <button
                        type="button"
                        className="button small subtle wallpaper-toggle"
                        aria-pressed={screen.followsGraph === true}
                        title={t('wallpaper.follow.hint')}
                        disabled={operation.pending}
                        onClick={() =>
                          // Turned on while the graph shows another Plus
                          // visualizer, main moves this screen to it at once.
                          startWallpaper({
                            lookId: screen.lookId,
                            displayIds: [screen.displayId],
                            pauseOnBattery,
                            wave: screen.wave,
                            motion: screen.motion,
                            followsGraph: screen.followsGraph !== true,
                          })
                        }
                      >
                        <span
                          className="wallpaper-toggle__box"
                          aria-hidden="true"
                        >
                          <Glyph name="check" />
                        </span>
                        {t('wallpaper.follow')}
                      </button>
                    )}
                    {tunable && (
                      <button
                        type="button"
                        className="button small subtle wallpaper-toggle"
                        aria-pressed={screen.motion === 'calm'}
                        title={t('wallpaper.motion.calm.hint')}
                        disabled={operation.pending}
                        onClick={() =>
                          startWallpaper({
                            lookId: screen.lookId,
                            displayIds: [screen.displayId],
                            pauseOnBattery,
                            wave: screen.wave,
                            motion: screen.motion === 'calm' ? 'music' : 'calm',
                            followsGraph: screen.followsGraph === true,
                          })
                        }
                      >
                        <span
                          className="wallpaper-toggle__box"
                          aria-hidden="true"
                        >
                          <Glyph name="check" />
                        </span>
                        {t('wallpaper.motion.calm')}
                      </button>
                    )}
                    {screen.phase === 'error' &&
                      placement &&
                      RETRYABLE.includes(screen.error ?? 'unavailable') && (
                        <button
                          type="button"
                          className="button small subtle"
                          disabled={operation.pending}
                          onClick={() =>
                            startWallpaper({
                              lookId: screen.lookId,
                              displayIds: [screen.displayId],
                              pauseOnBattery,
                              wave: screen.wave,
                              motion: screen.motion,
                              followsGraph: screen.followsGraph === true,
                            })
                          }
                        >
                          {t('wallpaper.retry')}
                        </button>
                      )}
                    {playsHere(screen) && screen.phase !== 'error' && (
                      <button
                        type="button"
                        // The suggested way back is the loud one.
                        className={
                          paused ? 'button small' : 'button small subtle'
                        }
                        aria-pressed={paused}
                        disabled={operation.pending}
                        onClick={() =>
                          pauseWallpaper({
                            displayIds: [screen.displayId],
                            paused: !paused,
                          })
                        }
                      >
                        {t(paused ? 'wallpaper.resume' : 'wallpaper.pause')}
                      </button>
                    )}
                    {playsHere(screen) && (
                      <button
                        type="button"
                        className="button small subtle"
                        disabled={operation.pending}
                        onClick={() => stopWallpaper([screen.displayId])}
                      >
                        {t('wallpaper.stop')}
                      </button>
                    )}
                  </span>
                  {tunable && (
                    <ManageDaylight
                      screen={screen}
                      look={look}
                      disabled={operation.pending}
                      onChange={(daylight) =>
                        // The page takes it in place, with no restart.
                        startWallpaper({
                          lookId: screen.lookId,
                          displayIds: [screen.displayId],
                          pauseOnBattery,
                          wave: screen.wave,
                          motion: screen.motion,
                          followsGraph: screen.followsGraph === true,
                          daylight,
                        })
                      }
                    />
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="wallpaper-dialog__empty">
            {t('wallpaper.manage.empty')}
          </p>
        )}
      </DialogFrame>
    </div>,
    document.body,
  );
}
