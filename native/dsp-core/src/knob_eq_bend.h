/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ's sound textures (`knob_eq.cpp`): the five voices, the curve
 * each bends its band by, and that curve's integral, which is what lets the
 * stage read the curve's mean between two samples instead of its value at
 * one, with no oversampling.
 */

#ifndef FLUIDEQ_KNOB_EQ_BEND_H
#define FLUIDEQ_KNOB_EQ_BEND_H

#include <cmath>

#include "fluideq/knob_eq.h"

namespace feq_knob_eq {

constexpr double kLn2 = 0.69314718055994530942;

/** How a sound texture bends what it is given. */
enum class Bend {
  /** tanh off its centre: not the same both ways, so even harmonics. */
  kTriode,
  /** tanh about its centre: odd harmonics, arriving gently. */
  kTape,
  /** Straight, then a cubic knee into a ceiling: odd harmonics with edge. */
  kKnee
};

struct Voice {
  /** The band that is bent: above this, */
  double foot_hz;
  /** and under this. */
  double top_hz;
  /** How hard the band is pushed into the curve; 1 is full scale at 1. */
  double drive;
  /** How far off its centre a triode stands. */
  double bias;
  Bend bend;
  /**
   * How much of what the bend made one turn of Texture adds, so that the
   * same turn is heard about as much in every voice.
   */
  double reach;
};

/**
 * The five, in the order of `FeqKnobEqVoice`. Chosen for what each is meant
 * to be heard as, not measured against any unit: at Texture's full turn a
 * -12 dBFS tone carries its strongest harmonic some 30 dB under it. They are
 * the maintainer's to listen to and change.
 *
 * Reach (Ivan, 2026-12-13, after listening: "Sí, todo"). Measured on three
 * finished songs at Texture 0.3, Valve, Tape and Iron each added about
 * -31 dB of sound against the music. Transistor added -40 dB, and Silk -42 dB
 * even counted only above 10 kHz, where its air lands: at any amount a
 * tuning uses, Silk was not heard. Raising Silk's drive from 2 to 8 gained
 * only 7 dB, because the band it bends is quiet in music, so the two are
 * given more of what they make instead: Silk 0.3 now adds what 1.0 did, and
 * Transistor about 8.6 dB more. The sound chat's genre amounts
 * (`soundTexture.ts`) are written for these.
 */
constexpr Voice kVoices[FEQ_KNOB_EQ_VOICES] = {
    {40.0, 9000.0, 1.4, 0.35, Bend::kTriode, 1.0},
    {30.0, 12000.0, 1.8, 0.0, Bend::kTape, 1.0},
    {20.0, 250.0, 2.5, 0.15, Bend::kTriode, 1.0},
    {150.0, 8000.0, 1.6, 0.0, Bend::kKnee, 2.7},
    {2500.0, 7000.0, 2.0, 0.5, Bend::kTriode, 3.33},
};

/** ln(cosh(x)), which cosh itself overflows on long before the result does. */
inline double ln_cosh(double x) {
  const double size = std::fabs(x);
  return size - kLn2 + std::log1p(std::exp(-2.0 * size));
}

/** A voice's curve, with what it needs worked out once. */
struct Curve {
  Bend bend = Bend::kTape;
  double bias = 0.0;
  double tanh_bias = 0.0;
  /** The triode's integral at rest, taken off so that it starts from none. */
  double ln_cosh_bias = 0.0;
  /**
   * One over the curve's slope at rest, so that every curve passes a small
   * sound unchanged: what is added is then the bend's harmonics and none of
   * the band itself.
   */
  double unslope = 1.0;
};

inline Curve curve_of(const Voice& voice) {
  Curve curve{};
  curve.bend = voice.bend;
  curve.bias = voice.bias;
  curve.tanh_bias = std::tanh(voice.bias);
  curve.ln_cosh_bias = ln_cosh(voice.bias);
  curve.unslope = 1.0 / (1.0 - curve.tanh_bias * curve.tanh_bias);
  return curve;
}

inline double bent(const Curve& curve, double pushed) {
  switch (curve.bend) {
    case Bend::kTriode:
      return (std::tanh(pushed + curve.bias) - curve.tanh_bias) *
             curve.unslope;
    case Bend::kTape:
      return std::tanh(pushed);
    case Bend::kKnee: {
      const double size = std::fabs(pushed);
      if (size >= 1.0) {
        return pushed > 0.0 ? 2.0 / 3.0 : -2.0 / 3.0;
      }
      return pushed - pushed * pushed * pushed / 3.0;
    }
  }
  return pushed;
}

/**
 * The integral of `bent`, from rest: none at rest for every curve, so a
 * channel's memory that was never played, or was reset, is already where
 * each of them starts. A triode's that began anywhere else was a click on
 * the first sample of every song.
 */
inline double area_under(const Curve& curve, double pushed) {
  switch (curve.bend) {
    case Bend::kTriode:
      return (ln_cosh(pushed + curve.bias) - curve.ln_cosh_bias -
              pushed * curve.tanh_bias) *
             curve.unslope;
    case Bend::kTape:
      return ln_cosh(pushed);
    case Bend::kKnee: {
      const double size = std::fabs(pushed);
      if (size >= 1.0) {
        return 2.0 / 3.0 * size - 0.25;
      }
      const double square = pushed * pushed;
      return square / 2.0 - square * square / 12.0;
    }
  }
  return 0.0;
}

}  // namespace feq_knob_eq

#endif  // FLUIDEQ_KNOB_EQ_BEND_H
