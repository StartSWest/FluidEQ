/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import { useTranslation } from '../utils/I18nContext';
import ResizableMenu from '../widgets/ResizableMenu';
import type { ILookPickerHost } from './lookPickerHost';
import { LOOK_PICKER_SIZING } from './lookPickerResize';

/** Over the bar's own edge, so a joined picker's is the seam between them. */
const JOINED_GAP = -1;

/** The keyframes a joined picker leaves by (`LookPicker.scss`). */
const JOINED_EXIT = 'look-picker-fold';

/**
 * The look picker's window, which the reader sizes and flips: a
 * `ResizableMenu` with the look picker's limits and memory
 * (`lookPickerResize.ts`). The grips and their rules are shared with the
 * Studio's project picker, so the two never drift apart.
 */

interface ILookPickerWindowProps {
  anchor: HTMLElement | null;
  isOpen: boolean;
  ariaLabel: string;
  /** The bar it is one panel with, in place of hanging from its trigger. */
  host?: ILookPickerHost;
  children: ReactNode;
}

export default function LookPickerWindow({
  anchor,
  isOpen,
  ariaLabel,
  host,
  children,
}: ILookPickerWindowProps) {
  const { t } = useTranslation();
  return (
    <ResizableMenu
      anchor={host ? host.anchor : anchor}
      isOpen={isOpen}
      className={`graph-look-menu look-picker__menu${
        host ? ` ${host.className}` : ''
      }`}
      align={host ? 'center' : undefined}
      gap={host ? JOINED_GAP : undefined}
      onPlace={host?.onPlace}
      exitName={host ? JOINED_EXIT : undefined}
      style={host?.style}
      role="dialog"
      ariaLabel={ariaLabel}
      sizing={LOOK_PICKER_SIZING}
      edgeLabels={{
        top: t('graph.picker.edgeTop'),
        bottom: t('graph.picker.edgeBottom'),
        left: t('graph.picker.edgeLeft'),
        right: t('graph.picker.edgeRight'),
      }}
    >
      {children}
    </ResizableMenu>
  );
}
