/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IStudioChatStep } from '../../common/studioChat';
import {
  isSoundTool,
  soundCardOfText,
  type TSoundCard,
} from '../../common/soundChat/soundChat';

/**
 * The sound chat's tools as a reply's steps, read off Claude Code's stream
 * beside every other tool (`chatStream.ts`): which of them a tool use is,
 * and the card its answer holds.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A tool use as a sound step, or nothing when it is not one of the sound's. */
export const soundStepOf = (
  id: string,
  name: string,
  door: string,
): IStudioChatStep | undefined => {
  const prefix = `mcp__${door}__`;
  const tool = name.startsWith(prefix) ? name.slice(prefix.length) : '';
  return isSoundTool(tool)
    ? { id, kind: 'sound', sound: { tool }, state: 'running' }
    : undefined;
};

/** The card in a tool's answer, whose words are the card's JSON. */
export const soundCardOf = (content: unknown): TSoundCard | undefined => {
  if (typeof content === 'string') {
    return soundCardOfText(content);
  }
  const words = Array.isArray(content)
    ? content.find(
        (block): block is { text: string } =>
          isRecord(block) &&
          block.type === 'text' &&
          typeof block.text === 'string',
      )?.text
    : undefined;
  return words === undefined ? undefined : soundCardOfText(words);
};
