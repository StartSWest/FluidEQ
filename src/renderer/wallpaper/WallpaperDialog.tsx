import { useCallback, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clockDaylight } from '../../common/sceneDaylight';
import {
  answersMouse,
  sameWallpaperDaylight,
  type IWallpaperDaylight,
  type IWallpaperWave,
  type TWallpaperError,
  type TWallpaperMotion,
} from '../../common/wallpaper';
import Glyph from '../community/Glyph';
import DialogFrame from '../components/DialogFrame';
import { authoredDaylight, daylightOfShade } from '../graph/sceneDaylight';
import MenuIcon from '../icons/MenuIcon';
import { getWatchedGraphWave } from '../utils/graphOverlaySettings';
import { useSceneLook } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { getThemeShade } from '../utils/theme';
import useModalKeys from '../utils/useModalKeys';
import {
  MonitorFace,
  MonitorStage,
  monitorPosition,
  useMonitorName,
  useMonitorLayout,
} from './MonitorStage';
import MonitorScenePreview, { useMonitorScene } from './MonitorScenePreview';
import { ERROR_KEYS } from './wallpaperCopy';
import {
  WallpaperDialogSettings,
  WallpaperMotionPicker,
} from './WallpaperDialogParts';
import useStandingChoices from './useStandingChoices';
import useWallpaperLooks from './wallpaperLooks';
import {
  startWallpaper,
  stopWallpaper,
  useWallpaperMutation,
  useWallpaperState,
} from './wallpaperStore';
import '../styles/Button.scss';
import '../styles/WallpaperControls.scss';

interface IWallpaperDialogProps {
  lookId: string;
  /** The wave to set it with; absent, the graph's as set for watching. */
  wave?: IWallpaperWave;
  onClose: () => void;
}

/**
 * Where one visualizer plays: the monitors as they stand on the desk, each
 * pressed to take it. What the choice leaves alone keeps what it shows, so
 * one monitor can carry this visualizer while another carries a different one.
 */
export default function WallpaperDialog({
  lookId,
  wave,
  onClose,
}: IWallpaperDialogProps) {
  const { t } = useTranslation();
  const { displays, screens } = useWallpaperState();
  const { pauseOnBattery, setPauseOnBattery, frameRate, setFrameRate } =
    useStandingChoices();
  const operation = useWallpaperMutation();
  const lookOf = useWallpaperLooks();
  const monitorName = useMonitorName();
  const layout = useMonitorLayout(displays);
  const { placements } = layout;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const look = lookOf(lookId);
  const primary = displays.find((display) => display.primary) ?? displays[0];
  const showing = screens.filter((screen) => screen.lookId === lookId);
  const showingThis = showing.map((screen) => screen.displayId);
  // Until one is picked, how this visualizer already plays: calm when every
  // monitor showing it is calm, and otherwise with the music.
  const [motionChoice, setMotionChoice] = useState<TWallpaperMotion>();
  const motion: TWallpaperMotion =
    motionChoice ??
    (showing.length > 0 && showing.every((screen) => screen.motion === 'calm')
      ? 'calm'
      : 'music');
  // Following the graph, read the same way: on when every monitor showing
  // this visualizer already follows it, so the dialog never changes it
  // unseen. For a visualizer no monitor shows yet, on only when it is the one
  // the graph shows (Ivan, 2026-09-29: "desktop same, all on: follow graph").
  // Any other visualizer starts off: main moves a follower onto the graph's
  // visualizer the moment it is set, so following there put the graph's
  // scene on the desktop instead of the one picked (Ivan, 2026-09-30: "put on
  // desktop needs to put on desktop that scene not the current one in graph
  // and disable the follow graph").
  const graphLookId = useSceneLook()?.lookId;
  const [followChoice, setFollowChoice] = useState<boolean>();
  const follows =
    followChoice ??
    (showing.length > 0
      ? showing.every((screen) => screen.followsGraph === true)
      : lookId === graphLookId);
  // Until a monitor is pressed: the monitors already showing this
  // visualizer, so Set changes how it plays there rather than moving it; and
  // for one no monitor shows, the primary monitor, always (Ivan, 2026-09-29:
  // "always select by default the primary monitor"). It used to pass over
  // the primary while FluidEQ's own window stood on it, for a visualizer that
  // would wait there paused behind the window. Read from what main reports,
  // so a dialog opened before the monitors are known still starts with the
  // primary chosen once they are.
  const [picked, setPicked] = useState<ReadonlySet<number>>();
  const selected: ReadonlySet<number> =
    picked ??
    new Set(showingThis.length > 0 || !primary ? showingThis : [primary.id]);
  // The first chosen monitor on the desk plays the visualizer; the others
  // keep their still frame. One scene playing at a time, as on every page
  // that previews one (`ScenePreview`).
  const previewId = placements.find((placement) =>
    selected.has(placement.display.id),
  )?.display.id;
  const preview = useMonitorScene(look);
  // The wave it is set with, tuned here and seen at once on the monitor that
  // plays it (Ivan, 2026-10-20: "right there at desktop set ui we can tune
  // how the viz will look on the desktop, the wave height and position").
  // Until it is touched: the one given, else the one this visualizer already
  // plays with on a monitor, else the graph's as set for watching.
  const [waveChoice, setWaveChoice] = useState<IWallpaperWave>();
  const shownWave: IWallpaperWave =
    waveChoice ?? wave ?? showing[0]?.wave ?? getWatchedGraphWave();
  // The chosen monitors' own time of day, for while they do not follow the
  // graph. Until it is touched: the one they share, if they share one, else
  // the hour this visualizer was made at, which is what such a monitor plays
  // at. Left untouched, Set sends none and every monitor keeps its own.
  const [daylightChoice, setDaylightChoice] = useState<IWallpaperDaylight>();
  const chosenScreens = screens.filter((screen) =>
    selected.has(screen.displayId),
  );
  const sharedDaylight = chosenScreens.every((screen) =>
    sameWallpaperDaylight(screen.daylight, chosenScreens[0]?.daylight),
  )
    ? chosenScreens[0]?.daylight
    : undefined;
  const shownDaylight: IWallpaperDaylight = daylightChoice ??
    sharedDaylight ?? {
      source: 'own',
      daylight: Math.round(preview ? authoredDaylight(preview.pack) : 0),
    };
  // What the playing tile reads on each frame it draws: the chosen time of
  // day, the window's Brightness or the clock as they are at that frame.
  const shownDaylightRef = useRef(shownDaylight);
  shownDaylightRef.current = shownDaylight;
  const readPreviewDaylight = useCallback(() => {
    const { source, daylight } = shownDaylightRef.current;
    if (source === 'clock') {
      return clockDaylight(new Date());
    }
    return source === 'brightness'
      ? daylightOfShade(getThemeShade())
      : daylight;
  }, []);
  // Whether the chosen monitors' scenes answer the mouse. Until it is
  // touched: off only where every chosen monitor already has it off, so a
  // fresh background is as interactive as the graph (`answersMouse`). Left
  // untouched, Set sends none and every monitor keeps its own.
  const [mouseChoice, setMouseChoice] = useState<boolean>();
  const interactive =
    mouseChoice ??
    (chosenScreens.length === 0 || chosenScreens.some(answersMouse));
  const [focusId] = useState(() => [...selected][0] ?? primary?.id);
  const [attempted, setAttempted] = useState(false);
  // Chosen monitors the last Set left without this visualizer and without an
  // error of their own (`apply`).
  const [unanswered, setUnanswered] = useState<number[]>([]);
  // The stop pressed below, told apart from the one `apply` makes itself for
  // monitors it takes this visualizer off: that one is part of setting the
  // background, and must not read as stopping every monitor.
  const [stoppingAll, setStoppingAll] = useState(false);
  useModalKeys(surfaceRef, focusRef, {
    busy: operation.pending,
    onCancel: onClose,
  });

  // A monitor unplugged while the dialog is open drops out of the choice.
  const chosen = displays
    .filter((display) => selected.has(display.id))
    .map((display) => display.id);
  const everyMonitor = displays.length > 1 && chosen.length === displays.length;
  const toggle = (displayId: number) => {
    const next = new Set(selected);
    if (next.has(displayId)) {
      next.delete(displayId);
    } else {
      next.add(displayId);
    }
    setPicked(next);
  };

  const apply = async () => {
    if (operation.pending || chosen.length === 0) {
      return;
    }
    setAttempted(true);
    // A monitor showing this visualizer and pressed off stops showing it.
    const leaving = showingThis.filter((displayId) => !selected.has(displayId));
    let next = await startWallpaper({
      lookId,
      displayIds: chosen,
      pauseOnBattery,
      frameRate,
      // As tuned above. Setting a visualizer again on a monitor already
      // showing it moves its band without a restart.
      wave: shownWave,
      motion,
      followsGraph: follows,
      ...(daylightChoice ? { daylight: daylightChoice } : {}),
      ...(mouseChoice === undefined ? {} : { interactive: mouseChoice }),
    });
    if (leaving.length > 0) {
      next = await stopWallpaper(leaving);
    }
    const failed = next.screens.some(
      (screen) =>
        screen.lookId === lookId &&
        screen.phase === 'error' &&
        chosen.includes(screen.displayId),
    );
    // A chosen monitor main does not report as showing this visualizer at
    // all was not set, whatever else the answer says: the dialog stays and
    // says so, rather than closing on a desktop where nothing happened.
    const notTaken = chosen.filter(
      (displayId) =>
        !next.screens.some(
          (screen) =>
            screen.displayId === displayId && screen.lookId === lookId,
        ),
    );
    if (notTaken.length > 0) {
      setUnanswered(notTaken);
    } else if (!failed) {
      onClose();
    }
  };

  // Every monitor back to its own background. The dialog stays open, so the
  // monitors can be seen going back and another choice made.
  const stopEverywhere = async () => {
    if (operation.pending) {
      return;
    }
    setStoppingAll(true);
    await stopWallpaper();
    setStoppingAll(false);
  };

  const reported = attempted
    ? screens.filter(
        (screen) =>
          screen.lookId === lookId &&
          screen.phase === 'error' &&
          chosen.includes(screen.displayId),
      )
    : [];
  const failures: { displayId: number; error?: TWallpaperError }[] = [
    ...reported,
    ...unanswered
      .filter(
        (displayId) =>
          chosen.includes(displayId) &&
          !reported.some((screen) => screen.displayId === displayId) &&
          !screens.some(
            (screen) =>
              screen.displayId === displayId && screen.lookId === lookId,
          ),
      )
      .map((displayId) => ({ displayId })),
  ];
  const starting = operation.pending && !stoppingAll;
  let startLabel = t('wallpaper.start');
  if (starting) {
    startLabel = t('wallpaper.status.starting');
  } else if (failures.length > 0) {
    startLabel = t('wallpaper.retry');
  } else if (chosen.length > 1) {
    startLabel = t('wallpaper.start.many', { count: chosen.length });
  }

  return createPortal(
    <div
      className="wallpaper-dialog-backdrop"
      role="presentation"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        if (event.target === event.currentTarget && !operation.pending) {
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
        // The visualizer being placed, in the accent: the dialog is about it.
        badge={<span className="wallpaper-dialog__subject">{look.name}</span>}
        description={t('wallpaper.description')}
        aria-busy={operation.pending}
        closeLabel={t('wallpaper.cancel')}
        // Held while a background is being set, as Cancel and the backdrop
        // are: closing mid-way would leave a monitor half-started.
        onClose={() => {
          if (!operation.pending) {
            onClose();
          }
        }}
        footer={
          <>
            {/* Stopping every monitor sits apart from the choice being made,
                at the start of the row, so it is never read as this dialog's
                answer. */}
            {screens.length > 0 && (
              <button
                type="button"
                className={`button small subtle${stoppingAll ? ' is-running' : ''}`}
                disabled={operation.pending}
                aria-busy={stoppingAll}
                onClick={stopEverywhere}
              >
                {t(screens.length > 1 ? 'wallpaper.stopAll' : 'wallpaper.stop')}
              </button>
            )}
            <div className="dialog-frame__actions">
              <button
                type="button"
                className="button small subtle"
                disabled={operation.pending}
                onClick={onClose}
              >
                {t('wallpaper.cancel')}
              </button>
              <button
                type="button"
                className={`button small${starting ? ' is-running' : ''}`}
                disabled={operation.pending || chosen.length === 0}
                aria-busy={starting}
                onClick={apply}
              >
                {startLabel}
              </button>
            </div>
          </>
        }
      >
        <section className="wallpaper-dialog__monitors">
          <div className="wallpaper-dialog__section-head">
            <span className="wallpaper-dialog__section-copy">
              <span className="eyebrow">{t('wallpaper.monitors')}</span>
              <span className="wallpaper-dialog__hint">
                {t('wallpaper.monitors.hint')}
              </span>
            </span>
            {displays.length > 1 && (
              <button
                type="button"
                className="button small subtle wallpaper-toggle"
                aria-pressed={everyMonitor}
                disabled={operation.pending}
                onClick={() =>
                  setPicked(
                    everyMonitor && primary
                      ? new Set([primary.id])
                      : new Set(displays.map((display) => display.id)),
                  )
                }
              >
                <span className="wallpaper-toggle__box" aria-hidden="true">
                  <Glyph name="check" />
                </span>
                {t('wallpaper.monitors.all')}
              </button>
            )}
          </div>
          <MonitorStage layout={layout} label={t('wallpaper.monitors')}>
            {(placement) => {
              const { display } = placement;
              const isChosen = selected.has(display.id);
              const screen = screens.find(
                (entry) => entry.displayId === display.id,
              );
              const current = screen
                ? lookOf(screen.lookId, screen.peer)
                : undefined;
              const showsThis = screen?.lookId === lookId;
              const size = t('wallpaper.monitor.size', {
                width: display.width,
                height: display.height,
              });
              // A chosen monitor will follow as the switch says; the rest
              // keep what they do now.
              const tileFollows = isChosen
                ? follows
                : screen?.followsGraph === true;
              return (
                <button
                  key={display.id}
                  ref={display.id === focusId ? focusRef : undefined}
                  type="button"
                  role="checkbox"
                  aria-checked={isChosen}
                  aria-label={[
                    monitorName(placement),
                    size,
                    display.primary ? t('wallpaper.monitor.primary') : '',
                    current ? current.name : t('wallpaper.monitor.ordinary'),
                    tileFollows ? t('wallpaper.follow') : '',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  className="wallpaper-monitor wallpaper-monitor--choice"
                  style={monitorPosition(placement)}
                  disabled={operation.pending}
                  onClick={() => toggle(display.id)}
                >
                  <MonitorFace
                    placement={placement}
                    look={isChosen ? look : current}
                    screen={isChosen && !showsThis ? undefined : screen}
                    faded={!isChosen && current !== undefined}
                    calm={
                      isChosen ? motion === 'calm' : screen?.motion === 'calm'
                    }
                    follows={tileFollows}
                    scene={
                      preview && isChosen && display.id === previewId ? (
                        <MonitorScenePreview
                          scene={preview}
                          wave={shownWave}
                          // Following the graph, the graph's own, which is
                          // what the preview reads unless told otherwise.
                          daylight={follows ? undefined : readPreviewDaylight}
                        />
                      ) : undefined
                    }
                  />
                </button>
              );
            }}
          </MonitorStage>
        </section>

        <WallpaperMotionPicker
          motion={motion}
          onMotion={setMotionChoice}
          disabled={operation.pending}
        />

        <WallpaperDialogSettings
          wave={shownWave}
          onWave={setWaveChoice}
          follows={follows}
          onFollows={setFollowChoice}
          daylight={shownDaylight}
          onDaylight={setDaylightChoice}
          interactive={interactive}
          onInteractive={setMouseChoice}
          frameRate={frameRate}
          onFrameRate={setFrameRate}
          pauseOnBattery={pauseOnBattery}
          onPauseOnBattery={setPauseOnBattery}
          disabled={operation.pending}
        />

        {failures.length > 0 && (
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
        )}
      </DialogFrame>
    </div>,
    document.body,
  );
}
