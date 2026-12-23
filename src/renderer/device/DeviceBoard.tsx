/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo, useRef, useState } from 'react';
import type { TranslationKey } from '../../common/i18n/en';
import { startGraphLoop } from '../dsp/graphLoop';
import { readDspAnalysisLive } from '../dsp/store';
import { useTranslation } from '../utils/I18nContext';
import { startDevice, type IDeviceClient } from './deviceClient';
import type { IDeviceDesk } from './deviceDesk';
import DeviceDrags from './DeviceDrags';
import type {
  IDeviceNeeds,
  IDevicePiece,
  IDevicePlan,
  IDeviceState,
  TDeviceWindow,
} from './devicePiece';
import '../styles/DeviceBoard.scss';

interface IDeviceBoardProps {
  desk: IDeviceDesk;
  piece: IDevicePiece;
  isOn: boolean;
  /** The piece could not be played: the page shows FluidEQ's own instead. */
  onFailed: (message: string) => void;
}

/** From this much room on, the drawing for a large window is used. */
const LARGE_FROM = 1300;
/** A device never stands smaller than this share of its small drawing. */
const LEAST_SCALE = 0.72;

const windowOf = (width: number): TDeviceWindow =>
  width >= LARGE_FROM ? 'b' : 'a';

/** What scrolls the page the card is on, or the window. */
const scrollerOf = (element: Element): Element => {
  let at = element.parentElement;
  while (at && !/auto|scroll/.test(getComputedStyle(at).overflowY)) {
    at = at.parentElement;
  }
  return at ?? document.documentElement;
};

/** The width the drawing is shown at: as large as the room lets all of it be seen. */
const shownWidth = (
  { width, height }: IDevicePlan,
  room: { width: number; height: number },
): number => {
  const share = Math.min(room.width / width, room.height / height);
  const least = Math.min(LEAST_SCALE, room.width / width);
  return Math.floor(width * Math.max(least, share));
};

/**
 * A theme's device where the page's own card would be: the canvas its player
 * paints, and the layer the page's controls are laid in, unseen, over it.
 */
const DeviceBoard = ({ desk, piece, isOn, onFailed }: IDeviceBoardProps) => {
  const { t, locale } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const client = useRef<IDeviceClient>(undefined);
  const [needs, setNeeds] = useState<IDeviceNeeds>();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [plan, setPlan] = useState<IDevicePlan>();
  const win = windowOf(room.width);
  const hasRoom = room.width > 0;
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
    size: {},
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
    const card = host.current?.closest('.dsp-card');
    if (!card) {
      return undefined;
    }
    const page = scrollerOf(card);
    const look = () => {
      const { width } = card.getBoundingClientRect();
      const height = page.clientHeight;
      setRoom((was) =>
        was.width === width && was.height === height ? was : { width, height },
      );
    };
    look();
    const observer = new ResizeObserver(look);
    observer.observe(card);
    observer.observe(page);
    return () => observer.disconnect();
  }, []);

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
  }, [desk, isOn, needs, hasRoom, win, words, piece]);

  const width = plan ? shownWidth(plan, room) : 0;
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

  // The music's part: a frame while sound passes, one more when it stops.
  useEffect(() => {
    let seconds = 0;
    let before = 0;
    const loop = startGraphLoop(() => {
      const now = performance.now();
      const playing = readDspAnalysisLive();
      if (playing && before > 0) {
        seconds += Math.min(0.1, (now - before) / 1000);
      }
      before = playing ? now : 0;
      client.current?.frame({
        t: seconds,
        playing,
        r: desk.reader?.(now, playing) ?? {},
      });
    });
    return () => loop.stop();
  }, [desk, piece]);

  return (
    <div
      className="device-board"
      style={
        plan
          ? ({
              width,
              aspectRatio: `${plan.width} / ${plan.height}`,
              '--hand-unit': `${width / plan.width}px`,
            } as React.CSSProperties)
          : undefined
      }
    >
      <div ref={host} className="device-picture" />
      <div ref={desk.setLayer} className="device-hands" />
      <DeviceDrags desk={desk} plan={plan} client={client} width={width} />
    </div>
  );
};

export default DeviceBoard;
