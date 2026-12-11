/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the Studio's chat puts in front of a member before it builds: four
 * ideas they can see move, and one question with its answers to press (Ivan,
 * 2026-12: "ask user about which direction", "if user ask it to tell ideas it
 * should generate mockups with ideas").
 *
 * The assistant only names an idea in these few words; FluidEQ draws it
 * (`renderer/studio/ideas`), so an idea costs no credits, moves with the
 * music and looks like what FluidEQ's engine can really play. Everything
 * here comes from a model or from a saved chat, so it is read, never
 * trusted: an idea that does not read is left out.
 */

/** The chat's own tools that ask before it builds (`main/studioChat`). */
export const SHOW_IDEAS = 'show_ideas';
export const ASK_MEMBER = 'ask_member';
export const SEE_SCENES = 'see_my_scenes';

/** What an idea is: the analyzer it draws the sound as. */
export const IDEA_FORMS = [
  'columns',
  'leds',
  'dots',
  'tubes',
  'caps',
  'wave',
  'layers',
  'scope',
  'needles',
] as const;
export type TIdeaForm = (typeof IDEA_FORMS)[number];

/** What it is made of. */
export const IDEA_MATERIALS = ['light', 'glass', 'metal', 'matte'] as const;
export type TIdeaMaterial = (typeof IDEA_MATERIALS)[number];

/** Which way its colours run: bass to treble, or floor to top. */
export const IDEA_PAINTS = ['across', 'up'] as const;
export type TIdeaPaint = (typeof IDEA_PAINTS)[number];

export interface IStudioIdeaCard {
  /** Two or three words, in the member's language. */
  name: string;
  /** One line saying what they would see. */
  line: string;
  form: TIdeaForm;
  material: TIdeaMaterial;
  /** `#rrggbb`, in the order the paint runs. */
  colours: string[];
  /** What it stands on, `#rrggbb`. */
  ground: string;
  paint: TIdeaPaint;
}

/** One answer a member can press; its words are what is sent. */
export interface IStudioAnswer {
  label: string;
  hint?: string;
}

export interface IStudioQuestion {
  question: string;
  answers: IStudioAnswer[];
}

export const MIN_IDEAS = 2;
export const MAX_IDEAS = 4;
export const MIN_IDEA_COLOURS = 2;
export const MAX_IDEA_COLOURS = 4;
export const MAX_IDEA_NAME = 40;
export const MAX_IDEA_LINE = 160;
export const MIN_ANSWERS = 2;
export const MAX_ANSWERS = 4;
export const MAX_QUESTION = 140;
export const MAX_ANSWER = 40;
export const MAX_ANSWER_HINT = 80;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Words on one line, no longer than `most`; nothing when there are none. */
const wordsOf = (raw: unknown, most: number): string | undefined => {
  const words =
    typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : undefined;
  return words ? words.slice(0, most) : undefined;
};

const oneOf = <T extends string>(
  raw: unknown,
  all: readonly T[],
): T | undefined => all.find((each) => each === raw);

const HEX = /^#[0-9a-f]{6}$/;

const colourOf = (raw: unknown): string | undefined => {
  const hex = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return HEX.test(hex) ? hex : undefined;
};

export const readIdeaCard = (raw: unknown): IStudioIdeaCard | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const name = wordsOf(raw.name, MAX_IDEA_NAME);
  const line = wordsOf(raw.line, MAX_IDEA_LINE);
  const form = oneOf(raw.form, IDEA_FORMS);
  const material = oneOf(raw.material, IDEA_MATERIALS);
  const ground = colourOf(raw.ground);
  const colours = (Array.isArray(raw.colours) ? raw.colours : [])
    .flatMap((colour) => colourOf(colour) ?? [])
    .slice(0, MAX_IDEA_COLOURS);
  if (
    !name ||
    !line ||
    !form ||
    !material ||
    !ground ||
    colours.length < MIN_IDEA_COLOURS
  ) {
    return undefined;
  }
  return {
    name,
    line,
    form,
    material,
    colours,
    ground,
    paint: oneOf(raw.paint, IDEA_PAINTS) ?? 'across',
  };
};

/** The ideas in a list of them; undefined when there are not two to choose from. */
export const readIdeaCards = (raw: unknown): IStudioIdeaCard[] | undefined => {
  const cards = (Array.isArray(raw) ? raw : [])
    .flatMap((each) => readIdeaCard(each) ?? [])
    .slice(0, MAX_IDEAS);
  return cards.length >= MIN_IDEAS ? cards : undefined;
};

export const readStudioQuestion = (
  raw: unknown,
): IStudioQuestion | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const question = wordsOf(raw.question, MAX_QUESTION);
  const answers = (Array.isArray(raw.answers) ? raw.answers : [])
    .flatMap((each): IStudioAnswer[] => {
      const label = isRecord(each)
        ? wordsOf(each.label, MAX_ANSWER)
        : undefined;
      const hint = isRecord(each)
        ? wordsOf(each.hint, MAX_ANSWER_HINT)
        : undefined;
      return label ? [{ label, ...(hint ? { hint } : {}) }] : [];
    })
    .slice(0, MAX_ANSWERS);
  return question && answers.length >= MIN_ANSWERS
    ? { question, answers }
    : undefined;
};

/** A colour's hue in degrees; undefined for one too grey to have any. */
const hueOf = (hex: string): number | undefined => {
  const [r, g, b] = [1, 3, 5].map(
    (at) => parseInt(hex.slice(at, at + 2), 16) / 255,
  );
  const most = Math.max(r, g, b);
  const spread = most - Math.min(r, g, b);
  if (spread < 0.12) {
    return undefined;
  }
  let turn = ((g - b) / spread) % 6;
  if (most === g) {
    turn = (b - r) / spread + 2;
  } else if (most === b) {
    turn = (r - g) / spread + 4;
  }
  return (turn * 60 + 360) % 360;
};

/**
 * Whether a set of colours goes all the way round the wheel. It is what a
 * model paints when nobody told it what to paint, and what made every scene
 * of one member look like the last (2026-12-10). All the way round is a
 * widest gap under 130 degrees: three colours a third of the wheel apart
 * are one, and two opposite colours, or a warm set with one cold, are not.
 */
export const isRainbow = (colours: readonly string[]): boolean => {
  const hues = colours.flatMap((hex) => hueOf(hex) ?? []).sort((a, b) => a - b);
  if (hues.length < 3) {
    return false;
  }
  const gaps = hues.map((hue, at) =>
    at === 0 ? hue + 360 - hues[hues.length - 1] : hue - hues[at - 1],
  );
  return Math.max(...gaps) < 130;
};

/** The letter an idea goes by, on its picture and in what is said of it. */
export const ideaLetter = (at: number) => 'ABCD'.charAt(at);
