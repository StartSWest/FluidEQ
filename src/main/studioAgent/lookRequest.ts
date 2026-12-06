import { readColourValue } from '../../common/sceneColourControl';
import {
  isWholePaletteColours,
  MAX_PALETTE_STOPS,
  MIN_PALETTE_STOPS,
  readPaletteValue,
  type IScenePaletteValue,
} from '../../common/scenePalette';
import type { ISceneCamera } from '../../common/sceneCamera';
import { SCENE_TAP_AGE_LIMIT_S } from '../../common/sceneUniformContract';
import {
  isStudioAgentShape,
  STUDIO_AGENT_CLOSER_HZ,
  STUDIO_AGENT_CLOSER_SHAPES,
  STUDIO_AGENT_CLOSER_TIMES,
  STUDIO_AGENT_MAX_SECONDS,
  STUDIO_AGENT_MIN_SECONDS,
  STUDIO_AGENT_SHAPES,
  type IStudioAgentCloser,
  type IStudioAgentPointer,
  type IStudioAgentTap,
  type TStudioAgentShape,
  type TStudioAgentSound,
} from '../../common/studioAgent';
import {
  isNumber,
  isRecord,
  readCamera,
  readCloser,
  readPointer,
  readTap,
} from './lookValues';
import { MIN_SCENE_WAVE_HEIGHT, type ISceneWave } from '../../common/sceneWave';
import { MAX_TEMPO, MIN_TEMPO } from '../../common/sceneRhythm';
import {
  STUDIO_TEST_ACCENT_AT_S,
  STUDIO_TEST_BPM,
  STUDIO_TEST_BUILD_FROM_BEAT,
  STUDIO_TEST_CYCLE_BEATS,
  STUDIO_TEST_DROP_BEAT,
} from '../../common/studioTestMusic';

/**
 * What the Studio's look_at_scene tool may be asked (`studioTools.ts`), and
 * the check every call goes through before anything is read or drawn: a key
 * the schema does not name, a value of the wrong type or out of range, is
 * refused with the reason, so a model can correct itself and a caller cannot
 * slip anything past the schema it was shown.
 */

export interface ILookRequest {
  folder?: string;
  shape: TStudioAgentShape;
  sound: TStudioAgentSound;
  seconds?: number;
  /** The test music's tempo, when not its own. */
  tempo?: number;
  sliders: Readonly<Record<string, number>>;
  /** Colours for the scene's palettes, for this picture only (contract 9). */
  palettes?: Readonly<Record<string, IScenePaletteValue>>;
  /** Single colours, `#rrggbb` by id, for this picture only (contract 9). */
  colours?: Readonly<Record<string, string>>;
  wave?: ISceneWave;
  /** As asked; kept inside the scene's own limits when it is drawn. */
  camera?: Partial<ISceneCamera>;
  pointer?: IStudioAgentPointer;
  tap?: IStudioAgentTap;
  /**
   * check_grid's look (`gridTool.ts`): the picture, and where the scene
   * lights up for each grid tone. Never an argument a caller can pass.
   */
  grid?: true;
  /** A closer look at the graph, the grid's lines drawn over it. */
  closer?: IStudioAgentCloser;
}

/** Long enough for any real folder; nothing past it is a path. */
const MAX_FOLDER_LENGTH = 1024;

const SHAPES = Object.keys(STUDIO_AGENT_SHAPES) as TStudioAgentShape[];

/** A shape's size and its proportion, as the tool's description says them. */
const shapeLine = (shape: TStudioAgentShape) => {
  const { width, height } = STUDIO_AGENT_SHAPES[shape];
  return `${width}x${height}, ${(width / height).toFixed(2)}:1`;
};
const SLIDER_ID = /^[a-z][a-z0-9_]{0,23}$/;

export const LOOK_SCHEMA = {
  type: 'object',
  properties: {
    folder: {
      type: 'string',
      maxLength: MAX_FOLDER_LENGTH,
      description:
        "The full path of the Studio project folder you are working in. Leave it out to look at the project FluidEQ's Studio is showing. Looking never changes what the Studio shows: the member may be working on another scene.",
    },
    shape: {
      type: 'string',
      enum: SHAPES,
      description: `Where FluidEQ shows the scene - these six and no other shape. graph ${shapeLine('graph')} (the EQ graph, the Studio stage's own shape); ultra-wide-graph ${shapeLine('ultra-wide-graph')} (the graph on an ultra-wide monitor: this is what "ultra wide" means, and the shape a scene composed for 16:9 most often comes apart in); ultra-wide-window ${shapeLine('ultra-wide-window')} (the whole ultra-wide window that graph stands in, at half size: the graph is the band from 4% to 90% across and 12% to 50% down, and everything round it is your scene running on behind the app, uv past 0 and 1 - look here to see that the picture covers the window to its foot and does not stop short); compact-player ${shapeLine('compact-player')} (the Compact player's picture, its top panel alone); compact-player-column ${shapeLine('compact-player-column')} (the Compact player's whole column: the picture is the panel near the top, and everything under it is your scene running on past the panel's foot, uv.y below 0, behind the player's controls - look here to see that nothing is left black); full-screen ${shapeLine('full-screen')} (the graph's visualizer full screen). Leave it out to look at the shape the member's Studio stage shows now. The subject must stay whole in every one.`,
    },
    sound: {
      type: 'string',
      enum: ['music', 'silence'],
      description: `music (the default): FluidEQ's own test music, the same every time so pictures can be compared: a loud, busy song at ${STUDIO_TEST_BPM} BPM unless you give a tempo, beat 0 at 0 s. Kick on the first and third beat of each bar, snare on the second and fourth, hats on the eighths. It repeats every ${STUDIO_TEST_CYCLE_BEATS} beats: a plain bar, a bar building (uSong.y rising from beat ${STUDIO_TEST_BUILD_FROM_BEAT}), the drop on beat ${STUDIO_TEST_DROP_BEAT} (and again on beat ${STUDIO_TEST_DROP_BEAT + STUDIO_TEST_CYCLE_BEATS}), a bar after it. Its uMusicAccent moment peaks at ${STUDIO_TEST_ACCENT_AT_S} s. silence: nothing playing, to check the scene rests calmly.`,
    },
    seconds: {
      type: 'number',
      minimum: STUDIO_AGENT_MIN_SECONDS,
      maximum: STUDIO_AGENT_MAX_SECONDS,
      description:
        'How many seconds into the sound to take the picture. Leave it and beats out for the first kick after a warm-up (beat 4), the moment the gallery pictures every scene at.',
    },
    beats: {
      type: 'number',
      minimum: 1,
      maximum: 32,
      description:
        'Or the moment in beats of the test music instead of seconds, exactly on the grid: 8 is the drop, 12.5 half a beat after the first beat of a plain bar. Pictures a quarter of a beat apart show a dance step by step; each answer says where in the beat and the bar it fell.',
    },
    tempo: {
      type: 'number',
      minimum: MIN_TEMPO,
      maximum: MAX_TEMPO,
      description: `The test music at this many beats a minute instead of ${STUDIO_TEST_BPM}, to try a dance on a slow or a fast song.`,
    },
    sliders: {
      type: 'object',
      additionalProperties: { type: 'number' },
      description:
        "Values for the scene's own sliders (their ids in pack.json), for this picture only: nothing is saved. Use it to see each slider at its bottom and at its top - and daylight at 0, 50 and 100 to see the scene's night, its dusk and its day. Without daylight, the picture is at the member's own Brightness, as their stage plays it. A choice takes its option's number, 0 for the first: look at every option.",
    },
    palettes: {
      type: 'object',
      additionalProperties: {
        type: 'array',
        items: { type: 'string' },
        minItems: MIN_PALETTE_STOPS,
        maxItems: MAX_PALETTE_STOPS,
      },
      description:
        "Colours for the scene's own palettes (their ids in pack.json), for this picture only: nothing is saved. Each a list of 2 to 8 #rrggbb stops, evenly spaced, bass to treble - try the palette dark, light, and as two colours far apart, to see it carries every set the member might choose.",
    },
    colours: {
      type: 'object',
      additionalProperties: { type: 'string' },
      description:
        "Values for the scene's own single colours (their ids in pack.json), each a #rrggbb, for this picture only: nothing is saved. Try one dark, one light and one saturated, to see the scene reads with any colour the member might pick.",
    },
    wave: {
      type: 'object',
      properties: {
        height: {
          type: 'number',
          minimum: MIN_SCENE_WAVE_HEIGHT,
          maximum: 1,
          description:
            "The member's wave height, the share of the panel it fills.",
        },
        position: {
          type: 'number',
          minimum: 0,
          maximum: 1,
          description:
            'How far the wave floor is lifted: 0 on the bottom edge, 1 at the middle.',
        },
      },
      required: ['height', 'position'],
      additionalProperties: false,
      description:
        "Where the member's wave stands (uSpectrumRect). Leave it out for the scene's own wave from pack.json, or the full panel.",
    },
    camera: {
      type: 'object',
      properties: {
        yaw: {
          type: 'number',
          description: 'Radians round the scene; 0 is the view as authored.',
        },
        pitch: {
          type: 'number',
          description:
            'Radians; above 0 raises the viewer to look down on the scene.',
        },
        zoom: { type: 'number', description: '1 as authored, in above 1.' },
      },
      additionalProperties: false,
      description:
        "The viewer's camera (uCamera) as if they had dragged the scene there, kept inside pack.json's camera limits. Leave it out for the view as authored. Look at each end of every range the scene allows.",
    },
    pointer: {
      type: 'object',
      properties: {
        x: { type: 'number', minimum: 0, maximum: 1 },
        y: { type: 'number', minimum: 0, maximum: 1 },
        pressed: { type: 'boolean' },
      },
      required: ['x', 'y'],
      additionalProperties: false,
      description:
        'The pointer resting over the panel (uPointer), in uv from the bottom-left, and whether it is held down. Leave it out for no pointer, which is how most listeners see a scene.',
    },
    tap: {
      type: 'object',
      properties: {
        x: { type: 'number', minimum: 0, maximum: 1 },
        y: { type: 'number', minimum: 0, maximum: 1 },
        seconds: { type: 'number', minimum: 0, maximum: SCENE_TAP_AGE_LIMIT_S },
      },
      required: ['x', 'y', 'seconds'],
      additionalProperties: false,
      description:
        'A tap (uTap) at x, y in uv, this many seconds before the picture: take pictures at 0.1, 0.5 and 1.5 to see what a tap does.',
    },
    closer: {
      type: 'object',
      properties: {
        hz: {
          type: 'number',
          minimum: STUDIO_AGENT_CLOSER_HZ[0],
          maximum: STUDIO_AGENT_CLOSER_HZ[1],
          description:
            'The frequency looked at, in Hz: it stands in the middle of the picture unless that would pass an end of the graph.',
        },
        times: {
          type: 'number',
          minimum: STUDIO_AGENT_CLOSER_TIMES[0],
          maximum: STUDIO_AGENT_CLOSER_TIMES[1],
          description:
            'How many times closer: 4 shows under three octaves across the graph, 10 about one.',
        },
      },
      required: ['hz', 'times'],
      additionalProperties: false,
      description: `A graph scene looked at closer, as a listener does with Ctrl and the wheel: the graph's frequencies narrowed this many times about hz, the band in the graph's own margins, and the grid's frequency lines and their names drawn over the picture. Shapes ${STUDIO_AGENT_CLOSER_SHAPES.join(', ')} only; with no shape, the graph. Use it once check_grid passes, to see what a listener sees up close: bars that split into narrower ones, a line that stays smooth, each peak on its frequency's line.`,
    },
  },
  additionalProperties: false,
};

/**
 * The request, or the one-line reason it is not one. A request naming no
 * shape is drawn in `fallbackShape`: the stage's view when the window has
 * said, else the graph, the stage's own shape.
 */
export const readLookRequest = (
  args: Record<string, unknown>,
  fallbackShape: TStudioAgentShape = 'graph',
): ILookRequest | string => {
  const unknownKey = Object.keys(args).find(
    (key) => !Object.prototype.hasOwnProperty.call(LOOK_SCHEMA.properties, key),
  );
  if (unknownKey !== undefined) {
    return `There is no argument called ${JSON.stringify(unknownKey.slice(0, 40))}.`;
  }
  const {
    folder,
    shape,
    sound,
    seconds,
    beats,
    tempo,
    sliders,
    palettes,
    colours,
    wave,
    camera,
    pointer,
    tap,
    closer,
  } = args;
  if (
    folder !== undefined &&
    (typeof folder !== 'string' ||
      folder.length === 0 ||
      folder.length > MAX_FOLDER_LENGTH ||
      folder.includes('\0'))
  ) {
    return 'folder must be the full path of a project folder.';
  }
  if (shape !== undefined && !isStudioAgentShape(shape)) {
    return `shape must be one of ${SHAPES.join(', ')}.`;
  }
  if (sound !== undefined && sound !== 'music' && sound !== 'silence') {
    return 'sound must be music or silence.';
  }
  if (
    seconds !== undefined &&
    (!isNumber(seconds) ||
      seconds < STUDIO_AGENT_MIN_SECONDS ||
      seconds > STUDIO_AGENT_MAX_SECONDS)
  ) {
    return `seconds must be a number from ${STUDIO_AGENT_MIN_SECONDS} to ${STUDIO_AGENT_MAX_SECONDS}.`;
  }
  if (
    tempo !== undefined &&
    (!isNumber(tempo) || tempo < MIN_TEMPO || tempo > MAX_TEMPO)
  ) {
    return `tempo must be a number of beats a minute from ${MIN_TEMPO} to ${MAX_TEMPO}.`;
  }
  const beatS = 60 / (isNumber(tempo) ? tempo : STUDIO_TEST_BPM);
  let moment = isNumber(seconds) ? seconds : undefined;
  if (beats !== undefined) {
    if (seconds !== undefined) {
      return 'give seconds or beats, not both.';
    }
    if (
      !isNumber(beats) ||
      beats * beatS < STUDIO_AGENT_MIN_SECONDS ||
      beats * beatS > STUDIO_AGENT_MAX_SECONDS
    ) {
      return `beats must fall from ${STUDIO_AGENT_MIN_SECONDS} to ${STUDIO_AGENT_MAX_SECONDS} seconds into the music: at this tempo, from ${Math.ceil(STUDIO_AGENT_MIN_SECONDS / beatS)} to ${Math.floor(STUDIO_AGENT_MAX_SECONDS / beatS)}.`;
    }
    moment = beats * beatS;
  }
  const values: Record<string, number> = {};
  if (sliders !== undefined) {
    if (!isRecord(sliders)) {
      return 'sliders must be an object of slider ids and numbers.';
    }
    const entries = Object.entries(sliders);
    if (entries.length > 8) {
      return 'sliders must name at most 8 of the scene sliders, each with a number.';
    }
    const fine = entries.every(([id, value]) => {
      if (!SLIDER_ID.test(id) || !isNumber(value)) {
        return false;
      }
      values[id] = value;
      return true;
    });
    if (!fine) {
      return 'sliders must name at most 8 of the scene sliders, each with a number.';
    }
  }
  const paletteValues: Record<string, IScenePaletteValue> = {};
  if (palettes !== undefined) {
    const refusal =
      'palettes must name at most 2 of the scene palettes, each with 2 to 8 #rrggbb colours.';
    if (!isRecord(palettes) || Object.keys(palettes).length > 2) {
      return refusal;
    }
    const fine = Object.entries(palettes).every(([id, stops]) => {
      const read =
        SLIDER_ID.test(id) && isWholePaletteColours(stops, undefined)
          ? readPaletteValue(stops, undefined)
          : null;
      if (!read) {
        return false;
      }
      paletteValues[id] = read;
      return true;
    });
    if (!fine) {
      return refusal;
    }
  }
  const picks: Record<string, string> = {};
  if (colours !== undefined) {
    const refusal =
      'colours must name at most 4 of the scene colours, each a #rrggbb.';
    if (!isRecord(colours) || Object.keys(colours).length > 4) {
      return refusal;
    }
    const fine = Object.entries(colours).every(([id, value]) => {
      const read = SLIDER_ID.test(id) ? readColourValue(value) : null;
      if (!read) {
        return false;
      }
      picks[id] = read;
      return true;
    });
    if (!fine) {
      return refusal;
    }
  }
  let chosenWave: ISceneWave | undefined;
  if (wave !== undefined) {
    if (
      !isRecord(wave) ||
      Object.keys(wave).some((key) => key !== 'height' && key !== 'position') ||
      !isNumber(wave.height) ||
      !isNumber(wave.position) ||
      wave.height < MIN_SCENE_WAVE_HEIGHT ||
      wave.height > 1 ||
      wave.position < 0 ||
      wave.position > 1
    ) {
      return `wave must be { "height": ${MIN_SCENE_WAVE_HEIGHT} to 1, "position": 0 to 1 }.`;
    }
    chosenWave = { height: wave.height, position: wave.position };
  }
  const chosenCamera = camera === undefined ? undefined : readCamera(camera);
  if (camera !== undefined && !chosenCamera) {
    return 'camera must be { "yaw": radians, "pitch": radians, "zoom": a factor }, any of them.';
  }
  const chosenPointer =
    pointer === undefined ? undefined : readPointer(pointer);
  if (pointer !== undefined && !chosenPointer) {
    return 'pointer must be { "x": 0 to 1, "y": 0 to 1, "pressed": true or false }.';
  }
  const chosenTap = tap === undefined ? undefined : readTap(tap);
  if (tap !== undefined && !chosenTap) {
    return `tap must be { "x": 0 to 1, "y": 0 to 1, "seconds": 0 to ${SCENE_TAP_AGE_LIMIT_S} }.`;
  }
  const chosenCloser = closer === undefined ? undefined : readCloser(closer);
  if (closer !== undefined && !chosenCloser) {
    return `closer must be { "hz": ${STUDIO_AGENT_CLOSER_HZ[0]} to ${STUDIO_AGENT_CLOSER_HZ[1]}, "times": ${STUDIO_AGENT_CLOSER_TIMES[0]} to ${STUDIO_AGENT_CLOSER_TIMES[1]} }.`;
  }
  if (
    chosenCloser &&
    isStudioAgentShape(shape) &&
    !STUDIO_AGENT_CLOSER_SHAPES.includes(shape)
  ) {
    return `closer is a look at the graph: give shape ${STUDIO_AGENT_CLOSER_SHAPES.join(', ')}, or leave shape out for the graph.`;
  }
  // A closer look with no shape is the graph's, whatever the stage shows:
  // the player's column has no grid to look closer at.
  const unnamed = chosenCloser ? 'graph' : fallbackShape;
  return {
    ...(typeof folder === 'string' ? { folder } : {}),
    shape: isStudioAgentShape(shape) ? shape : unnamed,
    sound: sound === 'silence' ? 'silence' : 'music',
    ...(moment === undefined ? {} : { seconds: moment }),
    ...(isNumber(tempo) ? { tempo } : {}),
    sliders: values,
    ...(Object.keys(paletteValues).length ? { palettes: paletteValues } : {}),
    ...(Object.keys(picks).length ? { colours: picks } : {}),
    ...(chosenWave ? { wave: chosenWave } : {}),
    ...(chosenCamera ? { camera: chosenCamera } : {}),
    ...(chosenPointer ? { pointer: chosenPointer } : {}),
    ...(chosenTap ? { tap: chosenTap } : {}),
    ...(chosenCloser ? { closer: chosenCloser } : {}),
  };
};
