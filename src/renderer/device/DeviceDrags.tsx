/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useRef,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import { letFramesBy } from '../utils/useHeldValue';
import { useLatestCall } from '../utils/utils';
import useCtrlWheel from '../widgets/useCtrlWheel';
import type { IDeviceClient } from './deviceClient';
import type { IDeviceDesk } from './deviceDesk';
import type { IDevicePlan } from './devicePiece';

interface IDeviceDragsProps {
  desk: IDeviceDesk;
  plan: IDevicePlan | undefined;
  client: RefObject<IDeviceClient | undefined>;
  width: number;
}

interface IHeldPart {
  id: string;
  part: unknown;
  /** From where the hand is to the middle of what it took hold of. */
  dx: number;
  dy: number;
}

const idOf = (part: unknown): unknown => (part as { id?: unknown } | null)?.id;
const nameOf = (part: unknown): string | undefined => {
  const id = idOf(part);
  return typeof id === 'string' || typeof id === 'number'
    ? String(id)
    : undefined;
};
const offsetOf = (part: unknown, name: 'dx' | 'dy'): number => {
  const value = (part as Record<string, unknown> | null)?.[name];
  return typeof value === 'number' ? value : 0;
};

/** Hears Ctrl+scroll over one picture's own sheet (`useCtrlWheel`). */
const DragSheet = ({
  onNotch,
  children,
}: {
  onNotch: (direction: 1 | -1) => boolean;
  children: (element: RefObject<HTMLDivElement | null>) => ReactElement;
}) => {
  const element = useRef<HTMLDivElement>(null);
  useCtrlWheel(element, onNotch);
  return children(element);
};

/**
 * The pictures a hand works directly: a curve's points, a loudspeaker in its
 * room. The design says what is under the hand and what moving it means; the
 * page's own control for the same thing is what the keyboard and a screen
 * reader use, so these carry no name of their own.
 */
const DeviceDrags = ({ desk, plan, client, width }: IDeviceDragsProps) => {
  const held = useRef<IHeldPart>(undefined);
  const lastMove = useRef(0);
  /** Where the hand has it now, until its page has been told. */
  const untold = useRef<() => void>(undefined);
  // The page is drawn for each place it is told, and the window has as long
  // again for itself before the next: told at every move, a dot of the Curve
  // left it nothing.
  const tellPage = useLatestCall(async () => {
    const tell = untold.current;
    untold.current = undefined;
    if (tell) {
      const from = performance.now();
      flushSync(tell);
      await letFramesBy(performance.now() - from);
    }
  });
  if (!plan) {
    return undefined;
  }
  const at = (event: MouseEvent<HTMLElement>): [number, number] => {
    const box = event.currentTarget.parentElement?.getBoundingClientRect();
    const share = plan.width / width;
    return box
      ? [(event.clientX - box.left) * share, (event.clientY - box.top) * share]
      : [0, 0];
  };
  return Object.entries(plan.places)
    .filter(([id, { kind }]) => kind === 'drag' && desk.drags.has(id))
    .map(([id, { x, y, w, h }]) => {
      const move = async (event: PointerEvent<HTMLElement>) => {
        const [px, py] = at(event);
        const now = client.current;
        lastMove.current += 1;
        const mine = lastMove.current;
        if (!now) {
          return;
        }
        const part = held.current;
        if (!part) {
          const sheet = event.currentTarget;
          const under = nameOf(await now.at(id, px, py));
          if (mine === lastMove.current && !held.current) {
            // For the pointer's own shape over it (`DeviceBoard.scss`).
            sheet.dataset.part = under ?? '';
            desk.near(under === undefined ? undefined : `${id}#${under}`);
          }
          return;
        }
        const isAlone = event.shiftKey || event.ctrlKey || event.metaKey;
        const value = await now.to(
          id,
          desk.drags.get(id)?.takes === 'id' ? idOf(part.part) : part.part,
          px - part.dx,
          py - part.dy,
        );
        // An answer that comes after a later one would pull it back.
        if (mine === lastMove.current && value !== undefined) {
          untold.current = () =>
            desk.drags.get(id)?.onDrag(value, part.part, isAlone);
          tellPage();
        }
      };
      const down = async (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0) {
          return;
        }
        const { currentTarget, pointerId } = event;
        currentTarget.setPointerCapture(pointerId);
        const part = await client.current?.at(id, ...at(event));
        desk.drags.get(id)?.onTake?.(part ?? undefined);
        if (part && currentTarget.hasPointerCapture(pointerId)) {
          held.current = {
            id,
            part,
            dx: offsetOf(part, 'dx'),
            dy: offsetOf(part, 'dy'),
          };
          desk.hold(id);
        }
      };
      const up = () => {
        if (held.current) {
          const { part } = held.current;
          held.current = undefined;
          untold.current?.();
          untold.current = undefined;
          desk.hold(undefined);
          desk.drags.get(id)?.onEnd(part);
        }
      };
      const twice = async (event: MouseEvent<HTMLElement>) => {
        const part = await client.current?.at(id, ...at(event));
        if (part) {
          desk.drags.get(id)?.onDouble?.(part);
        }
      };
      return (
        <DragSheet
          key={id}
          onNotch={(direction) => {
            const [sheet, under] = desk.nearest?.split('#') ?? [];
            return (
              sheet === id &&
              (desk.drags.get(id)?.onNotch?.(under, direction) ?? false)
            );
          }}
        >
          {(element) => (
            <div
              ref={element}
              className="device-drag"
              style={
                {
                  '--hand-x': x,
                  '--hand-y': y,
                  '--hand-w': w,
                  '--hand-h': h,
                } as React.CSSProperties
              }
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onDoubleClick={twice}
              onPointerLeave={() => {
                lastMove.current += 1;
                if (!held.current) {
                  desk.near(undefined);
                }
              }}
            />
          )}
        </DragSheet>
      );
    });
};

export default DeviceDrags;
