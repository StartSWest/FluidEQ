import type { IStudioAgentCloser } from '../../common/studioAgent';

/**
 * What a closer look is of (`look_at_scene`'s `closer`), for the model:
 * which frequencies the plot runs over, and that the lines over the picture
 * are FluidEQ's grid and not the scene's, so it reads its peaks against them
 * rather than taking them for something it drew. English: read by a model.
 */

const hzName = (hz: number) =>
  hz >= 1000
    ? `${Number((hz / 1000).toFixed(2))} kHz`
    : `${Number(hz.toFixed(hz < 100 ? 1 : 0))} Hz`;

const closerLines = (
  closer: IStudioAgentCloser | undefined,
  span: readonly [number, number] | undefined,
): string[] =>
  closer && span
    ? [
        `Looked ${Number(closer.times.toFixed(2))} times closer about ${hzName(closer.hz)}, as a listener does with Ctrl and the wheel: the plot runs from ${hzName(span[0])} to ${hzName(span[1])}, the band inside the graph's margins as the graph draws it. The thin lines and the names along the bottom are the grid's, drawn over the picture by FluidEQ, not by the scene. Every peak should stand on its own frequency's line; bars should be narrower here than on the whole graph, and a line just as smooth.`,
      ]
    : [];

export default closerLines;
