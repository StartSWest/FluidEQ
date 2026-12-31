/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The worker a theme's own code runs in, written as text: the design's script
 * cannot be imported (the window's policy runs no code but the app's own
 * files, `contentSecurityPolicy.ts`), and is not: it is the worker itself,
 * from a `blob:`, which that policy allows. Before a line of it runs, every
 * way out of the worker is taken away; what is left can count and answer.
 *
 * `run` is written to be read back as text, so it may use nothing outside
 * itself.
 */

/* eslint-disable no-restricted-globals -- a worker's own scope, by its name */

const lock = () => {
  const out = [
    'fetch',
    'XMLHttpRequest',
    'WebSocket',
    'WebSocketStream',
    'WebTransport',
    'EventSource',
    'importScripts',
    'Worker',
    'SharedWorker',
    'BroadcastChannel',
    'indexedDB',
    'caches',
    'navigator',
    'location',
    'setTimeout',
    'setInterval',
  ];
  out.forEach((name) => {
    let holder: object | null = self;
    while (holder) {
      if (Object.getOwnPropertyDescriptor(holder, name)?.configurable) {
        Reflect.deleteProperty(holder, name);
      }
      holder = Object.getPrototypeOf(holder);
    }
    Object.defineProperty(self, name, { value: undefined });
  });
};

const run = () => {
  interface IPlace {
    kind: string;
    x: number;
    y: number;
    w: number;
    h: number;
    r?: number;
    axis?: string;
    pad?: number;
    over?: string | string[];
    law?: string;
    flip?: boolean;
    look?: object;
    row?: number;
    size?: number;
    ring?: object;
    least?: number;
    options?: unknown;
    when?: unknown;
    only?: Record<string, unknown>;
    at?: (s: unknown, x: number, y: number) => unknown;
    // On a slide `to` takes a share of its throw, on a picture a place.
    to?: (...given: unknown[]) => unknown;
  }
  interface IDesign {
    plan: (...given: unknown[]) => {
      W: number;
      H: number;
      hands: Record<string, IPlace>;
    };
    from: (app: unknown) => unknown;
    still: (win: string, s: unknown) => string;
    live: (win: string, s: unknown) => string;
    needs?: { words?: object; readings?: object };
  }
  const scope = self as unknown as {
    FluidDevice: IDesign;
    postMessage: (message: unknown) => void;
    onmessage: ((event: MessageEvent) => void) | null;
  };
  const design = scope.FluidDevice;
  const plans = new Map<string, ReturnType<IDesign['plan']>>();
  let last: unknown;

  const appOf = (state: Record<string, unknown>, frame: object) => ({
    ...state,
    ...(state.size as object),
    ...frame,
  });
  // The front and the bank are asked for a size as well (`DEVICE.md`).
  const planOf = (state: Record<string, unknown>) => {
    const size = state.size as Record<string, number>;
    const key = `${state.win as string}|${JSON.stringify(size)}`;
    const known = plans.get(key);
    if (known) {
      return known;
    }
    let given: unknown[] = [state.win];
    if (size.bands !== undefined) {
      given = [state.win, size.W, size.H, size.bands, size.page];
    } else if (size.W !== undefined) {
      // The front's wave is only as long as it is told; the graph's own line
      // (`graph-eq`) is drawn to a height as well.
      given = [state.win, size.W, size.H];
    } else if (size.H !== undefined) {
      const { graph } = state.v as Record<string, unknown>;
      given = [state.win, size.H, { graph: graph !== undefined }];
    }
    const plan = design.plan(...given);
    plans.set(key, plan);
    return plan;
  };
  const failed = (thrown: unknown) =>
    thrown instanceof Error ? (thrown.stack ?? thrown.message) : String(thrown);

  const placesOf = (state: Record<string, unknown>) => {
    const plan = planOf(state);
    const s = design.from(appOf(state, { t: 0, playing: false, r: {} }));
    const places: Record<string, object> = {};
    const values = state.v as Record<string, unknown>;
    Object.entries(plan.hands).forEach(([id, hand]) => {
      const { only } = hand;
      if (only && Object.keys(only).some((key) => values[key] !== only[key])) {
        return;
      }
      const more = {
        kind: hand.kind,
        ...(hand.axis === undefined ? {} : { axis: hand.axis }),
        ...(hand.pad === undefined ? {} : { pad: hand.pad }),
        ...(hand.look === undefined ? {} : { look: { ...hand.look } }),
        ...(hand.row === undefined ? {} : { row: hand.row }),
        ...(hand.size === undefined ? {} : { size: hand.size }),
        ...(hand.ring === undefined ? {} : { ring: { ...hand.ring } }),
        ...(hand.least === undefined ? {} : { least: hand.least }),
        ...(hand.over === undefined ? {} : { over: [hand.over].flat().length }),
        ...(hand.law === 'linear' ? { isEven: true } : {}),
        ...(hand.flip === true ? { isFlipped: true } : {}),
        ...(hand.kind === 'slide' && hand.to
          ? {
              scale: Array.from({ length: 65 }, (_, step) =>
                Number(hand.to?.(step / 64)),
              ),
            }
          : {}),
      };
      if (hand.kind === 'choice') {
        const options = (
          typeof hand.options === 'function' ? hand.options(s) : hand.options
        ) as Record<string, readonly number[]> | undefined;
        Object.entries(options ?? {}).forEach(([option, [x, y, w, h]]) => {
          places[`${id}=${option}`] = { ...more, x, y, w, h };
        });
      } else if (hand.r !== undefined && hand.w === undefined) {
        const { x, y, r } = hand;
        places[id] = { ...more, x: x - r, y: y - r, w: 2 * r, h: 2 * r };
      } else {
        const { x, y, w, h } = hand;
        places[id] = { ...more, x, y, w, h };
      }
    });
    return { width: plan.W, height: plan.H, places };
  };

  const draw = (ask: {
    state: Record<string, unknown>;
    frame: object;
    still: boolean;
  }) => {
    try {
      const win = ask.state.win as string;
      planOf(ask.state);
      last = design.from(appOf(ask.state, ask.frame));
      return {
        ...(ask.still ? { still: design.still(win, last) } : {}),
        live: design.live(win, last),
      };
    } catch (error) {
      return { live: '', failed: failed(error) };
    }
  };

  let lastPlan: Record<string, unknown> | undefined;
  scope.onmessage = ({ data }: MessageEvent) => {
    if (data.kind === 'player') {
      const port = data.port as MessagePort;
      port.onmessage = (event) => port.postMessage(draw(event.data));
      return;
    }
    try {
      let value: unknown;
      if (data.kind === 'plan') {
        lastPlan = data.state;
        value = placesOf(data.state);
      } else if (lastPlan && last !== undefined) {
        // A hand is read against a drawing, and before the first one nothing
        // is under it. A design just begun, at its page's opening or as the
        // window comes back from being put away, was asked all the same when
        // the pointer was already over it: it read a state that was not there
        // yet, threw, and its page went back to FluidEQ's own.
        const hand = planOf(lastPlan).hands[data.control];
        value =
          data.kind === 'at'
            ? hand?.at?.(last, data.x, data.y)
            : hand?.to?.(last, data.part, data.x, data.y);
      }
      scope.postMessage({ kind: 'answer', id: data.id, value });
    } catch (error) {
      scope.postMessage({ kind: 'failed', message: failed(error) });
      scope.postMessage({ kind: 'answer', id: data.id, value: undefined });
    }
  };
  scope.postMessage({
    kind: 'needs',
    needs: {
      words: { ...design.needs?.words },
      readings: Object.keys(design.needs?.readings ?? {}),
    },
  });
};

/* eslint-enable no-restricted-globals */

/** The worker's whole script: the ways out shut, the design, the loop. */
const designScript = (code: string): string =>
  `(${lock.toString()})();\n${code}\n;(${run.toString()})();\n`;

export default designScript;
