/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The skills a member can pick for a message, behind the chat's +
 * (Ivan, 2026-12: "shall we add skill and + button"). Each is a part of one
 * of the skills FluidEQ ships (`assets/studio/fluideq/skills`); the assistant
 * still loads whichever it needs by itself.
 *
 * A pick travels as a line at the top of the message, `[fluideq-analyzers:
 * leds]`, rather than beside it: the message then keeps its picks through
 * everything a message goes through - the box's kept draft, the queue, a
 * retry, a restart - and through FluidWallpapers, which shares the chat.
 * Only what draws the line knows it: the box and the bubble show a tag.
 */

export const STUDIO_SKILL_PICKS = [
  'columns',
  'waves',
  'leds',
  'needles',
  'scope',
  'glass',
  'metal',
  'glow',
  'beat',
  'peaks',
  'colours',
  'grid',
  'lighter',
] as const;
export type TStudioSkillPick = (typeof STUDIO_SKILL_PICKS)[number];

const SKILL_OF: Record<TStudioSkillPick, string> = {
  columns: 'fluideq-analyzers',
  waves: 'fluideq-analyzers',
  leds: 'fluideq-analyzers',
  needles: 'fluideq-analyzers',
  scope: 'fluideq-analyzers',
  peaks: 'fluideq-analyzers',
  glass: 'fluideq-materials',
  metal: 'fluideq-materials',
  glow: 'fluideq-materials',
  beat: 'fluideq-patterns',
  colours: 'fluideq-colours',
  grid: 'fluideq-graph-check',
  lighter: 'fluideq-lighter',
};

/** The picks, in the groups the menu shows them in. */
export const STUDIO_SKILL_GROUPS: readonly {
  id: 'analyzers' | 'materials' | 'music' | 'finish';
  picks: readonly TStudioSkillPick[];
}[] = [
  {
    id: 'analyzers',
    picks: ['columns', 'waves', 'leds', 'needles', 'scope'],
  },
  { id: 'materials', picks: ['glass', 'metal', 'glow'] },
  { id: 'music', picks: ['beat', 'peaks'] },
  { id: 'finish', picks: ['colours', 'grid', 'lighter'] },
];

/** The most one message carries: past this a message is a list, not an idea. */
export const MAX_SKILL_PICKS = 3;

const LINE = /^\[(fluideq-[a-z0-9-]+): ([a-z]+)\][ \t]*(?:\n|$)/;

const isPick = (id: string): id is TStudioSkillPick =>
  (STUDIO_SKILL_PICKS as readonly string[]).includes(id);

/** The line a pick goes as. */
const lineOf = (id: TStudioSkillPick) => `[${SKILL_OF[id]}: ${id}]`;

/** A message's picks, and its words without them. */
export const readSkillPicks = (
  text: string,
): { picks: TStudioSkillPick[]; words: string } => {
  const picks: TStudioSkillPick[] = [];
  let words = text;
  for (;;) {
    const found = LINE.exec(words);
    // Only a line this writes: any other bracket is the member's own words.
    if (!found || !isPick(found[2]) || SKILL_OF[found[2]] !== found[1]) {
      return { picks, words };
    }
    if (!picks.includes(found[2])) {
      picks.push(found[2]);
    }
    words = words.slice(found[0].length);
  }
};

/** The message its picks and words make. */
export const withSkillPicks = (
  picks: readonly TStudioSkillPick[],
  words: string,
) => picks.map((id) => `${lineOf(id)}\n`).join('') + words;
