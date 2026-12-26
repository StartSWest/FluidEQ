/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { useCallback, useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode, Ref } from 'react';
import DialogOrnaments from '../ornaments/DialogOrnaments';
import useOrnamentAnchor from '../ornaments/useOrnamentAnchor';
import DialogClose from './DialogClose';
import leaveAsGhost from '../utils/leaveAsGhost';
import '../styles/DialogFrame.scss';

/**
 * What the tile says before a word is read: the accent for a question or an
 * offer, amber for something that is wrong, red for something that deletes.
 */
export type TFrameTone = 'accent' | 'warn' | 'danger';

interface ICompactFrameProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'title'
> {
  icon: ReactNode;
  tone?: TFrameTone;
  title: ReactNode;
  titleId: string;
  /** What the question or the notice is about, under the title. */
  children?: ReactNode;
  /** The quiet answer first, the one it asks for last. */
  actions?: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The split in miniature, for what is one question or one line of news: a
 * strip in the rail's colour holding the glyph, and the words and the answers
 * beside it. Confirmations and the notices that arrive on their own use it
 * alike — "Empty EQ?", "The FluidEQ Engine isn't running" — so a question
 * looks the same wherever in the app it is asked.
 *
 * A confirmation by default (`alertdialog`, modal); a notice that floats over
 * a page it does not block says so through its own `role` and `aria-modal`.
 */
export default function CompactFrame({
  icon,
  tone = 'accent',
  title,
  titleId,
  children,
  actions,
  onClose,
  closeLabel,
  ref,
  className,
  style,
  ...surface
}: ICompactFrameProps) {
  const anchor = useOrnamentAnchor();
  // Said and left undefined is a notice's way to be none, so what counts is
  // whether it was said at all. And one that is not a dialog is not modal,
  // whether it says so or not: the card of a look just worn was hung with a
  // theme's Christmas lights, wider than the card (Ivan, 2026-12-25).
  const isDialog = surface.role === undefined || /dialog$/.test(surface.role);
  const isModal =
    isDialog &&
    (!('aria-modal' in surface) || `${surface['aria-modal']}` === 'true');
  const own = useRef<HTMLDivElement | null>(null);
  const setFrame = useCallback(
    (node: HTMLDivElement | null) => {
      own.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );
  // A question grows in (`compact-grow`) and, as it is unmounted, leaves a
  // copy of itself that shrinks away (`leaveAsGhost`). Read at mount: the
  // frame is the same element for its whole life.
  useLayoutEffect(() => {
    const frame = own.current;
    return () => leaveAsGhost(frame);
  }, []);
  const frame = (
    <div
      ref={setFrame}
      className={`compact-frame${className ? ` ${className}` : ''}`}
      role="alertdialog"
      aria-modal={isDialog ? 'true' : undefined}
      aria-labelledby={titleId}
      // eslint-disable-next-line react/jsx-props-no-spreading -- a dialog's own role, handlers and labels land on its surface
      {...surface}
      style={{ ...style, anchorName: anchor }}
    >
      <div className="compact-frame__strip">
        <span className={`dialog-frame__tile is-${tone}`} aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="compact-frame__main">
        <h2 id={titleId} className="compact-frame__title">
          {title}
        </h2>
        {children && <div className="compact-frame__message">{children}</div>}
        {actions && <div className="compact-frame__actions">{actions}</div>}
      </div>
      {onClose && closeLabel && (
        <DialogClose label={closeLabel} onClose={onClose} />
      )}
    </div>
  );
  // A question is a dialog and wears what the theme hangs on one; a notice
  // over a page it does not block is not, and stays plain.
  return (
    <>
      {frame}
      {isModal && <DialogOrnaments anchor={anchor} />}
    </>
  );
}
