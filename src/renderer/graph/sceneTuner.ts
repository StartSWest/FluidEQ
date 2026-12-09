import { SCENE_DAYLIGHT_PARAM } from 'common/sceneDaylight';
import type { IScenePack } from 'common/scenePacks';
import type { IScenePaletteValue } from 'common/scenePalette';
import { SCENE_WORLD_PARAM } from 'common/sceneWorldFront';
import {
  NEUTRAL_RESPONSE,
  createResponseState,
  isNeutralResponse,
  respond,
  respondTexels,
  type ISceneResponse,
} from 'common/sceneResponse';
import { SPECTRUM_TEXELS } from 'common/sceneUniformContract';
import {
  SPECTRUM_FULL_TEXELS,
  createSpectrumFullTexels,
} from 'common/sceneSpectrumFull';
import type { ISceneFrame } from './sceneGl';
import { createSpectrumTexels, createWaveformTexels } from './sceneUniforms';

/**
 * A scene as a member set it up, over what its pack says: values for its own
 * controls, and how it answers the music. Either may be absent, and so may
 * any one control — the pack's own value stands for what is not given.
 */
export interface ISceneTuning {
  /** By param id; one the scene does not have is ignored, each is clamped. */
  params?: Readonly<Record<string, number>>;
  /**
   * The member's palettes by id (contract 9), over the pack's own colours;
   * one the scene does not have is ignored.
   */
  palettes?: Readonly<Record<string, IScenePaletteValue>>;
  /** The member's single colours by id, `#rrggbb`, over the pack's own. */
  colours?: Readonly<Record<string, string>>;
  /**
   * Over the pack's response, key by key: the Studio sends all four, the
   * graph's menu only the attack and release a listener moved.
   */
  response?: Readonly<Partial<ISceneResponse>>;
}

export interface ISceneTuner {
  /**
   * The frame the scene gets: `shaped` — what it heard, test signal and all
   * — through its response, one frame of `deltaMs` on, with its controls at
   * `base` (the pack's values) and the member's `tuning` over them, and its
   * time of day at `daylight` whatever either says (`sceneDaylight.ts`).
   */
  apply(
    shaped: ISceneFrame,
    deltaMs: number,
    pack: IScenePack | null,
    base: Record<string, number>,
    tuning: ISceneTuning | undefined,
    daylight?: number,
  ): ISceneFrame;
  /** Forgets where the response had got to: a different scene starts clean. */
  reset(): void;
}

/**
 * One scene's tuning, frame by frame, for the runner. The response comes
 * after the test signal, so a member can see what the threshold does to a
 * bass line without hunting for one; it writes into buffers of its own, so a
 * test signal's buffers are never bent in place; and the merged control
 * values are made again only when the pack's or the member's change.
 */
export const createSceneTuner = (): ISceneTuner => {
  let state = createResponseState(SPECTRUM_TEXELS);
  // Contract 11: the whole spectrum, bent as the spectrum is, followed from
  // where it had got to.
  let fullState = new Float32Array(SPECTRUM_FULL_TEXELS);
  const answered = {
    spectrum: createSpectrumTexels(),
    waveform: createWaveformTexels(),
  };
  const answeredFull = createSpectrumFullTexels();
  /**
   * `shaped`'s whole spectrum through `response`, where its producer
   * measured one; absent, the program lays the spectrum the response has
   * already bent on the full axis (`sceneSpectrumFullFrame.ts`).
   */
  const respondFull = (
    shaped: ISceneFrame,
    response: ISceneResponse,
    deltaMs: number,
  ) => {
    if (!shaped.spectrumFull) {
      return {};
    }
    respondTexels(
      shaped.spectrumFull.texels,
      response,
      fullState,
      deltaMs,
      answeredFull,
    );
    return {
      spectrumFull: { texels: answeredFull, data: shaped.spectrumFull.data },
    };
  };
  let merged: {
    base: Record<string, number> | undefined;
    overrides: Readonly<Record<string, number>> | undefined;
    params: Record<string, number>;
  } = { base: undefined, overrides: undefined, params: {} };

  const paramsOf = (
    pack: IScenePack | null,
    base: Record<string, number>,
    overrides: Readonly<Record<string, number>> | undefined,
  ) => {
    if (merged.base === base && merged.overrides === overrides) {
      return merged.params;
    }
    const params = { ...base };
    pack?.params.forEach((param) => {
      // Never a setting: a value saved for it - an older FluidEQ showed it as
      // a slider - would hide the painted subject wherever the shader plays
      // alone. Its own value stands; the world holds it while drawn.
      if (param.id === SCENE_WORLD_PARAM) {
        return;
      }
      const value = overrides?.[param.id];
      if (typeof value === 'number' && Number.isFinite(value)) {
        params[param.id] = Math.min(param.max, Math.max(param.min, value));
      }
    });
    merged = { base, overrides, params };
    return params;
  };

  let coloured: {
    own: IScenePack['palettes'];
    chosen: Readonly<Record<string, IScenePaletteValue>> | undefined;
    palettes: Readonly<Record<string, IScenePaletteValue>> | undefined;
  } = { own: undefined, chosen: undefined, palettes: undefined };

  /**
   * Every palette the scene has, the member's over the pack's: made again
   * only when either changes, so the object a frame carries stays the same
   * while nothing moves.
   */
  const palettesOf = (
    pack: IScenePack | null,
    chosen: Readonly<Record<string, IScenePaletteValue>> | undefined,
  ) => {
    const own = pack?.palettes;
    if (coloured.own !== own || coloured.chosen !== chosen) {
      coloured = {
        own,
        chosen,
        palettes: own?.length
          ? Object.fromEntries(
              own.map((palette) => [
                palette.id,
                chosen?.[palette.id] ?? palette,
              ]),
            )
          : undefined,
      };
    }
    return coloured.palettes;
  };

  let picked: {
    own: IScenePack['colours'];
    chosen: Readonly<Record<string, string>> | undefined;
    colours: Readonly<Record<string, string>> | undefined;
  } = { own: undefined, chosen: undefined, colours: undefined };

  /** Every single colour the scene has, the member's over the pack's. */
  const coloursOf = (
    pack: IScenePack | null,
    chosen: Readonly<Record<string, string>> | undefined,
  ) => {
    const own = pack?.colours;
    if (picked.own !== own || picked.chosen !== chosen) {
      picked = {
        own,
        chosen,
        colours: own?.length
          ? Object.fromEntries(
              own.map((colour) => [
                colour.id,
                chosen?.[colour.id] ?? colour.value,
              ]),
            )
          : undefined,
      };
    }
    return picked.colours;
  };

  let heardThrough: {
    own: ISceneResponse | undefined;
    chosen: Readonly<Partial<ISceneResponse>> | undefined;
    response: ISceneResponse;
  } = { own: undefined, chosen: undefined, response: NEUTRAL_RESPONSE };

  /** Made again only when the pack's response or the chosen one changes. */
  const responseOf = (
    pack: IScenePack | null,
    chosen: Readonly<Partial<ISceneResponse>> | undefined,
  ) => {
    const own = pack?.response;
    if (heardThrough.own !== own || heardThrough.chosen !== chosen) {
      heardThrough = {
        own,
        chosen,
        response: { ...(own ?? NEUTRAL_RESPONSE), ...chosen },
      };
    }
    return heardThrough.response;
  };

  return {
    apply: (shaped, deltaMs, pack, base, tuning, daylight) => {
      const response = responseOf(pack, tuning?.response);
      const heard = isNeutralResponse(response)
        ? shaped
        : {
            ...shaped,
            ...respond(shaped, response, state, deltaMs, answered),
            ...respondFull(shaped, response, deltaMs),
          };
      const params = paramsOf(pack, base, tuning?.params);
      const palettes = palettesOf(pack, tuning?.palettes);
      const colours = coloursOf(pack, tuning?.colours);
      // The time of day is the window's, not a setting: a member's saved
      // value or the pack's own would hold the scene at one hour whatever
      // the Brightness said. Clamped to the control's own range.
      const clock =
        daylight === undefined
          ? undefined
          : pack?.params.find((param) => param.id === SCENE_DAYLIGHT_PARAM);
      return {
        ...heard,
        params:
          clock && daylight !== undefined
            ? {
                ...params,
                [clock.id]: Math.min(clock.max, Math.max(clock.min, daylight)),
              }
            : params,
        // What the scene keeps in view on a screen of another shape, which
        // the draw frames it by (`sceneFramingView.ts`): every frame that
        // reaches a scene comes through here, the live ones and the ones a
        // picture is made from, so every place draws it framed alike.
        ...(pack?.framing ? { framing: pack.framing } : {}),
        ...(palettes ? { palettes } : {}),
        ...(colours ? { colours } : {}),
      };
    },
    reset: () => {
      state = createResponseState(SPECTRUM_TEXELS);
      fullState = new Float32Array(SPECTRUM_FULL_TEXELS);
    },
  };
};
