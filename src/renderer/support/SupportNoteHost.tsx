/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import SupportNoteDialog from './SupportNoteDialog';
import useSupportNoteSchedule from './useSupportNoteSchedule';

interface ISupportNoteHostProps {
  /** Something in the window the note must wait for (`useSupportNoteSchedule`). */
  blocked: boolean;
  hasContributed: boolean;
  /** Records the person as a supporter: the same flag "I contributed" sets. */
  onSupported: () => void;
}

/**
 * The maker's note, put up by itself on the first launch and then weekly
 * until it is answered (`common/supportNote`). Renders nothing in between.
 */
export default function SupportNoteHost({
  blocked,
  hasContributed,
  onSupported,
}: ISupportNoteHostProps) {
  const { isOpen, close } = useSupportNoteSchedule({ blocked, hasContributed });
  if (!isOpen) {
    return null;
  }
  return (
    <SupportNoteDialog
      onClose={close}
      onSupported={() => {
        onSupported();
        close();
      }}
    />
  );
}
