import type { IScenePack } from './scenePacks';
import { uniformNameForPalette } from './scenePalette';
import { uniformNameForColour } from './sceneColourControl';

/**
 * What a scene shader is handed every frame, and the program it is wrapped in.
 *
 * Shared by the app and by the offline tool that signs packs, so the two
 * cannot drift: a pack is compiled against exactly this preamble on the author's
 * machine before it is signed, and against exactly this preamble in the app.
 *
 * THE PACK SUPPLIES A FUNCTION, NOT A PROGRAM. The app owns `#version`, the
 * precision, every uniform, the output and `main()`; the pack contributes only
 * `vec4 sceneColour(vec2 uv)`. So a pack cannot rename the output, cannot skip
 * the alpha clamp, cannot bypass the fade the app applies to what it returns —
 * and the line-number offset for a compile error is a constant to subtract
 * before logging, rather than something to work out per pack.
 *
 * Additional permission under GNU GPL version 3 section 7 — scenes.
 * A scene is a program in the OpenGL ES Shading Language written to be run by
 * FluidEQ through its scene contract: the declarations, entry point and
 * wrapper FluidEQ supplies around a function named `sceneColour`, together
 * with any artwork and metadata distributed with it. As a special exception,
 * the combination of a scene with that contract, when run by FluidEQ, does not
 * require the scene to be licensed under this License; you may license your
 * scene under terms of your choice. This permission does not apply to FluidEQ
 * itself or to any other part of it, and does not permit you to distribute
 * FluidEQ, or a modified version of it, under any licence other than this one.
 */

/**
 * Bumped when a uniform is added, removed or changes meaning. 8 added the
 * music's time, the drums, the song's shape, stereo, the singing voice, the
 * pointer, taps and the viewer's camera. 9 added colour palettes: a
 * `params` entry of `"type": "palette"` is a `uniform sampler2D
 * uPalette_<id>`, the member's gradient 256 texels wide in linear light
 * (`scenePalette.ts`), and does not count toward the eight sliders; a
 * `"type": "colour"` entry is a `uniform vec3 uColour_<id>` in linear light
 * (`sceneColourControl.ts`); a `"choice"` is a slider's uniform with named
 * options (`sceneChoice.ts`); and any control may say when the Studio shows
 * it (`sceneShowWhen.ts`).
 *
 * One numbering for FluidEQ and FluidWallpapers, each number adding one
 * thing, and this says what FluidEQ draws IN FULL: it stays 9 until
 * everything up to a higher number is here. 10 is FluidWallpapers' overlays,
 * which FluidEQ does not draw yet (a pack's overlays are left out and its
 * base plays). FluidEQ already provides 11 - the whole spectrum,
 * `uSpectrumFull`, its eased twin `uSpectrumFullSlow` and `uSpectrumFullData`
 * (`sceneSpectrumFull.ts`), 10 Hz to wherever the measurement stops, and the
 * world formulas `specFull` and `slowFull` - while `uSpectrum` keeps its
 * 20 Hz to 20 kHz byte for byte. Agreed with FluidWallpapers' coordinator on
 * 2026-12-09.
 */
export const SCENE_CONTRACT_VERSION = 9;

/**
 * Texture widths. The 320 log-spaced spectrum points resample to 512 texels;
 * the 96 waveform samples to 128, so `u = 1` lands on the last sample rather
 * than clamp-repeating the edge.
 */
export const SPECTRUM_TEXELS = 512;
export const WAVEFORM_TEXELS = 128;

/**
 * `uTime` wraps here.
 *
 * A float32 at ten thousand seconds has spacing of about a millisecond, and a
 * 60 Hz motion built on it visibly stutters after a few hours. For an app that
 * lives in the notification area for weeks, hours is the normal case, not the
 * edge. An hour keeps every sub-second motion smooth, and no scene should care
 * where in the hour it is.
 */
export const SCENE_TIME_WRAP_S = 3600;

/**
 * `uTap.z` stops counting here, and "no tap yet" reads as this old: a ripple
 * sixty seconds on is long gone, and a scene needs no larger number to know
 * that nothing is happening.
 */
export const SCENE_TAP_AGE_LIMIT_S = 60;

export const uniformNameForParam = (id: string): string => `uParam_${id}`;

/**
 * One triangle covering the viewport, positions from the vertex index.
 *
 * No buffer, no attribute, and — unlike a quad — no diagonal seam where two
 * triangles meet and every fragment along it is shaded twice.
 */
export const SCENE_VERTEX_SOURCE = `#version 300 es
out vec2 vUv;
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = corner;
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

/**
 * GLSL's `fract` written out as the language defines it, `x - floor(x)`, for
 * a scene's own GLSL to call in its place (`withFractAsDefined`).
 *
 * The cause it removes: Direct3D's shader compiler, which ANGLE hands every
 * scene to on Windows, turns `fract(y * 16.0 + 5.0)` into `fract(y * 16.0)`
 * while `floor` keeps the rounded `+ 5.0`, so on a pixel row a hair under a
 * lattice line the two disagree and a value noise reads the next cell up.
 *
 * Neon City's clouds vanished along the middle row of its picture
 * (2026-11-28: "there are some weird lines appearing on some scenes"), and
 * nearly every scene's noise carries such a whole-number offset. Drawn at
 * 843 x 359 on Ivan's RTX 4080 through ANGLE's Direct3D 11, that row read
 * -33 to +50 luma off its neighbours with the builtin and within 1 with
 * this; SwiftShader drew it clean either way, pixel for pixel the same.
 * fxc's output for that noise has `frc` of the product beside `round_ni` of
 * the sum at every optimisation level, IEEE strictness included; written
 * out, both come from one rounded sum, which is what `fract` is on every
 * other GPU. Hashes built on `fract` land as they do on those GPUs too, so
 * a scene's random details - which windows are lit - change once on Windows.
 */
export const FRACT_DECLARATIONS = `
float fluideqFract(float x) { return x - floor(x); }
vec2 fluideqFract(vec2 x) { return x - floor(x); }
vec3 fluideqFract(vec3 x) { return x - floor(x); }
vec4 fluideqFract(vec4 x) { return x - floor(x); }
`;

const FRACT_ON = '#define fract fluideqFract\n';
// The empty line after the source is the one a trailing backslash would
// splice away, as the wrapper's own leading newline always was.
const FRACT_OFF = '\n\n#undef fract\n';

/**
 * A scene's own GLSL with `fract` read as `FRACT_DECLARATIONS`' definition,
 * and only its own: the macro ends with it, so nothing after it - the
 * wrapper, three.js' chunks round a world's material - is rewritten. A
 * scene cannot undo it: its rules refuse every preprocessor line
 * (`memberSceneRules.ts`).
 */
export const withFractAsDefined = (source: string): string =>
  `${FRACT_ON}${source}${FRACT_OFF}`;

const PREAMBLE_HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
// Seconds since the scene started, wrapped at ${SCENE_TIME_WRAP_S}. Advances only while audio plays.
uniform float uTime;
// The drawing buffer, in pixels.
uniform vec2 uResolution;
// Broadband level, 0..1, eased.
uniform float uLevel;
// 1 at a detected beat, falling to 0 as the flash ends.
uniform float uBeat;
// Bass, mid and treble energy, each 0..1.
uniform vec3 uBands;
// The app's accent colour, so a scene can honour the theme.
uniform vec3 uAccent;
// Multiplied into the result: the app's own fade across look changes.
uniform float uSceneFade;
// Spectrum: u = 0 is 20 Hz, u = 1 is 20 kHz, log-uniform. Red channel, 0..1.
uniform sampler2D uSpectrum;
// Contract 5: the same calibrated spectrum, eased with 180 ms attack and
// 420 ms release half-lives. Independent of the immediate musical accents.
uniform sampler2D uSpectrumSlow;
// Contract 11: the whole spectrum, on uSpectrum's scale, from 10 Hz at u = 0
// to 40.96 kHz at u = 1: u = log2(f / 10.0) / 12.0, every texel's centre on
// its own frequency. Red channel, 0..1. Zero wherever nothing was measured:
// above Nyquist, and outside 20 Hz-20 kHz where only that was heard.
uniform sampler2D uSpectrumFull;
// Contract 11: uSpectrumFull eased as uSpectrumSlow is, for light that must
// never flicker across the whole width.
uniform sampler2D uSpectrumFullSlow;
// Contract 11: the u of the first and last texels of uSpectrumFull that hold
// measured sound; clamp a reading's u into it to read the measurement's end.
uniform vec2 uSpectrumFullData;
// Contract 6: occasional qualified musical accent (envelope, event serial).
// New events require a beat onset with bass/mid energy and 4.8–7.2 s separation.
uniform vec2 uMusicAccent;
// Contract 7: a flywheel the music winds, in turns, kept inside one turn so
// it can be read straight as an angle. Every kick and every loud passage adds
// to how fast it goes, it coasts down when they stop, and it is capped. A
// scene is given the music of this frame alone, so it cannot build a speed up
// itself: a hit in a shader is a nudge that fades, never a chorus carrying
// the picture along. y is how fast it is going, in turns a second, so a scene
// can answer its own speed - softening what it flashes as it runs, which is
// what keeps a bright picture from strobing.
uniform vec2 uMusicRun;
// Waveform envelope: u spans the last window end to end. Red channel, 0..1.
uniform sampler2D uWaveform;
// Contract 2: signed colour atlas, bottom-left origin, premultiplied RGBA.
uniform sampler2D uArtwork;
// Contract 3: normalized panel coordinates (left, right, floor, ceiling).
// Spectrum 0..1 maps exactly to these positions on the live right-hand axis.
// Includes plot gutters and the live curve's height/position transform.
uniform vec4 uSpectrumRect;
// Contract 8: the music's time. x beat phase, 0 on a beat rising evenly to 1
// where the next is expected; y bar phase, the same over a bar of four; z the
// tempo in beats a minute, 0 until heard; w how sure it is, 0..1.
uniform vec4 uRhythm;
// Contract 8: the drums, each 1 at its hit and falling away: x kick, y snare,
// z hats.
uniform vec3 uDrums;
// Contract 8: the song's shape. x how intense this part is against the rest
// of the song, y building towards something, z a drop landing (1, falling),
// w how many drops so far.
uniform vec4 uSong;
// Contract 8: x where the music leans, -1 left to 1 right; y how wide it is,
// 0 for mono to 1.
uniform vec2 uStereo;
// Contract 8: the singing voice. x how open a singer's mouth is now, 0..1,
// syllable by syllable; y the note being sung, 0 at 80 Hz to 1 at 1 kHz on a
// log scale, held between notes; z how sure it is that a voice is singing.
uniform vec3 uVoice;
// Contract 8: the pointer over the panel. xy where, in uv; z held down, 0..1;
// w over the panel, 0..1, fading after it leaves.
uniform vec4 uPointer;
// Contract 8: the last tap. xy where, in uv; z seconds since, up to
// ${SCENE_TAP_AGE_LIMIT_S}; w how many so far.
uniform vec4 uTap;
// Contract 8: the viewer's camera, turned by dragging within pack.json's
// camera limits. x yaw and y pitch in radians, z zoom (1 as authored).
uniform vec3 uCamera;
in vec2 vUv;
out vec4 fragColor;
${FRACT_DECLARATIONS}`;

const PREAMBLE_TAIL = `
void main() {
  fragColor = clamp(sceneColour(vUv), 0.0, 1.0) * uSceneFade;
}
`;

export interface IAssembledFragment {
  source: string;
  /**
   * Lines the app put ahead of the pack's own. Subtracted from a driver's
   * error line so the number points into what the author wrote.
   */
  sourceLineOffset: number;
}

/**
 * One `uniform float` a line for each of the pack's parameters: the shader,
 * a 3D world's sky and its materials all read them under these names.
 */
export const paramUniformDeclarations = (pack: IScenePack): string =>
  pack.params
    .map((param) => `uniform float ${uniformNameForParam(param.id)};\n`)
    .join('');

/**
 * One `uniform sampler2D` a line for each of the pack's palettes (contract
 * 9): read with `texture(uPalette_<id>, vec2(t, 0.5)).rgb`, `t` 0..1, in
 * linear light, filtered and clamped at both ends.
 */
export const paletteUniformDeclarations = (pack: IScenePack): string =>
  (pack.palettes ?? [])
    .map(
      (palette) => `uniform sampler2D ${uniformNameForPalette(palette.id)};\n`,
    )
    .join('');

/**
 * One `uniform vec3` a line for each of the pack's single colours (contract
 * 9): the member's pick in linear light.
 */
export const colourUniformDeclarations = (pack: IScenePack): string =>
  (pack.colours ?? [])
    .map((colour) => `uniform vec3 ${uniformNameForColour(colour.id)};\n`)
    .join('');

/** Everything a pack's own controls add to the preamble. */
export const controlDeclarations = (pack: IScenePack): string =>
  `${paramUniformDeclarations(pack)}${paletteUniformDeclarations(pack)}${colourUniformDeclarations(pack)}`;

/** The whole fragment program, with the pack's parameters declared as uniforms. */
export const assembleFragmentSource = (
  pack: IScenePack,
): IAssembledFragment => {
  const head = `${PREAMBLE_HEAD}${controlDeclarations(pack)}${FRACT_ON}`;
  return {
    source: `${head}${pack.source}${FRACT_OFF}${PREAMBLE_TAIL}`,
    sourceLineOffset: head.split('\n').length - 1,
  };
};

/**
 * Every declaration a pack's shader may use, and no `main()`: what a 3D
 * world finishes its picture in (`renderer/graph/world/worldComposite.ts`).
 * Without the version line, which the 3D renderer writes itself.
 */
export const assembleSceneDeclarations = (pack: IScenePack): string =>
  `${PREAMBLE_HEAD.replace(/^#version 300 es\n/, '')}${controlDeclarations(pack)}`;

/**
 * The same with the pack's own `sceneColour`, for a world whose sky is its
 * shader. A world with a colour behind it never calls it, and compiling it
 * anyway linked the whole sky — seconds, for a heavy one — for nothing.
 */
export const assembleSceneFunctions = (pack: IScenePack): string =>
  `${assembleSceneDeclarations(pack)}${withFractAsDefined(pack.source)}`;
