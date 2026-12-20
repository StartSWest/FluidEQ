/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect } from 'react';
import SupportNoteDialog from './SupportNoteDialog';
import useSupportNoteSchedule, {
  markSupportNoteShown,
} from './useSupportNoteSchedule';

interface ISupportNoteHostProps {
  /** Something in the window the note must wait for (`useSupportNoteSchedule`). */
  blocked: boolean;
  hasContributed: boolean;
  /**
   * Asked for by hand: the pet in the titlebar, "Support the work" in the
   * actions menu and in Help. Shown at once, to anybody, Plus members and
   * supporters included - they asked.
   */
  asked: boolean;
  onAskedClose: () => void;
  /** Records the person as a supporter: the same flag "I contributed" sets. */
  onSupported: () => void;
  /** Development only: forgets the supporter flag (`SupportNoteDialog`). */
  onResetContribution: () => void;
}

/**
 * The maker's note: put up by itself on the first launch and then weekly
 * until it is answered (`common/supportNote`), and whenever it is asked for.
 * Renders nothing in between.
 */
export default function SupportNoteHost({
  blocked,
  hasContributed,
  asked,
  onAskedClose,
  onSupported,
  onResetContribution,
}: ISupportNoteHostProps) {
  const scheduled = useSupportNoteSchedule({ blocked, hasContributed });

  // Read by hand counts as read this week, so the weekly one does not come
  // back on its own days after somebody opened it themselves.
  useEffect(() => {
    if (asked) {
      markSupportNoteShown();
    }
  }, [asked]);

  if (!asked && !scheduled.isOpen) {
    return null;
  }
  const close = () => {
    onAskedClose();
    scheduled.close();
  };
  return (
    <SupportNoteDialog
      hasContributed={hasContributed}
      onClose={close}
      onSupported={() => {
        onSupported();
        close();
      }}
      onResetContribution={onResetContribution}
    />
  );
}
