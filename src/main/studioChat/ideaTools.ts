/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import studioStrings from '../../common/i18n/en/studio';
import { checkMemberSceneSource } from '../../common/memberSceneRules';
import {
  ideaLetter,
  isRainbow,
  MAX_IDEA_COLOURS,
  MAX_IDEA_LINE,
  MAX_IDEA_NAME,
  MAX_IDEA_SOUND,
  MAX_IDEA_SOURCE,
  MAX_IDEAS,
  MIN_IDEA_COLOURS,
  readIdeaCards,
  SHOW_IDEAS,
  type IStudioIdeaCard,
} from '../../common/studioIdeas';
import type {
  TIdeaTrial,
  TIdeaTrialFailure,
  TStudioIdeaTrialAnswer,
} from '../../common/studioIdeaTrial';
import type { IMcpTool, IMcpToolResult } from '../studioAgent/mcpProtocol';
import { failure, text } from './artFolder';
import { ideaNameKey, type IIdeasShown } from './ideasShown';
import { createQuestionTool, END_HERE } from './questionTool';
import { sheetOf } from './scenesTool';
import type { ISheetCodec } from './sheetFiles';
import type { IPixels } from './sheetRig';

/**
 * show_ideas: four ideas the member can see move, each a small scene the
 * assistant writes for it (`common/studioIdeas.ts`). Nothing reaches the
 * member until all four keep the scene rules, build and draw in the scene
 * engine within its time, and pass the flash check (`studioIdeaTrial.ts`):
 * the window reads the four off the call only once it succeeded
 * (`chatStream.ts`), so a refusal here is the assistant's to fix, unseen.
 */

const HEX = { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' };

/** Each picture's trial, kept by its source: a call that fixes one of four tries one. */
const KEPT_TRIALS = 16;

const SOURCE_HELP = `Its picture, written for this idea alone - the spectrum across the width, bass at uv.x = 0, or the waveform - as GLSL ES 3.00 defining vec4 sceneColour(vec2 uv), exactly as a scene's shader (scene.frag), on the same inputs - uTime, uResolution, uSpectrum, uSpectrumSlow, uSpectrumFull, uSpectrumFullSlow, uSpectrumFullData, uWaveform, uLevel, uBeat, uBands, uDrums, uRhythm, uSong, uMusicRun, uMusicAccent, uStereo, uVoice, uAccent - and under the same rules: no # line, no main(), loops only for (int i = 0; i < N; i++) with N a constant of at most 128, ASCII only. No artwork, sliders, palettes or colour controls: what those would set is written in. It plays about 600 by 270 pixels, so big shapes and clear motion read and hairlines do not. At most ${MAX_IDEA_SOURCE / 1024} KB: a sketch of the scene, not the scene. If it is picked, it becomes the scene's first version.`;

/**
 * What an idea is, told where it is written rather than in the brief every
 * chat reads (`chatBrief.ts` keeps one line of it): the brief is held to a
 * size, and only a chat asked for ideas needs the rest.
 */
const IDEAS_HELP = `Puts four ideas in the chat for the member to pick from, mix or turn down, each a small scene you write for it, drawn by FluidEQ and moving with their music. Costs nothing. Use it when the member asks for ideas, options or a surprise; call see_my_scenes first, for their scenes and every idea already shown to them, none of which comes back. FluidEQ builds, draws and flash-checks each picture as it does a scene, and shows nothing until all four pass: a refusal says what to fix.

EVERY IDEA IS A SPECTRUM OR A WAVE - the music across its frequencies, bass at the left, or its waveform - and what is new is what it is MADE of and how it moves. Start from the three real things see_my_scenes drew at random, and go past them to what nobody would think of for this member and this music: the ideas a model reaches for first are the ones every chat shows. Make the four differ in every way: what it is made of, one line or a surface or many pieces, how it moves, material and light, colours, and one of them on a light ground. A bar chart in new colours is not an idea. "Four more" and "four different" are four new ideas; "more like this" keeps that idea's soul and changes everything else. Its line says only what its picture shows; the picture plays about 600 by 270 pixels, so bold shapes and clear motion, no hairlines, no text. A scene hears this moment only (the spectrum now and eased, the waveform's short window, the drums, the beat and the bar), so an idea that needs the past draws what one moment can carry.`;

const IDEAS_SCHEMA = {
  type: 'object',
  properties: {
    ideas: {
      description:
        'Four, each the spectrum or the wave of the music made of something else: other structure, other motion, other material, other colours.',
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
              "One plain line in the member's language: what they would see, and what it does on the music. Only what the picture really shows.",
          },
          sound: {
            type: 'string',
            maxLength: MAX_IDEA_SOUND,
            description:
              'What the spectrum or the wave is in this idea, in a few words in the member\'s language: "the spectrum is a string", "the bands are lamps".',
          },
          colours: {
            type: 'array',
            minItems: MIN_IDEA_COLOURS,
            maxItems: MAX_IDEA_COLOURS,
            items: HEX,
            description:
              "The picture's own two to four main colours, as it paints them. One mood, never all the way round the colour wheel.",
          },
          source: {
            type: 'string',
            maxLength: MAX_IDEA_SOURCE,
            description: SOURCE_HELP,
          },
        },
        required: ['name', 'line', 'sound', 'colours', 'source'],
        additionalProperties: false,
      },
    },
  },
  required: ['ideas'],
  additionalProperties: false,
};

/** Who an idea is, in what is said back about it. */
const named = (at: number, { name }: IStudioIdeaCard) =>
  `${ideaLetter(at)} "${name}"`;

const RULE_LINE = (code: string, line: number) => {
  const key = `studio.problem.${code}` as keyof typeof studioStrings;
  return `line ${line}: ${studioStrings[key] ?? code}`;
};

const FAILED: Record<TIdeaTrialFailure['reason'], string> = {
  compile: 'does not compile',
  'too-heavy':
    'would take this computer far too long to draw: fewer loop turns and texture reads, nothing heavy per pixel',
  flashes:
    "flashes over too much of the view on the demo song's hits, the same check a scene's review makes: let big areas follow uSpectrumSlow or eased light, never jump with uBeat or a drum across the whole picture",
  'gpu-reset':
    'made the graphics driver reset: make it much cheaper, fewer loop turns and texture reads',
  'context-lost':
    'lost the graphics driver while drawing: make it much cheaper, fewer loop turns and texture reads',
  unavailable:
    'could not be tried on this computer just now; send it again unchanged once',
};

const trialLine = (
  at: number,
  card: IStudioIdeaCard,
  trial: TIdeaTrialFailure,
) =>
  trial.reason === 'compile'
    ? `- ${named(at, card)} does not compile. The driver says (line numbers are its source's own):\n${trial.log.trim()}`
    : `- ${named(at, card)} ${FAILED[trial.reason]}.`;

interface IIdeaToolsDeps {
  /** The window builds, draws and measures each picture, in order. */
  tryInWindow(sources: string[]): Promise<TStudioIdeaTrialAnswer | 'no-window'>;
  codec: Pick<ISheetCodec, 'decode' | 'resize' | 'shown'>;
  shown: IIdeasShown;
  now?: () => number;
}

const createIdeaTools = ({
  tryInWindow,
  codec,
  shown,
  now = Date.now,
}: IIdeaToolsDeps): IMcpTool[] => {
  const kept = new Map<string, Extract<TIdeaTrial, { ok: true }>>();

  /** The four tried, the ones tried already taken as they were. */
  const tryAll = async (
    sources: string[],
  ): Promise<TIdeaTrial[] | 'no-window' | 'failed'> => {
    const fresh = [...new Set(sources.filter((source) => !kept.has(source)))];
    const answer =
      fresh.length > 0
        ? await tryInWindow(fresh)
        : ({ ok: true, trials: [] } as const);
    if (answer === 'no-window') {
      return 'no-window';
    }
    if (!answer.ok) {
      return 'failed';
    }
    const tried = new Map(
      fresh.map((source, at) => [source, answer.trials[at]]),
    );
    tried.forEach((trial, source) => {
      if (trial.ok) {
        kept.delete(source);
        kept.set(source, trial);
      }
    });
    [...kept.keys()]
      .slice(0, Math.max(0, kept.size - KEPT_TRIALS))
      .forEach((source) => kept.delete(source));
    return sources.map(
      (source) =>
        kept.get(source) ??
        tried.get(source) ?? { ok: false, reason: 'unavailable' },
    );
  };

  const showIdeas = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const ideas = readIdeaCards(args.ideas);
    if (
      !ideas ||
      ideas.length < MAX_IDEAS ||
      ideas.some(({ source, sound }) => !source || !sound)
    ) {
      return failure(
        `Give four ideas, each with a name, a line, what the sound is, two to four #rrggbb colours and its picture as source, at most ${MAX_IDEA_SOURCE / 1024} KB.`,
      );
    }
    const keys = ideas.map(({ name }) => ideaNameKey(name));
    if (new Set(keys).size < keys.length) {
      return failure('Two of the four have one name. Each is its own idea.');
    }
    const earlier = new Set(shown.list().map(({ name }) => ideaNameKey(name)));
    const again = ideas.filter((_, at) => earlier.has(keys[at]));
    if (again.length > 0) {
      return failure(
        `${again.map(({ name }) => `"${name}"`).join(' and ')} was shown to this member before. Every idea is new to them: call see_my_scenes for the ones already shown, and propose something none of them is.`,
      );
    }
    const rainbows = ideas.filter(({ colours }) => isRainbow(colours));
    if (rainbows.length > 0) {
      return failure(
        `${rainbows.map(({ name }) => `"${name}"`).join(' and ')} goes all the way round the colour wheel: a rainbow, which is what every scene without an idea looks like. Give it one mood, in two or three related colours, and paint the picture in them.`,
      );
    }
    const broken = ideas.flatMap((card, at) => {
      const problems = checkMemberSceneSource(card.source ?? '');
      return problems.length > 0
        ? [
            `- ${named(at, card)}:\n${problems.map(({ code, line }) => `  ${RULE_LINE(code, line)}`).join('\n')}`,
          ]
        : [];
    });
    if (broken.length > 0) {
      return failure(
        `These pictures break the scene rules, so FluidEQ will not build them:\n${broken.join('\n')}`,
      );
    }
    const trials = await tryAll(ideas.map(({ source }) => source ?? ''));
    if (trials === 'no-window') {
      return failure(
        "FluidEQ's window is not running, so nothing can draw the ideas. Ask the member to open FluidEQ.",
      );
    }
    if (trials === 'failed') {
      return failure(
        'FluidEQ could not try the ideas just now. Send them again unchanged, once.',
      );
    }
    const failed = trials.flatMap((trial, at) =>
      trial.ok ? [] : [trialLine(at, ideas[at], trial)],
    );
    if (failed.length > 0) {
      return failure(
        `The member sees nothing yet. Fix these and send all four again; the others are kept as they are:\n${failed.join('\n')}`,
      );
    }
    shown.add(ideas, now());
    const pictures = trials.flatMap((trial) => {
      const picture = trial.ok ? codec.decode(trial.picture) : undefined;
      return picture ? [picture] : [];
    });
    const sheet: IPixels | undefined =
      pictures.length === trials.length
        ? sheetOf(pictures, codec, 2)
        : undefined;
    return {
      content: [
        ...(sheet
          ? [
              {
                type: 'image' as const,
                data: codec
                  .shown(sheet, Math.max(sheet.width, sheet.height))
                  .toString('base64'),
                mimeType: 'image/jpeg',
              },
            ]
          : []),
        text(
          `The member sees the four, A and B above C and D as in this picture, each at rest; the one under their pointer moves with their music. ${END_HERE} When they pick one, its picture is the scene's first version: start scene.frag from that idea's own sceneColour, as you wrote it, and grow it from there - never a lookalike of it.`,
        ),
      ],
    };
  };

  return [
    {
      name: SHOW_IDEAS,
      title: 'Show four ideas',
      description: IDEAS_HELP,
      inputSchema: IDEAS_SCHEMA,
      annotations: { readOnlyHint: true, destructiveHint: false },
      call: showIdeas,
    },
    createQuestionTool(),
  ];
};

export default createIdeaTools;
