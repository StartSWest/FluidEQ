/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useLayoutEffect, useState } from 'react';
import type { IStageLayout } from '../../common/lookPackLayout';
import { lookColourCss } from '../../common/lookPackColour';
import { flowOf, type TPlacedStage } from '../../common/stagePlaces';

/** A socket on the overlay: its middle, in the card body's own pixels. */
interface ISocket {
  x: number;
  y: number;
  way: 'in' | 'out';
  /** One of the case's own two, beside the picture: what reaches the stage and what leaves it. */
  isCase?: boolean;
}

interface IRun {
  key: string;
  d: string;
  colour: string;
  ends: readonly [ISocket, ISocket];
}

interface IPicture {
  width: number;
  height: number;
  sockets: ISocket[];
  runs: IRun[];
}

interface IStageCablesProps {
  body: HTMLElement;
  stage: TPlacedStage;
  cables: NonNullable<IStageLayout['cables']>;
}

/** The band at a module's head the sockets and their cables have to themselves (`_dspPlanPanels.scss`). */
const SOCKET_TOP = 30;
/** Half the room between a module's two sockets. */
const SOCKET_APART = 22;
/** How far under the sockets the shallowest cable hangs, and the deepest. */
const HANG = { min: 13, max: 38 };
/** The room at the picture's left where the stage's own two sockets stand. */
const PATCH = { out: 22, in: 56 };
/** The names on the panels: as printed on such gear, in every language. */
const SOCKET_NAME = { in: 'IN', out: 'OUT' } as const;

const GROUP = ':is(.dsp-band, .dsp-dimension-group, .dsp-knob-eq__range)';
const SCREEN = ':is(.dsp-eq-plot, .dsp-denoise-graph, .dsp-dimension-graph)';

/** The module of a group, found by a dial that stands on it. */
const moduleOf = (body: HTMLElement, stage: string, group: string) =>
  body
    .querySelector(`[data-place^="${stage}.${group}."]`)
    ?.closest<HTMLElement>(GROUP) ?? undefined;

/** A cable from one socket to another: down, along the band, and up again. */
const drape = (from: ISocket, to: ISocket, depth: number) => {
  const low = Math.max(from.y, to.y) + depth;
  const reach = Math.abs(to.x - from.x);
  // One that comes down from the picture drops straight and turns along the
  // band only at its foot, clear of the socket beside it.
  if (Math.abs(to.y - from.y) > 40) {
    const [high, end] = from.y < to.y ? [from, to] : [to, from];
    const way = Math.sign(end.x - high.x) || 1;
    const turn = Math.min(34, reach * 0.4);
    return `M${high.x} ${high.y}L${high.x} ${low - 30}C${high.x} ${low - 9},${high.x + way * 9} ${low},${high.x + way * turn} ${low}S${end.x} ${low},${end.x} ${end.y}`;
  }
  return `M${from.x} ${from.y}C${from.x + reach * 0.04} ${low + depth * 0.3},${to.x - reach * 0.04} ${low + depth * 0.3},${to.x} ${to.y}`;
};

/** Where everything is, or none while the modules do not stand in one row. */
const measure = (
  body: HTMLElement,
  stage: TPlacedStage,
  cables: IStageCablesProps['cables'],
): IPicture | undefined => {
  const flow = flowOf(stage);
  const names = [...new Set(flow.flat())].filter(
    (name) => name !== 'in' && name !== 'out',
  );
  const box = body.getBoundingClientRect();
  // The page may be drawn at a scale of its own (`zoom`): what is measured is
  // brought back to the body's own pixels.
  const scale = box.width / body.offsetWidth || 1;
  const place = (element: Element) => {
    const at = element.getBoundingClientRect();
    return {
      left: (at.left - box.left) / scale,
      top: (at.top - box.top) / scale,
      width: at.width / scale,
      height: at.height / scale,
    };
  };
  const modules = new Map(
    names.flatMap((name) => {
      const element = moduleOf(body, stage, name);
      return element ? [[name, place(element)] as const] : [];
    }),
  );
  const screen = body.querySelector(SCREEN);
  const tops = [...modules.values()].map(({ top }) => top);
  if (
    !screen ||
    // A stage whose groups are no steps of one path has nothing to join.
    names.length === 0 ||
    modules.size !== names.length ||
    Math.max(...tops) - Math.min(...tops) > 1
  ) {
    return undefined;
  }
  const glass = place(screen);
  const socketOf = (name: string, way: 'in' | 'out'): ISocket => {
    // What reaches the stage leaves the picture, and comes back to it.
    if (name === 'in' || name === 'out') {
      return name === 'in'
        ? {
            x: PATCH.out,
            y: glass.top + glass.height * 0.36,
            way: 'out',
            isCase: true,
          }
        : {
            x: PATCH.in,
            y: glass.top + glass.height * 0.66,
            way: 'in',
            isCase: true,
          };
    }
    const at = modules.get(name);
    if (!at) {
      throw new Error(`No module for ${name}`);
    }
    return {
      x: at.left + at.width / 2 + (way === 'in' ? -SOCKET_APART : SOCKET_APART),
      y: at.top + SOCKET_TOP,
      way,
    };
  };
  const spare =
    cables.colours.length > 2 ? cables.colours.slice(1, -1) : cables.colours;
  const runs = flow.map(([a, b], index): IRun => {
    const ends = [socketOf(a, 'out'), socketOf(b, 'in')] as const;
    let colour = spare[index % spare.length];
    if (a === 'in') {
      [colour] = cables.colours;
    } else if (b === 'out') {
      colour = cables.colours[cables.colours.length - 1];
    }
    const depth =
      HANG.min + ((HANG.max - HANG.min) * cables.sag * (1 + (index % 4))) / 2;
    return {
      key: `${a}-${b}`,
      d: drape(ends[0], ends[1], Math.min(HANG.max, depth)),
      colour: lookColourCss(colour),
      ends,
    };
  });
  const sockets = new Map(
    runs.flatMap(({ ends }) => ends.map((end) => [`${end.x}/${end.y}`, end])),
  );
  return {
    width: box.width / scale,
    height: box.height / scale,
    sockets: [...sockets.values()],
    runs,
  };
};

/**
 * The cables of a modular case (`_dspPlanPanels.scss`), each from a socket of
 * one module to a socket of another along the stage's own path
 * (`stagePlaces.ts`), in the skin's colours. They hang in a band at the
 * modules' heads that nothing else stands in, so they never cover a name, a
 * dial or the picture; where the card is too narrow for its modules to stand
 * in one row they are put away, and the band with them.
 *
 * A picture of how the stage works, not a way to change it: nothing to press,
 * and hidden from assistive technology.
 */
const StageCables = ({ body, stage, cables }: IStageCablesProps) => {
  const [picture, setPicture] = useState<IPicture | undefined>(undefined);

  useLayoutEffect(() => {
    const look = () => {
      const next = measure(body, stage, cables);
      body.toggleAttribute('data-cabled', next !== undefined);
      // The band's own height moves the modules: measured again with it on.
      setPicture(next && measure(body, stage, cables));
    };
    look();
    const observer = new ResizeObserver(look);
    observer.observe(body);
    return () => {
      observer.disconnect();
      body.removeAttribute('data-cabled');
    };
  }, [body, cables, stage]);

  if (!picture) {
    return null;
  }
  return (
    <svg
      className="stage-cables"
      width={picture.width}
      height={picture.height}
      aria-hidden="true"
    >
      {picture.sockets.map(({ x, y, way, isCase }) => (
        <g
          key={`${x}/${y}`}
          className={`stage-cables__socket${isCase ? ' is-case' : ''}`}
        >
          <text x={x} y={y - 16}>
            {SOCKET_NAME[way]}
          </text>
          <circle className="is-nut" cx={x} cy={y} r="10.5" />
          <circle className="is-hole" cx={x} cy={y} r="5" />
        </g>
      ))}
      {picture.runs.map(({ key, d, colour, ends }) => (
        <g key={key} style={{ color: colour }}>
          <path className="is-shade" d={d} transform="translate(1 3)" />
          <path className="is-cable" d={d} />
          <path className="is-light" d={d} transform="translate(-0.8 -1.4)" />
          {ends.map(({ x, y }) => (
            <circle
              key={`${x}/${y}`}
              className="is-plug"
              cx={x}
              cy={y}
              r="6.5"
            />
          ))}
        </g>
      ))}
    </svg>
  );
};

export default StageCables;
