/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo, useRef, useState } from 'react';
import type { TranslationKey } from '../../common/i18n/en';
import { startGraphLoop } from '../dsp/graphLoop';
import { readDspAnalysisLive } from '../dsp/store';
import {
  displayTickMs,
  isFrameDue,
  WINDOW_DRAWING_PACE_MS,
} from '../utils/framePace';
import { useTranslation } from '../utils/I18nContext';
import { pageFit, type IDeviceFit, type IDeviceRoom } from './deviceFit';
import { startDevice, type IDeviceClient } from './deviceClient';
import type { IDeviceDesk } from './deviceDesk';
import DeviceDrags from './DeviceDrags';
import DeviceFrame from './DeviceFrame';
import type {
  IDeviceNeeds,
  IDevicePiece,
  IDevicePlan,
  IDeviceState,
} from './devicePiece';
import { watchPageRoom } from './pageRoom';
import '../styles/DeviceBoard.scss';

interface IDeviceBoardProps {
  desk: IDeviceDesk;
  piece: IDevicePiece;
  isOn: boolean;
  fit?: IDeviceFit;
  /**
   * Music is passing, for a piece that does not live by the DSP rack's
   * readings: the wave and the EQ's sliders are lit by the capture, with the
   * rack off and under Equalizer APO alike.
   */
  isSounding?: boolean;
  /** The piece could not be played: the page shows FluidEQ's own instead. */
  onFailed: (message: string) => void;
}

const NO_DEPTH = { top: 0, right: 0, bottom: 0, left: 0 };

/** How long a device goes on being drawn once the sound stops. */
const SETTLE_MS = 700;

/** The room of a device that fills a box of its own: the box's inside. */
const watchBoxRoom = (
  box: HTMLElement,
  say: (room: IDeviceRoom) => void,
): (() => void) => {
  const look = () => {
    const { paddingTop, paddingBottom } = getComputedStyle(box);
    const air =
      Number.parseFloat(paddingTop) + Number.parseFloat(paddingBottom);
    say({
      width: box.clientWidth,
      height: Math.max(0, box.clientHeight - (Number.isFinite(air) ? air : 0)),
    });
  };
  const sizes = new ResizeObserver(look);
  sizes.observe(box);
  look();
  return () => sizes.disconnect();
};

/**
 * A theme's device where the page's own card would be: the canvas its player
 * paints, and the layer the page's controls are laid in, unseen, over it.
 */
const DeviceBoard = ({
  desk,
  piece,
  isOn,
  fit = pageFit,
  isSounding = false,
  onFailed,
}: IDeviceBoardProps) => {
  const { t, locale } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const client = useRef<IDeviceClient>(undefined);
  const [needs, setNeeds] = useState<IDeviceNeeds>();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [plan, setPlan] = useState<IDevicePlan>();
  const win = fit.win(room);
  const hasRoom = room.width > 0 && room.height > 0;
  // The lengths it is drawn to: a change of one is a change of its places.
  const sizeKey = JSON.stringify(fit.size(room));
  const sounding = useRef(isSounding);
  const isLit = useRef(isOn);
  isLit.current = isOn;
  const wake = useRef<() => void>(undefined);
  const failed = useRef(onFailed);
  failed.current = onFailed;

  const words = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(needs?.words ?? {}).map(([name, key]) => [
          name,
          // A piece names the app's own words; one that is no key (a unit)
          // is said as it stands.
          key.includes('.') ? t(key as TranslationKey) : key,
        ]),
      ),
    [needs, t],
  );

  const stateNow = useRef<() => IDeviceState>(undefined);
  stateNow.current = () => ({
    win,
    lang: locale,
    on: isOn,
    hand: desk.held.id,
    near: desk.nearest,
    v: {
      ...Object.fromEntries(
        [...desk.controls].flatMap(([id, { value }]) =>
          value === undefined ? [] : [[id, value]],
        ),
      ),
      'stage.on': isOn,
    },
    x: Object.fromEntries(
      [...desk.controls].flatMap(([id, { text }]) =>
        text === undefined ? [] : [[id, text]],
      ),
    ),
    w: words,
    was: desk.held.id === undefined ? {} : { [desk.held.id]: desk.held.was },
    size: fit.size(room),
  });

  // The two workers, for as long as this piece is worn.
  useEffect(() => {
    if (!host.current) {
      return undefined;
    }
    const started = startDevice(host.current, piece, {
      onShown: () => host.current?.classList.add('is-shown'),
      onFailed: (message) => failed.current(message),
    });
    client.current = started;
    started.needs.then(setNeeds, () => {});
    return () => {
      client.current = undefined;
      started.dispose();
    };
  }, [piece]);

  // The room there is: the card's own width, and as much height as the page
  // shows of it without scrolling. Never the card's height, which is the
  // device's own and would chase itself.
  useEffect(() => {
    const board = host.current?.parentElement;
    const place = board?.parentElement;
    if (!place) {
      return undefined;
    }
    // The page's own notices stand over the device while they are true, and
    // the device under them is as much shorter.
    const notices = place.querySelector<HTMLElement>('.device-notices');
    let whole: IDeviceRoom = { width: 0, height: 0 };
    const look = () => {
      const { width } = whole;
      const height = Math.max(0, whole.height - (notices?.offsetHeight ?? 0));
      setRoom((was) =>
        was.width === width && was.height === height ? was : { width, height },
      );
    };
    const watchRoom = fit.from === 'page' ? watchPageRoom : watchBoxRoom;
    const forget = watchRoom(place, (next) => {
      whole = next;
      look();
    });
    const sizes = new ResizeObserver(look);
    if (notices) {
      sizes.observe(notices);
    }
    return () => {
      forget();
      sizes.disconnect();
    };
  }, [fit]);

  // Told once for every change, after all of the page's controls have said
  // theirs: a preset writes thirty.
  useEffect(() => {
    if (!needs || !hasRoom) {
      return undefined;
    }
    let frame = 0;
    const abort = new AbortController();
    const tell = async () => {
      frame = 0;
      const state = stateNow.current?.();
      const now = client.current;
      if (!state || !now) {
        return;
      }
      now.state(state);
      const next = await now.plan(state);
      if (next && !abort.signal.aborted) {
        desk.setPlan(next);
        setPlan((was) =>
          was?.width === next.width && was.height === next.height ? was : next,
        );
      }
    };
    const soon = () => {
      frame ||= requestAnimationFrame(tell);
    };
    soon();
    const forget = desk.onSaid(soon);
    return () => {
      abort.abort();
      cancelAnimationFrame(frame);
      forget();
    };
  }, [desk, isOn, needs, hasRoom, win, words, piece, sizeKey]);

  // A page's edge; the column, the wave and the EQ's sliders stand in the
  // window's own. It stands round the drawing, and both have to fit.
  const frame = fit.from === 'page' ? piece.frame : undefined;
  const depth = frame?.depth ?? NO_DEPTH;
  const outside = plan && {
    ...plan,
    width: plan.width + depth.left + depth.right,
    height: plan.height + depth.top + depth.bottom,
  };
  const width =
    outside && hasRoom
      ? Math.floor(
          (fit.width(room, outside) *
            (outside.width - depth.left - depth.right)) /
            outside.width,
        )
      : 0;
  useEffect(() => {
    if (!plan || width < 1) {
      return;
    }
    const ratio = Math.max(1, window.devicePixelRatio || 1);
    client.current?.size(
      Math.round(width * ratio),
      Math.round(((width * plan.height) / plan.width) * ratio),
      plan.width,
    );
  }, [plan, width, piece]);

  // The music's part: a frame while sound passes, one more when it stops. At
  // the pace of the window's other drawings (`framePace.ts`): the whole device
  // is written, read and painted for each, so a display of 240 a second gets
  // every other one.
  useEffect(() => {
    let seconds = 0;
    let before = 0;
    let heard = 0;
    let drawnAt = -Infinity;
    let tickAt: number | undefined;
    let tickMs = 1000 / 60;
    const loop = startGraphLoop(({ schedule }) => {
      const now = performance.now();
      tickMs = displayTickMs(now, tickAt, tickMs);
      tickAt = now;
      if (!isFrameDue(now - drawnAt, WINDOW_DRAWING_PACE_MS, tickMs)) {
        schedule();
        return;
      }
      drawnAt = now;
      const playing = readDspAnalysisLive() || sounding.current;
      if (playing) {
        heard = now;
      }
      // On for a moment after the sound, so that needles and lamps come to rest
      // by their own fall and not in one step.
      if (sounding.current || now - heard < SETTLE_MS) {
        schedule();
      }
      if (playing && before > 0) {
        seconds += Math.min(0.1, (now - before) / 1000);
      }
      before = playing ? now : 0;
      const r = desk.reader?.(now, playing) ?? {};
      client.current?.frame({ t: seconds, playing, r });
      desk.tellFrame({ now, playing, isOn: isLit.current, r });
    });
    wake.current = loop.schedule;
    return () => {
      wake.current = undefined;
      loop.stop();
    };
  }, [desk, piece]);

  // Both ways: it starts the frames, and asks for the one that sets it to rest.
  useEffect(() => {
    sounding.current = isSounding;
    wake.current?.();
  }, [isSounding]);

  return (
    <div
      className="device-board"
      style={
        plan
          ? ({
              width,
              aspectRatio: `${plan.width} / ${plan.height}`,
              '--hand-unit': `${width / plan.width}px`,
              '--frame-top': depth.top,
              '--frame-right': depth.right,
              '--frame-bottom': depth.bottom,
              '--frame-left': depth.left,
              '--frame-corner': frame?.radius ?? 0,
            } as React.CSSProperties)
          : undefined
      }
    >
      <div ref={host} className="device-picture" />
      {frame && plan && (
        <DeviceFrame frame={frame} image={piece.frameImage} plan={plan} />
      )}
      <div ref={desk.setLayer} className="device-hands" />
      <DeviceDrags desk={desk} plan={plan} client={client} width={width} />
    </div>
  );
};

export default DeviceBoard;
