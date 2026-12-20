/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  ASK_MEMBER,
  MAX_ANSWER,
  MAX_ANSWER_HINT,
  MAX_ANSWERS,
  MAX_QUESTION,
  MIN_ANSWERS,
  readStudioQuestion,
} from '../../common/studioIdeas';
import type { IMcpTool, IMcpToolResult } from '../studioAgent/mcpProtocol';
import { failure, text } from './artFolder';

/**
 * ask_member: one question with its answers to press, for a new scene whose
 * first request leaves its direction open. Like show_ideas (`ideaTools.ts`)
 * it only puts a card in the chat - the window reads it off the call itself
 * (`chatStream.ts`), and the member's press comes back as their next message
 * - so there is nothing to wait on here, and the reply is told to end.
 */

export const END_HERE =
  "End your reply now, with at most one short sentence in the member's language. Their pick comes as their next message; build nothing until it does.";

const QUESTION_SCHEMA = {
  type: 'object',
  properties: {
    question: {
      type: 'string',
      maxLength: MAX_QUESTION,
      description: "One short question, in the member's language.",
    },
    answers: {
      type: 'array',
      minItems: MIN_ANSWERS,
      maxItems: MAX_ANSWERS,
      items: {
        type: 'object',
        properties: {
          label: {
            type: 'string',
            maxLength: MAX_ANSWER,
            description: 'One or two words. It is what they send back.',
          },
          hint: {
            type: 'string',
            maxLength: MAX_ANSWER_HINT,
            description: 'A few words on what it would look like.',
          },
        },
        required: ['label'],
        additionalProperties: false,
      },
    },
  },
  required: ['question', 'answers'],
  additionalProperties: false,
};

const askMember = async (
  args: Record<string, unknown>,
): Promise<IMcpToolResult> =>
  readStudioQuestion(args)
    ? {
        content: [
          text(
            `The member sees the question with its answers to press, and a button to see four ideas first. They may also answer in words of their own. ${END_HERE}`,
          ),
        ],
      }
    : failure(
        'Give one question and two to four answers, each with a label of one or two words.',
      );

export const createQuestionTool = (): IMcpTool => ({
  name: ASK_MEMBER,
  title: 'Ask which direction',
  description:
    'Puts one question in the chat with two to four answers to press. Only for the first request of a NEW scene that leaves its direction open ("make me something nice"). Never when the member has said what they want, never for a change, and never twice in a chat.',
  inputSchema: QUESTION_SCHEMA,
  annotations: { readOnlyHint: true, destructiveHint: false },
  call: askMember,
});
