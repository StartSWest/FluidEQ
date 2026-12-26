/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#ifndef FLUIDEQ_KNOB_EQ_H
#define FLUIDEQ_KNOB_EQ_H

#include <stdint.h>
#include "fluideq/settings_compare.h"

#ifdef __cplusplus
extern "C" {
#endif

/**
 * THE KNOB EQ: an equaliser played by ear on round knobs, as a console's
 * is, and the analogue colour it adds (Ivan, 2026-12-11: "an awesome new EQ
 * filter that instead of being parametric it shall use circular knobs ...
 * like 3 knobs per bass, mid, and treble ranges"; "the song needs to be
 * analogic").
 *
 * THREE RANGES, each a gain, a frequency and a focus. At the two ends of
 * the spectrum the gain is shared between a shelf and a bell at the same
 * frequency, and Focus says how: none of it is the whole of the bass or the
 * treble lifted, all of it is a bell round the frequency, and between them
 * the two overlap as a console's do. In the middle Focus is the bell's
 * width, a wide one to a narrow one.
 *
 * Every filter is matched to its analogue prototype
 * (`feq_biquad_coefficients_matched`), so a treble bell is as wide as it is
 * drawn at 44.1 kHz as at 192, instead of pinched against Nyquist the way a
 * cookbook band is: that pinch is most of what makes a digital equaliser's
 * top sound digital.
 *
 * TEXTURE is what the stage adds that was not in the signal: harmonics, in
 * one of five sound textures. Each takes a band of the sound, bends it
 * through a curve of its own, and adds only the difference the bend made, so
 * Texture at none is the input exactly and no texture ever changes the tone
 * of what it was given. They differ in which band is bent and how:
 *
 *   valve       most of the range, a bend that is not the same both ways:
 *               the even harmonics of a triode, which read as warmth
 *   tape        most of the range, the same both ways and soft: the odd
 *               harmonics of tape near its ceiling, which round the peaks
 *   iron        the bass alone, hard: a transformer's core filling
 *   transistor  the middle, a knee instead of a slope: edge
 *   silk        the presence band alone: harmonics an octave over it, air
 *
 * No delay and no oversampling: the bend is integrated between one sample
 * and the next (first-order antiderivative anti-aliasing), which takes the
 * worst of the aliasing a plain curve would fold back, for the cost of a
 * logarithm.
 *
 * A CHANGE NEVER STEPS. The settings before a change play on beside the new
 * ones for 20 ms on an equal-gain raised cosine, each on its own filters,
 * and every filter that is still there keeps its history; a change landing
 * inside a fade keeps fading from the sound before it. Switched on it fades
 * in from the sound as it arrives, and switched off it plays out into it
 * (`dsp-fades.md`).
 */

#define FEQ_KNOB_EQ_RANGES 3
#define FEQ_KNOB_EQ_VOICES 5
#define FEQ_KNOB_EQ_MAX_CHANNELS 8
#define FEQ_KNOB_EQ_MAX_GAIN_DB 12.0
#define FEQ_KNOB_EQ_FADE_MS 20.0

typedef enum FeqKnobEqVoice {
  FEQ_KNOB_EQ_VALVE = 0,
  FEQ_KNOB_EQ_TAPE = 1,
  FEQ_KNOB_EQ_IRON = 2,
  FEQ_KNOB_EQ_TRANSISTOR = 3,
  FEQ_KNOB_EQ_SILK = 4
} FeqKnobEqVoice;

typedef struct FeqKnobEqBand {
  /** -12 to 12 dB. */
  double gain_db;
  /** Hz, inside the range's own sweep (`kSweeps` in `knob_eq.cpp`). */
  double frequency_hz;
  /** 0 to 1: a shelf to a bell at the ends, a wide bell to a narrow one. */
  double focus;
  FEQ_COMPARED(FeqKnobEqBand)
} FeqKnobEqBand;

typedef struct FeqKnobEqSettings {
  int enabled;
  /**
   * Hear only what the stage changes: its output less its input, so a boost
   * and the texture are what they add and a cut is what it takes away. Flat
   * and clean, that is silence. Nothing while the stage is off.
   */
  int isolate;
  /** Bass, mid, treble. */
  FeqKnobEqBand bands[FEQ_KNOB_EQ_RANGES];
  /** 0 to 1: how much of the sound texture is added; 0 adds none. */
  double texture;
  /** A `FeqKnobEqVoice`. */
  int voice;
  FEQ_COMPARED(FeqKnobEqSettings)
} FeqKnobEqSettings;

/** Off, every range flat and no texture: the input exactly. */
void feq_knob_eq_settings_defaults(FeqKnobEqSettings* settings);

typedef struct FeqKnobEq FeqKnobEq;

FeqKnobEq* feq_knob_eq_create(double sample_rate, uint32_t channels);
void feq_knob_eq_destroy(FeqKnobEq* state);
/** Control thread. On a stage that has played, a change fades. */
void feq_knob_eq_configure(FeqKnobEq* state, const FeqKnobEqSettings* settings);
/** The channel Texture leaves alone: a subwoofer's harmonics are not bass. */
void feq_knob_eq_set_lfe(FeqKnobEq* state, int channel);
/** A new passage: every history and any fade dropped. */
void feq_knob_eq_reset(FeqKnobEq* state);
/**
 * A stage built for an edit takes over from the one that was playing: its
 * histories, and where its settings differ, that stage's sound to fade from.
 */
void feq_knob_eq_transfer(FeqKnobEq* into, const FeqKnobEq* from);
/** In place, over planar channels. Real-time safe: arithmetic only. */
void feq_knob_eq_process(FeqKnobEq* state, float* const* channels,
                         uint32_t frames);
/** Whether it changes the sound now: on and not neutral, or still fading. */
int feq_knob_eq_active(const FeqKnobEq* state);

#ifdef __cplusplus
}
#endif

#endif /* FLUIDEQ_KNOB_EQ_H */
