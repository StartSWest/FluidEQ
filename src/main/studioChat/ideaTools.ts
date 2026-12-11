/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  ASK_MEMBER,
  IDEA_FORMS,
  IDEA_MATERIALS,
  IDEA_PAINTS,
  isRainbow,
  MAX_ANSWER,
  MAX_ANSWER_HINT,
  MAX_ANSWERS,
  MAX_IDEA_COLOURS,
  MAX_IDEA_LINE,
  MAX_IDEA_NAME,
  MAX_IDEAS,
  MAX_QUESTION,
  MIN_ANSWERS,
  MIN_IDEA_COLOURS,
  readIdeaCards,
  readStudioQuestion,
  SHOW_IDEAS,
} from '../../common/studioIdeas';
import type { IMcpTool, IMcpToolResult } from '../studioAgent/mcpProtocol';
import { failure, text } from './artFolder';

/**
 * The chat's two ways of asking before it builds: four ideas the member can
 * see move, and one question with its answers to press. Both only put a card
 * in the chat - the window reads it off the call itself (`chatStream.ts`),
 * and the member's press comes back as their next message - so there is
 * nothing to wait on here, and the reply is told to end.
 */

const END_HERE =
  "End your reply now, with at most one short sentence in the member's language. Their pick comes as their next message; build nothing until it does.";

const HEX = { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' };

const IDEAS_SCHEMA = {
  type: 'object',
  properties: {
    ideas: {
      description:
        'Four, each a different form, in different materials and colours.',
      type: 'array',
      minItems: MAX_IDEAS,
      maxItems: MAX_IDEAS,
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            maxLength: MAX_IDEA_NAME,
            description: "Two or three words, in the member's language.",
          },
          line: {
            type: 'string',
            maxLength: MAX_IDEA_LINE,
            description:
              "One plain line in the member's language: what they would see, and what it does on the music.",
          },
          form: {
            type: 'string',
            enum: [...IDEA_FORMS],
            description:
              'columns: solid bars on a floor. leds: a rack analyzer of lit segments behind glass. dots: a dot-matrix of round lamps. tubes: glass tubes that fill. caps: slabs floating at each level. wave: one lit line over its fill. layers: the last moments as ridges, one behind another. scope: a trace on an old lab screen. needles: a wall of analogue meters.',
          },
          material: {
            type: 'string',
            enum: [...IDEA_MATERIALS],
            description: 'What it is made of.',
          },
          colours: {
            type: 'array',
            minItems: MIN_IDEA_COLOURS,
            maxItems: MAX_IDEA_COLOURS,
            items: HEX,
            description:
              'One mood, two or three related colours, in the order the paint runs. Never all the way round the colour wheel.',
          },
          ground: {
            ...HEX,
            description:
              'What it stands on or in front of. Let at least one idea of the four be light.',
          },
          paint: {
            type: 'string',
            enum: [...IDEA_PAINTS],
            description: 'across: bass to treble. up: floor to top.',
          },
        },
        required: ['name', 'line', 'form', 'material', 'colours', 'ground'],
        additionalProperties: false,
      },
    },
  },
  required: ['ideas'],
  additionalProperties: false,
};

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

const said = (words: string): IMcpToolResult => ({ content: [text(words)] });

const showIdeas = async (
  args: Record<string, unknown>,
): Promise<IMcpToolResult> => {
  const ideas = readIdeaCards(args.ideas);
  if (!ideas || ideas.length < MAX_IDEAS) {
    return failure(
      'Give four ideas, each with a name, a line, a form, a material, two to four #rrggbb colours and a #rrggbb ground.',
    );
  }
  const forms = new Set(ideas.map(({ form }) => form));
  if (forms.size < ideas.length) {
    return failure(
      `Two of them are the same thing in other colours. Give each a form of its own, from: ${IDEA_FORMS.join(', ')}.`,
    );
  }
  if (new Set(ideas.map(({ material }) => material)).size < 2) {
    return failure(
      'All four are made of the same thing. Use at least two materials.',
    );
  }
  const rainbows = ideas.filter(({ colours }) => isRainbow(colours));
  if (rainbows.length > 0) {
    return failure(
      `${rainbows.map(({ name }) => `"${name}"`).join(' and ')} goes all the way round the colour wheel: a rainbow, which is what every scene without an idea looks like. Give it one mood, in two or three related colours.`,
    );
  }
  return said(
    `The member sees the four, moving with their music, lettered A to D in this order. ${END_HERE} When they pick one, build THAT idea: its form, its material, its colours, its ground.`,
  );
};

const askMember = async (
  args: Record<string, unknown>,
): Promise<IMcpToolResult> =>
  readStudioQuestion(args)
    ? said(
        `The member sees the question with its answers to press, and a button to see four ideas first. They may also answer in words of their own. ${END_HERE}`,
      )
    : failure(
        'Give one question and two to four answers, each with a label of one or two words.',
      );

export const createIdeaTools = (): IMcpTool[] => [
  {
    name: SHOW_IDEAS,
    title: 'Show four ideas',
    description:
      'Puts four ideas for an analyzer in the chat, drawn by FluidEQ and moving with the music, for the member to pick from, mix or turn down. Costs nothing. Use it when the member asks for ideas, options or a surprise; call see_my_scenes first, so that none of the four looks like a scene they already have.',
    inputSchema: IDEAS_SCHEMA,
    annotations: { readOnlyHint: true, destructiveHint: false },
    call: showIdeas,
  },
  {
    name: ASK_MEMBER,
    title: 'Ask which direction',
    description:
      'Puts one question in the chat with two to four answers to press. Only for the first request of a NEW scene that leaves its direction open ("make me something nice"). Never when the member has said what they want, never for a change, and never twice in a chat.',
    inputSchema: QUESTION_SCHEMA,
    annotations: { readOnlyHint: true, destructiveHint: false },
    call: askMember,
  },
];
