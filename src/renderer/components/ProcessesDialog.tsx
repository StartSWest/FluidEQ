/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { PRODUCT_NAME } from 'common/branding';
import type { IAppProcess } from '../../main/ipc/processes';
import { useTranslation } from '../utils/I18nContext';
import {
  type IProcessTotal,
  createProcessReadings,
} from '../utils/processReadings';
import { readSceneDraws } from '../utils/sceneDrawStats';
import MenuIcon from '../icons/MenuIcon';
import DialogFrame from './DialogFrame';
import ProcessesTable from './ProcessesTable';
import '../styles/Processes.scss';

interface IProcessesDialogProps {
  onClose: () => void;
}

/** Frames between answers: about four a second on a 60 Hz screen. */
export const ASK_EVERY_FRAMES = 15;

/**
 * Which of our processes is which, since Task Manager cannot say.
 *
 * Windows names a process from the version resource in its executable, and
 * every Electron child IS the same executable — so Task Manager shows half a
 * dozen identical rows called FluidEQ with no way to tell the window from the
 * GPU process from a utility. Chrome has the same limitation: expand it there
 * and every child says "Google Chrome". No naming scheme fixes it, because
 * there is nothing per-process to name.
 *
 * Electron knows, though, and this is where it says so — but knowing that a
 * process is `Utility: video_capture.mojom.VideoCaptureService` answers a
 * question nobody asked. The list is opened to find out what part of FluidEQ
 * is holding the memory, so every row says what it does for FluidEQ and why it
 * is running at all. Two of them are worded so nobody assumes the worst about
 * them: the graphics process, which is busy whenever anything on screen moves
 * and has nothing to do with the karaoke models, and Chromium's video-capture
 * service, which starts when the app asks for the list of audio devices, holds
 * no camera open, and is therefore not called a camera service here.
 *
 * The Plus visualizers have no row of their own because they are not a
 * process: they are a worker thread inside the window, whose WebGL executes in
 * the graphics process. Both of those rows say so.
 *
 * The DSP engine is listed alongside even though it is not Electron's, because
 * somebody looking at this list is asking about FluidEQ rather than about
 * Chromium — and it is the one process Task Manager files somewhere else
 * entirely, being a separate executable. Electron cannot see it; the meter
 * measures it with every other row, so the column adds up.
 *
 * Every rate in the table — CPU, the GPU's busiest engine, reads and writes —
 * is worked out over the same two seconds of the same answers
 * (`processReadings`), and memory and GPU memory are read at the last of
 * them, so a row's figures all describe one moment.
 */
export default function ProcessesDialog({ onClose }: IProcessesDialogProps) {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [rows, setRows] = useState<IAppProcess[]>([]);
  const [total, setTotal] = useState<IProcessTotal>({
    memoryMb: 0,
    cpuPercent: 0,
  });

  // Escape reads whichever `onClose` is current, and focus is placed once:
  // re-run with `onClose`, which the window hands over new on every render of
  // its own, this pulled focus back to Close several times a second while
  // anything played.
  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  });

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => closeOnEscape(event);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  /**
   * Asks again once the previous answer has had `ASK_EVERY_FRAMES` frames.
   *
   * One request in flight, the next sent from `requestAnimationFrame` — so the
   * list follows the screen: it keeps up while it is being looked at and stops
   * by itself when the window is minimised or hidden, where Chromium runs no
   * frames. What keeps the answers readable is `processReadings`, which fits
   * CPU over a two-second span and holds a figure until it has genuinely
   * moved; the table re-renders only when one did.
   *
   * Not every frame: each answer is `getAppMetrics`, every web contents and a
   * process snapshot taken by the meter, all on main, so asking sixty times a
   * second made FluidEQ's own row the busiest one in the list — the dialog
   * measuring mostly itself — and held every other reply main owed the window
   * behind it. Four or so answers a second is more points than the fit needs.
   *
   * A failed answer chains the next request just the same. The handler only
   * throws while the window is going away, and a list that stopped on one
   * failure would freeze its figures with nothing on screen saying so.
   */
  useEffect(() => {
    const bridge = window.electron?.ipcRenderer as
      | {
          appProcesses?: () => Promise<IAppProcess[]>;
          appProcessesClosed?: () => void;
        }
      | undefined;
    const ask = bridge?.appProcesses;
    if (!ask) {
      return undefined;
    }
    const readings = createProcessReadings(navigator.hardwareConcurrency);
    let closed = false;
    let frame = 0;
    // Frames since the last answer landed; starts full so the list opens with
    // an answer rather than a quarter of a second of dashes.
    let waited = ASK_EVERY_FRAMES;
    const step = () => {
      if (waited < ASK_EVERY_FRAMES) {
        waited += 1;
        frame = requestAnimationFrame(step);
        return;
      }
      waited = 0;
      ask()
        // Main orders them, and it orders them the same way every time.
        // Sorting by size here is what used to make rows swap places under
        // the cursor while they were being read.
        .then((next) => {
          const shown = closed
            ? undefined
            : readings.take(next, performance.now());
          if (shown) {
            setRows(shown);
            setTotal(readings.total());
          }
          return undefined;
        })
        .catch(() => undefined)
        .finally(() => {
          if (!closed) {
            frame = requestAnimationFrame(step);
          }
        });
    };
    step();
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      // Main's meter process runs only while this list is open.
      bridge?.appProcessesClosed?.();
    };
  }, []);

  const anyUnmeasured = rows.some((row) => row.memoryMb === undefined);

  return (
    <div
      className="about-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        className="processes"
        icon={<MenuIcon name="chip" />}
        eyebrow={t('app.processes.eyebrow')}
        title={PRODUCT_NAME}
        titleId="processes-title"
        aria-labelledby="processes-title-eyebrow processes-title"
        description={t('app.processes.hint')}
        rail={
          <p className="dialog-frame__rail-text">
            {t('app.processes.hintSplit')}
          </p>
        }
        closeLabel={t('support.close')}
        onClose={onClose}
        closeRef={closeRef}
        // What the figures are, under them. The total is the table's own
        // last row, held at the foot of the scrolling body (`ProcessesTable`).
        footer={
          <div className="dialog-frame__note processes__notes">
            {anyUnmeasured ? (
              <span className="processes__footnote">
                {t('app.processes.unmeasured')}
              </span>
            ) : undefined}
            <span className="processes__footnote">
              {t('app.processes.ioNote')}
            </span>
            {/* The visualizers being drawn, which are not processes but are
                  what the graphics process is spending its share on: read on
                  the same refresh as the table, never per frame. */}
            {readSceneDraws().map(({ place, name, report }) => {
              const fps = String(Math.round(1000 / report.intervalMs / 5) * 5);
              const drawn = `${report.drawnWidth}×${report.drawnHeight}`;
              const shown = `${report.outputWidth}×${report.outputHeight}`;
              const placeName = t(`app.processes.place.${place}` as const);
              return (
                <span key={place} className="processes__footnote">
                  {report.costMs === undefined
                    ? t('app.processes.sceneRate', {
                        place: placeName,
                        name,
                        fps,
                        drawn,
                        shown,
                      })
                    : t('app.processes.scene', {
                        place: placeName,
                        name,
                        ms: report.costMs.toFixed(1),
                        fps,
                        drawn,
                        shown,
                      })}
                </span>
              );
            })}
          </div>
        }
      >
        <ProcessesTable rows={rows} total={total} />
      </DialogFrame>
    </div>
  );
}
