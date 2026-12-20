/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useLayoutEffect, useRef } from 'react';
import SoundAgentFeed from './SoundAgentFeed';
import SoundAgentLink from './SoundAgentLink';
import { useSoundAgentActivity } from './soundAgentStore';
import '../styles/SoundAgent.scss';

/** Within this of the foot, the member is reading the newest. */
const AT_FOOT_PX = 48;

/**
 * Tune with AI's pane for an AI of the member's own: the switch and where
 * FluidEQ stands in each assistant, then what the assistant does, as it
 * does it. Scrolls as one, and follows the newest line while the member is
 * at the foot, as a chat does; scrolled up to read, it stays where they are.
 */
export default function SoundAgentPane() {
  const activity = useSoundAgentActivity();
  const scroller = useRef<HTMLDivElement>(null);
  const isAtFoot = useRef(true);
  const last = activity.steps[activity.steps.length - 1];
  const newest = last ? `${last.id}:${last.state}` : '';
  // Laid out before the frame is painted, so the new line is never seen
  // below the fold first.
  useLayoutEffect(() => {
    const box = scroller.current;
    if (box && newest && isAtFoot.current) {
      box.scrollTop = box.scrollHeight;
    }
  }, [newest]);
  return (
    <div
      ref={scroller}
      className="sound-chat__own"
      onScroll={(event) => {
        const box = event.currentTarget;
        isAtFoot.current =
          box.scrollHeight - box.scrollTop - box.clientHeight < AT_FOOT_PX;
      }}
    >
      <SoundAgentLink activity={activity} />
      {/* Once the assistant has done something: until then the card above
          says what to do next. */}
      {activity.steps.length > 0 && <SoundAgentFeed activity={activity} />}
    </div>
  );
}
