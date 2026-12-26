/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { PRODUCT_NAME } from 'common/branding';
import type { IAppProcess } from '../../main/ipc/processes';
import { useTranslation } from '../utils/I18nContext';
import { type IProcessPlace, keepPlaces } from '../utils/processPlaces';
import {
  type IProcessTotal,
  createProcessReadings,
} from '../utils/processReadings';
import { readSceneDraws } from '../utils/sceneDrawStats';
import {
  type ISceneReading,
  createSceneReadings,
} from '../utils/sceneReadings';
import MenuIcon from '../icons/MenuIcon';
import DialogFrame from './DialogFrame';
import ProcessesScenes from './ProcessesScenes';
import ProcessesTable from './ProcessesTable';
import '../styles/Processes.scss';

interface IProcessesDialogProps {
  onClose: () => void;
}

/**
 * One reading a second, Task Manager's own pace, by the time each painted
 * frame carries: how often a meter reads, not a wait for anything. It was a
 * count of frames, which on a 240 Hz screen changed every figure sixteen
 * times a second and had main measure the machine as often.
 */
export const READ_EVERY_MS = 1_000;

/** What the list shows after one answer, all of it from the same moment. */
interface IShownAnswer {
  places: readonly IProcessPlace[];
  total: IProcessTotal;
  scenes: readonly ISceneReading[];
}

const NOTHING_YET: IShownAnswer = { places: [], total: {}, scenes: [] };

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
 *
 * Nothing in the list moves as its figures change: the columns hold the room
 * of their widest figure (`ProcessesTable`), a row keeps its place when its
 * process ends (`processPlaces`), and the frame, the total at its foot and
 * the line under it stand where they will be before the first answer.
 */
export default function ProcessesDialog({ onClose }: IProcessesDialogProps) {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [answer, setAnswer] = useState(NOTHING_YET);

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
   * Asks again on the first frame a second after the last question.
   *
   * One request in flight, the next sent from `requestAnimationFrame` — so the
   * list follows the screen: it keeps up while it is being looked at and stops
   * by itself when the window is minimised or hidden, where Chromium runs no
   * frames. Each answer is `getAppMetrics`, every web contents and a process
   * snapshot taken by the meter, all on main, so asking more often than the
   * figures can be read made the dialog measure mostly itself.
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
    const readScenes = createSceneReadings();
    let closed = false;
    let frame = 0;
    let askedAt = 0;
    const question = (at: number) => {
      askedAt = at;
      ask()
        // Main orders them, and it orders them the same way every time.
        // Sorting by size here is what used to make rows swap places under
        // the cursor while they were being read.
        .then((next) => {
          if (!closed) {
            const { rows, total } = readings.take(next, performance.now());
            const scenes = readScenes(readSceneDraws());
            setAnswer(({ places }) => ({
              places: keepPlaces(places, rows),
              total,
              scenes,
            }));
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
    const step = (at: number) => {
      if (at - askedAt >= READ_EVERY_MS) {
        question(at);
      } else {
        frame = requestAnimationFrame(step);
      }
    };
    question(performance.now());
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      // Main's meter process runs only while this list is open.
      bridge?.appProcessesClosed?.();
    };
  }, []);

  // What each column counts, said beside the table and not only on hover:
  // the figures are set beside Task Manager's, and where the two differ is
  // in what each counts and when.
  const counted = [
    [t('app.processes.memory'), t('app.processes.memoryHelp')],
    [t('app.processes.cpu'), t('app.processes.cpuHelp')],
    [t('app.processes.gpu'), t('app.processes.gpuHelp')],
    [t('app.processes.gpuMemory'), t('app.processes.gpuMemoryHelp')],
    [t('app.processes.io'), t('app.processes.ioHelp')],
  ];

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
          <>
            <p className="dialog-frame__rail-text">
              {t('app.processes.hintSplit')}
            </p>
            <section className="processes__counted">
              <h3 className="dialog-frame__section-title">
                {t('app.processes.counted')}
              </h3>
              <dl>
                {counted.map(([label, help]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{help}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </>
        }
        closeLabel={t('support.close')}
        onClose={onClose}
        closeRef={closeRef}
        // The total is the table's own last row, held at the foot of the
        // scrolling body (`ProcessesTable`).
        footer={
          <div className="dialog-frame__note processes__notes">
            <ProcessesScenes scenes={answer.scenes} />
            <span className="processes__footnote">
              {t('app.processes.unmeasured')}
            </span>
          </div>
        }
      >
        <ProcessesTable places={answer.places} total={answer.total} />
      </DialogFrame>
    </div>
  );
}
