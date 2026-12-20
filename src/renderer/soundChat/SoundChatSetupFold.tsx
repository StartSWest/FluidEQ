/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useId, useState, type ReactNode } from 'react';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { useSoundAgentActivity } from './soundAgentStore';
import {
  isSoundAgentFoldKeptOpen,
  keepSoundAgentFoldOpen,
} from './soundAgentFoldMemory';

/**
 * What Claude Code still needs, over the pane of an AI of the member's own:
 * it folds to its one line the first time the member's own AI says hello,
 * and opens again from that line (Ivan, 2026-12-16: "make this top section
 * collapsible and be collapsed on the first external ai response"). Until
 * then it stands open, as it always did: it is what the pane offers first.
 * Once the member opens it by hand it stays open (`soundAgentFoldMemory`).
 * Its line names Claude Code, the program the card is about.
 */
export default function SoundChatSetupFold({
  children,
}: {
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const bodyId = useId();
  const helloSince = useSoundAgentActivity().client?.since;
  const [isOpen, setOpen] = useState(
    helloSince === undefined || isSoundAgentFoldKeptOpen('claude'),
  );
  // Folded on each first hello, unless the member opened it themselves.
  useEffect(() => {
    if (helloSince !== undefined && !isSoundAgentFoldKeptOpen('claude')) {
      setOpen(false);
    }
  }, [helloSince]);
  return (
    <div className={`sound-chat__setup-fold${isOpen ? ' is-open' : ''}`}>
      <button
        type="button"
        className="button small subtle sound-agent__fold"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        onClick={() => {
          if (!isOpen) {
            keepSoundAgentFoldOpen('claude');
          }
          setOpen(!isOpen);
        }}
      >
        <span>{t('studio.agent.claude')}</span>
        <Glyph name="chevron-right" />
      </button>
      <div id={bodyId} hidden={!isOpen}>
        {children}
      </div>
    </div>
  );
}
