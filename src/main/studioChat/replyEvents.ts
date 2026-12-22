/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TStudioChatEntry } from '../../common/studioChat';
import { chatPictureFromDataUrl, chatPictureKeepingAlpha } from './chatPicture';
import type { TChatStreamEvent } from './chatStream';
import { withHiggsfieldJobs } from './higgsfieldJobs';

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

/** The reply with one event of Claude Code's stream in it. */
const withEvent = (
  reply: TReply,
  event: Exclude<
    TChatStreamEvent,
    | { type: 'session' }
    | { type: 'gone' }
    | { type: 'read' }
    | { type: 'end' }
    // A question for the member, not part of the reply (`chatPermission.ts`).
    | { type: 'permission' }
  >,
): TReply => {
  if (event.type === 'compacting') {
    return {
      ...reply,
      steps: [
        ...reply.steps,
        { id: event.id, kind: 'compact', state: 'running' },
      ],
    };
  }
  if (event.type === 'compacted') {
    // The compaction under way ends; one that came with no "compacting"
    // first is added as it ended.
    const running = reply.steps.find(
      (step) => step.kind === 'compact' && step.state === 'running',
    );
    const done = {
      state: 'done' as const,
      ...(event.tokens ? { tokens: event.tokens } : {}),
    };
    return {
      ...reply,
      steps: running
        ? reply.steps.map((step) =>
            step === running ? { ...step, ...done } : step,
          )
        : [
            ...reply.steps,
            { id: `compact-${reply.steps.length}`, kind: 'compact', ...done },
          ],
    };
  }
  if (event.type === 'text') {
    return { ...reply, text: reply.text + event.text };
  }
  if (event.type === 'paragraph') {
    return reply.text && !reply.text.endsWith('\n\n')
      ? { ...reply, text: `${reply.text}\n\n` }
      : reply;
  }
  if (event.type === 'step') {
    return reply.steps.some((step) => step.id === event.step.id)
      ? reply
      : { ...reply, steps: [...reply.steps, event.step] };
  }
  // A look's picture lands on its own step the moment it comes back, so the
  // chat shows what Claude is looking at as it looks. So does any other
  // step's — a picture file Claude opened, one the member's own image tool
  // brought back (Ivan, 2026-11-09: "shows generated images right there in
  // the chat"): it used to be dropped unless the step was a look. A PNG
  // keeps its transparency.
  const kind = reply.steps.find((step) => step.id === event.id)?.kind;
  let picture: string | undefined;
  if (event.picture) {
    picture =
      kind !== 'look' && event.picture.startsWith('data:image/png')
        ? chatPictureKeepingAlpha(event.picture)
        : chatPictureFromDataUrl(event.picture);
  }
  const ended: TReply = {
    ...reply,
    steps: reply.steps.map((step) =>
      step.id === event.id
        ? {
            ...step,
            state: event.failed ? 'failed' : 'done',
            // A sound tool's card, on the step of the tool that drew it.
            ...(step.sound && event.sound
              ? { sound: { ...step.sound, card: event.sound } }
              : {}),
            ...(picture ? { picture } : {}),
            // What it is compared by, so it shows once (`picturesOnce.ts`).
            ...(picture && event.pictureHash
              ? { pictureHash: event.pictureHash }
              : {}),
          }
        : step,
    ),
  };
  // Higgsfield hands back jobs, never pictures: each job's card opens on
  // the step that started it, and every later answer fills it
  // (`higgsfieldJobs.ts`). Main brings the picture in (`chatTurns.ts`).
  return event.jobs ? withHiggsfieldJobs(ended, event.id, event.jobs) : ended;
};

export default withEvent;
