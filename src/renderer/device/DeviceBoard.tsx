/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { IChannelsJoined } from '../audio/channelLine';
import { stagePart } from '../crossing/liveParts';
import { standsWhen } from '../crossing/standing';
import { startGraphLoop } from '../dsp/graphLoop';
import { readDspAnalysisLive } from '../dsp/store';
import { isWindowStretched } from '../shell/windowSizing';
import { useTranslation } from '../utils/I18nContext';
import { areLayoutsHeld, onLayoutsLetGo } from '../utils/layoutHold';
import { pageFit, type IDeviceFit, type IDeviceRoom } from './deviceFit';
import {
  lastStand,
  rememberStand,
  takeDevice,
  useDevicePage,
  type IDeviceStand,
} from './aheadDevices';
import type { IDeviceClient, IDeviceClientOptions } from './deviceClient';
import { wordsAsked, type IDeviceDesk } from './deviceDesk';
import DeviceDrags from './DeviceDrags';
import DeviceFrame from './DeviceFrame';
import type {
  IDeviceFrame,
  IDeviceNeeds,
  IDevicePiece,
  IDevicePlan,
  IDeviceState,
  TDeviceEar,
} from './devicePiece';
import { watchPageRoom } from './pageRoom';
import { useUnderstudy } from './understudy';
import '../styles/DeviceBoard.scss';

interface IDeviceBoardProps {
  desk: IDeviceDesk;
  piece: IDevicePiece;
  isOn: boolean;
  fit?: IDeviceFit;
  /**
   * What its own thread reads the sound by while the page is held, for a part
   * that goes on through a change of theme (`crossing/liveParts.ts`).
   */
  ear?: TDeviceEar;
  /** The channels it shows then, for one that shows any in place of left and right. */
  joinChannels?: () => IChannelsJoined;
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
const NO_ROOM: IDeviceRoom = { width: 0, height: 0 };

/**
 * How wide a drawing is shown in a room. A page's edge stands round it, and
 * both have to fit; the column, the wave and the EQ's sliders stand in the
 * window's own.
 */
const widthIn = (
  room: IDeviceRoom,
  fit: IDeviceFit,
  drawn: IDevicePlan,
  frame: IDevicePiece['frame'],
): number => {
  if (!(room.width > 0 && room.height > 0)) {
    return 0;
  }
  const depth = (fit.from === 'page' && frame?.depth) || NO_DEPTH;
  const outside = {
    ...drawn,
    width: drawn.width + depth.left + depth.right,
    height: drawn.height + depth.top + depth.bottom,
  };
  return Math.floor(
    (fit.width(room, outside) * (outside.width - depth.left - depth.right)) /
      outside.width,
  );
};

/** The canvas for a drawing shown that wide; none under a pixel. */
const canvasFor = (
  across: number,
  drawn: IDevicePlan,
): IDeviceStand['size'] | undefined => {
  if (across < 1) {
    return undefined;
  }
  const ratio = Math.max(1, window.devicePixelRatio || 1);
  return [
    Math.round(across * ratio),
    Math.round(((across * drawn.height) / drawn.width) * ratio),
    drawn.width,
  ];
};

/** One going on over the old window has nobody left to tell. */
const GOING_ON: IDeviceClientOptions = {
  onShown: () => {},
  onFailed: () => {},
};

/** How long a device goes on being drawn once the sound stops. */
const SETTLE_MS = 700;

/** The room of a device that fills a box of its own: the box's inside. */
const watchBoxRoom = (
  box: HTMLElement,
  say: (room: IDeviceRoom) => void,
): (() => void) => {
  const look = () => {
    // Read once the window is laid out at its size (`windowSizing.ts`).
    if (isWindowStretched()) {
      return;
    }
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
  const forgetHold = onLayoutsLetGo(look);
  look();
  return () => {
    forgetHold();
    sizes.disconnect();
  };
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
  ear,
  joinChannels,
  isSounding = false,
  onFailed,
}: IDeviceBoardProps) => {
  const { t, locale } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const client = useRef<IDeviceClient>(undefined);
  const page = useDevicePage();
  const [needs, setNeeds] = useState<IDeviceNeeds | undefined>(
    () => lastStand(piece, page)?.needs,
  );
  // As it last stood, from the first frame of its page: a device begun ahead
  // is drawn already, and has its place to be seen in.
  const [room, setRoom] = useState<IDeviceRoom>(
    () => lastStand(piece, page)?.room ?? NO_ROOM,
  );
  const [plan, setPlan] = useState<IDevicePlan | undefined>(
    () => lastStand(piece, page)?.plan,
  );
  const win = fit.win(room);
  const hasRoom = room.width > 0 && room.height > 0;
  // The lengths it is drawn to: a change of one is a change of its places.
  const sizeKey = JSON.stringify(fit.size(room));
  const sounding = useRef(isSounding);
  const isLit = useRef(isOn);
  isLit.current = isOn;
  const wake = useRef<() => void>(undefined);
  /** What the device has been told, for the next time its page is opened. */
  const told = useRef<IDeviceState>(undefined);
  const paintedAt = useRef<IDeviceStand['size']>(undefined);
  const frameNow = useRef<IDeviceFrame>(undefined);
  const failed = useRef(onFailed);
  failed.current = onFailed;
  const roomNow = useRef(room);
  roomNow.current = room;
  /** The room its place has now; ahead of `room`, which the page follows with. */
  const roomSaid = useRef(room);
  /** The room what is shown was laid out for; behind `room` until it is. */
  const laidFor = useRef(room);
  /** Shows what is laid out over the room there is, scaled where it differs. */
  const showOver = useRef<(now: IDeviceRoom) => void>(undefined);
  showOver.current = (now) => {
    const was = laidFor.current;
    if (!board.current || !fit.stretch || !plan || !(now.width > 0)) {
      return;
    }
    const [across, down] =
      was.width > 0 && was.height > 0 && now.height > 0
        ? fit.stretch(now, was, plan)
        : [1, 1];
    const isStill = across === 1 && down === 1;
    board.current.style.transform = isStill ? '' : `scale(${across}, ${down})`;
    board.current.style.transformOrigin =
      isStill || fit.from === 'page' ? '50% 0' : '0 0';
    board.current.style.willChange = isStill ? '' : 'transform';
  };

  // The desk has what the page says otherwise just now, so they are put
  // together each time the device is told.
  const wordsNow = useCallback(
    () => wordsAsked(needs?.words ?? {}, desk.instead, t),
    [needs, desk, t],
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
    w: wordsNow(),
    was: desk.held.id === undefined ? {} : { [desk.held.id]: desk.held.was },
    size: fit.size(room),
  });

  const understudies = useUnderstudy(piece, () => ({
    state: (asks) => {
      const now = stateNow.current?.();
      return now && room.width > 0 && room.height > 0
        ? {
            ...now,
            hand: undefined,
            near: undefined,
            was: {},
            w: wordsAsked(asks.words, desk.instead, t),
          }
        : undefined;
    },
    size: (drawn, next) =>
      canvasFor(widthIn(room, fit, drawn, next.frame), drawn),
  }));
  // Another look's piece in the same place: with its own words and places from
  // its first frame, where it was drawn ahead.
  const [shownPiece, setShownPiece] = useState(piece);
  if (shownPiece !== piece) {
    setShownPiece(piece);
    const ready = understudies.standOf(piece);
    if (ready) {
      setNeeds(ready.needs);
      setPlan(ready.plan);
    }
  }

  // The two workers, for as long as this piece is worn.
  useEffect(() => {
    if (!host.current) {
      return undefined;
    }
    const stood = understudies.standOf(piece) ?? lastStand(piece, page);
    if (stood) {
      desk.setPlan(stood.plan);
    }
    paintedAt.current = stood?.size;
    told.current = undefined;
    const options = {
      onShown: () => host.current?.classList.add('is-shown'),
      onFailed: (message: string) => failed.current(message),
    };
    const ready = understudies.take(piece);
    ready?.client.moveTo(host.current, options);
    const started =
      ready?.client ?? takeDevice(host.current, piece, page, options);
    client.current = started;
    // From where the place's last one stood, which is where the music is.
    if (frameNow.current) {
      started.frame(frameNow.current);
    }
    const box = host.current;
    const staged =
      ear &&
      stagePart({
        host: () => box,
        hear: (port) => started.hear(port, ear),
        deafen: started.deafen,
      });
    // One that has stood before asks for what it asked then.
    started.needs.then(
      (asks) => setNeeds((was) => (was && stood ? was : asks)),
      () => {},
    );
    return () => {
      client.current = undefined;
      if (staged) {
        staged.retire(
          (next) => started.moveTo(next, GOING_ON),
          started.dispose,
        );
      } else {
        started.dispose();
      }
    };
  }, [desk, ear, page, piece, understudies]);

  // Said to each of its clients: after the one above, which begins them.
  useEffect(() => {
    client.current?.channels(joinChannels);
  }, [desk, ear, joinChannels, page, piece, understudies]);

  // The room there is: the card's own width, and as much height as the page
  // shows of it without scrolling. Never the card's height, which is the
  // device's own and would chase itself.
  useEffect(() => {
    const place = board.current?.parentElement;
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
      // While its room is being resized what is drawn is only scaled to it:
      // laid out again at every step, fifteen sliders took 110 ms of each
      // (`layoutHold.ts`).
      if (fit.stretch) {
        // Over the new room at once, for the frames until it is laid out; and
        // resized and back, nothing is left scaled.
        showOver.current?.({ width, height });
        if (areLayoutsHeld()) {
          return;
        }
      }
      roomSaid.current = { width, height };
      const was = roomNow.current;
      if (was.width !== width || was.height !== height) {
        setRoom({ width, height });
      }
    };
    const forgetHold = onLayoutsLetGo(look);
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
      forgetHold();
      forget();
      sizes.disconnect();
    };
  }, [fit]);

  const frame = fit.from === 'page' ? piece.frame : undefined;
  const depth = frame?.depth ?? NO_DEPTH;
  const width = plan ? widthIn(room, fit, plan, frame) : 0;

  // A page's device is as large as its room says; a row of sliders is laid out
  // by its design, which answers a moment later (`laidFor`).
  useLayoutEffect(() => {
    if (fit.from === 'page') {
      laidFor.current = room;
    }
    showOver.current?.(room);
  }, [fit, room, plan, width]);

  /** Paints it as large as its page has room for, if that has changed. */
  const showAt = useRef<(drawn: IDevicePlan) => void>(undefined);
  showAt.current = (drawn) => {
    const size = canvasFor(widthIn(room, fit, drawn, frame), drawn);
    if (!size) {
      return;
    }
    if (paintedAt.current?.join() !== size.join()) {
      paintedAt.current = size;
      client.current?.size(...size);
    }
    if (page && needs && told.current) {
      rememberStand(piece, page, {
        room,
        needs,
        plan: drawn,
        state: told.current,
        size,
      });
    }
  };

  /** Laid out for the room it has, and painted as large as that shows it. */
  const isStanding = useRef<() => boolean>(undefined);
  isStanding.current = () => {
    const now = client.current;
    const size =
      plan && canvasFor(widthIn(roomSaid.current, fit, plan, frame), plan);
    // Nothing drawn, or nowhere to be seen: nothing to wait for.
    if (!now || !size) {
      return true;
    }
    const [across, down] = now.painted() ?? [];
    return (
      across === size[0] &&
      down === size[1] &&
      JSON.stringify(fit.size(laidFor.current)) ===
        JSON.stringify(fit.size(roomSaid.current))
    );
  };
  useEffect(() => standsWhen(() => isStanding.current?.() ?? true), []);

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
      const asked = roomNow.current;
      told.current = state;
      now.state(state);
      understudies.tell();
      const next = await now.plan(state);
      if (next && !abort.signal.aborted) {
        laidFor.current = asked;
        showOver.current?.(roomNow.current);
        // Its size with its places, and not once the page has been put
        // together again: a new device waits for nothing else.
        showAt.current?.(next);
        desk.setPlan(next);
        setPlan((was) =>
          was?.width === next.width && was.height === next.height ? was : next,
        );
      }
    };
    const soon = () => {
      frame ||= requestAnimationFrame(tell);
    };
    // The controls said theirs as the page was put together, before this.
    tell();
    const forget = desk.onSaid(soon);
    return () => {
      abort.abort();
      cancelAnimationFrame(frame);
      forget();
    };
  }, [desk, isOn, needs, hasRoom, win, wordsNow, piece, sizeKey, understudies]);

  useEffect(() => {
    if (plan) {
      showAt.current?.(plan);
    }
  }, [plan, width, piece]);

  // The music's part: a frame while sound passes, one more when it stops.
  useEffect(() => {
    let seconds = 0;
    let before = 0;
    let heard = 0;
    const loop = startGraphLoop(({ schedule }) => {
      const now = performance.now();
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
      frameNow.current = { t: seconds, playing, r };
      client.current?.frame(frameNow.current);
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
      ref={board}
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
