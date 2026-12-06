import type { ISceneCamera } from '../../common/sceneCamera';
import { SCENE_TAP_AGE_LIMIT_S } from '../../common/sceneUniformContract';
import {
  STUDIO_AGENT_CLOSER_HZ,
  STUDIO_AGENT_CLOSER_TIMES,
  type IStudioAgentCloser,
  type IStudioAgentPointer,
  type IStudioAgentTap,
} from '../../common/studioAgent';

/**
 * The small objects a look may carry - a camera, a pointer, a tap, a closer
 * look - each read as a stranger's (`lookRequest.ts`): no key the tool does
 * not name, every number finite and inside its range, or nothing at all.
 */

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/**
 * Wide enough for any angle a caller could mean, and past what any scene
 * allows: the scene's own limits are what hold the camera in the end.
 */
const CAMERA_RANGES = {
  yaw: [-10, 10],
  pitch: [-10, 10],
  zoom: [0.01, 100],
} as const;
const POINTER_RANGES = { x: [0, 1], y: [0, 1] } as const;
const TAP_RANGES = {
  x: [0, 1],
  y: [0, 1],
  seconds: [0, SCENE_TAP_AGE_LIMIT_S],
} as const;
const CLOSER_RANGES = {
  hz: STUDIO_AGENT_CLOSER_HZ,
  times: STUDIO_AGENT_CLOSER_TIMES,
} as const;

/**
 * `value` as an object with no key but those in `ranges` (and `extra`),
 * every one it has a number inside its range and every one in `required`
 * there; or nothing.
 */
const readNumbers = <K extends string>(
  value: unknown,
  ranges: Readonly<Record<K, readonly [number, number]>>,
  required: readonly NoInfer<K>[],
  extra: readonly string[] = [],
): Partial<Record<K, number>> | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const known = (key: string): key is K =>
    Object.prototype.hasOwnProperty.call(ranges, key);
  const keys = Object.keys(value);
  if (
    keys.some((key) => !known(key) && !extra.includes(key)) ||
    required.some((key) => !keys.includes(key))
  ) {
    return undefined;
  }
  const read: Partial<Record<K, number>> = {};
  const fine = keys.every((key) => {
    if (!known(key)) {
      return true;
    }
    const field = value[key];
    const [low, high] = ranges[key];
    if (!isNumber(field) || field < low || field > high) {
      return false;
    }
    read[key] = field;
    return true;
  });
  return fine ? read : undefined;
};

export const readCamera = (
  value: unknown,
): Partial<ISceneCamera> | undefined => {
  const read = readNumbers(value, CAMERA_RANGES, []);
  if (!read) {
    return undefined;
  }
  return {
    ...(read.yaw === undefined ? {} : { yaw: read.yaw }),
    ...(read.pitch === undefined ? {} : { pitch: read.pitch }),
    ...(read.zoom === undefined ? {} : { zoom: read.zoom }),
  };
};

export const readPointer = (
  value: unknown,
): IStudioAgentPointer | undefined => {
  const read = readNumbers(value, POINTER_RANGES, ['x', 'y'], ['pressed']);
  if (
    !read ||
    read.x === undefined ||
    read.y === undefined ||
    !isRecord(value) ||
    (value.pressed !== undefined && typeof value.pressed !== 'boolean')
  ) {
    return undefined;
  }
  return { x: read.x, y: read.y, pressed: value.pressed === true };
};

export const readTap = (value: unknown): IStudioAgentTap | undefined => {
  const read = readNumbers(value, TAP_RANGES, ['x', 'y', 'seconds']);
  if (
    !read ||
    read.x === undefined ||
    read.y === undefined ||
    read.seconds === undefined
  ) {
    return undefined;
  }
  return { x: read.x, y: read.y, seconds: read.seconds };
};

export const readCloser = (value: unknown): IStudioAgentCloser | undefined => {
  const read = readNumbers(value, CLOSER_RANGES, ['hz', 'times']);
  if (!read || read.hz === undefined || read.times === undefined) {
    return undefined;
  }
  return { hz: read.hz, times: read.times };
};
