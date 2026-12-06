/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { describeSongMap, songClock } from '../../common/songMap';
import type {
  TStudioAgentHeardAnswer,
  TStudioAgentSong,
} from '../../common/studioAgent';
import type { IMcpToolResult } from './mcpProtocol';

/**
 * What hear_the_music answers (`studioTools.ts`): the song's map as the
 * window heard it (`hearAnswer.ts` reads it), or why there is none. English,
 * like every tool's words: read by a model.
 */

/** Under this much of a song there is hardly an arc to read yet. */
const LEAST_HEARD_S = 20;

/** How to read the song, said with every map of one. */
const HEARD_GUIDE =
  'FluidEQ does not say which song it is; ask the member if knowing would help. Read it for what this song asks of the scene - what it does in the calm parts, how it grows as the music builds, what happens as a drop lands, what answers the voice, how strongly each uniform has to move it - and never write its times into the scene: the scene plays every other song too, and each of these moments reaches it live through the uniforms named here.';

const failure = (words: string): IMcpToolResult => ({
  content: [{ type: 'text', text: words }],
  isError: true,
});

/** The other song FluidEQ kept, when there is one to ask for. */
const otherLine = (song: TStudioAgentSong, otherSeconds: number) => {
  if (otherSeconds <= 0) {
    return [];
  }
  return [
    song === 'now'
      ? `FluidEQ also kept the song before this one (${songClock(otherSeconds)} of it): call with song "before" for it.`
      : `FluidEQ has heard ${songClock(otherSeconds)} of the song after it, the one playing now: call without a song for that one.`,
  ];
};

/** What the model is told of the song, or why there is none to tell. */
const heardResult = (
  song: TStudioAgentSong,
  answer: TStudioAgentHeardAnswer | 'no-window',
): IMcpToolResult => {
  if (answer === 'no-window') {
    return failure(
      "FluidEQ's window is not running, so nothing is listening to the music. Ask the member to open FluidEQ and play the song they want the scene for, then call this again.",
    );
  }
  const other = otherLine(song, answer.otherSeconds);
  if (!answer.ok) {
    return failure(
      [
        song === 'now'
          ? 'FluidEQ has not heard any music yet. Ask the member to play the song they want the scene for - all of it if they can - with FluidEQ open on its Studio, where it goes on listening behind other windows, and call this again once it has played.'
          : 'FluidEQ has not kept a song before the one playing.',
        ...other,
      ].join(' '),
    );
  }
  const { map } = answer;
  const heard =
    song === 'now'
      ? `The song playing now, or the last one heard, as FluidEQ heard it on this computer: ${songClock(map.seconds)} of it so far.`
      : `The song before the one playing now, as FluidEQ heard it on this computer: ${songClock(map.seconds)} of it.`;
  const early =
    map.seconds < LEAST_HEARD_S
      ? ' That is only its opening: ask the member to let it play on, and call again for more of it.'
      : '';
  return {
    content: [
      {
        type: 'text',
        text: [
          `${heard}${early}`,
          ...other,
          HEARD_GUIDE,
          '',
          describeSongMap(map),
        ].join('\n'),
      },
    ],
  };
};

export default heardResult;
