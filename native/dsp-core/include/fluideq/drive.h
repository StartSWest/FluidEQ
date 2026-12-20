/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * SATURATION: the Equaliser's drive, for the whole stage and for each band
 * (Ivan, 2026-12-15: "I want to have a fuzz per band too so I select a band
 * and set its own fuzz and can we improve the fuzz so be a nice drive").
 *
 * One primitive, used two ways. It takes a REGION of the sound — for the
 * stage the body of the mix, 40 Hz to 6 kHz; for a band what that band
 * shapes — pushes it into a curve that is not the same both ways, and gives
 * back only what the curve changed: the region's harmonics and the rounding
 * of its peaks, never the region itself. The caller adds that to the sound,
 * so at none the sound passes exactly, and the stage and every band can each
 * add theirs to the same sound in parallel without one driving the next.
 *
 * Why this and not today's Fuzz (`saturate.h`, measured 2026-12-15 on a
 * -6 dBFS sine and on three finished songs): the Fuzz bends the whole signal
 * through a curve that is almost only second-order, so at 54% it made a
 * second harmonic at -41 dB and next to no third, while every pair of
 * partials in the mix made sum and difference tones of the same order, the
 * cymbals' among them: 2% of what it added landed above 6 kHz, heard as
 * fizz. Here the top of the record is left out of the stage's region, what
 * is made is rolled off above 7.5 kHz, and the curve's asymmetry falls as
 * the dial rises, so the second harmonic leads and the third catches up only
 * at the full turn, the way a valve stage pushed harder does: at 54%, -30 dB
 * added against -38, a fifth as much of it above 6 kHz (0.35%), the
 * loudness within 0.05 LU.
 *
 * Alias-free by construction twice over: the curve is integrated between
 * samples (first-order antiderivative anti-aliasing) and the caller runs it
 * inside the EQ's 4x round trip at 44.1 and 48 kHz. Inside 4x a band driven
 * hard at 9 kHz folds back under -96 dB; at the base rate it was -39.
 *
 * Level-matched: the region's level after the curve is held to its level
 * before it, over 400 ms, so turning the dial never makes the sound louder
 * and louder can never read as better.
 */
#ifndef FLUIDEQ_DRIVE_H
#define FLUIDEQ_DRIVE_H

#include <stdint.h>

#include "fluideq/biquad.h"

#ifdef __cplusplus
extern "C" {
#endif

/**
 * Everything one drive needs, worked out on the control thread from an
 * amount and, for a band, its shape. Plain values: a set is copied into the
 * EQ's published coefficients and read by the audio thread as it stands.
 */
typedef struct FeqDriveSet {
  /** How much of what the curve made is added: 0 is a drive switched off. */
  double mix;
  /** How hard the region is pushed into the curve; 1 is full scale at 1. */
  double push;
  /** The curve's offset, and what the curve and its integral need of it. */
  double bias;
  double tanh_bias;
  double ln_cosh_bias;
  double unslope;
  /** The region: one filter, or two in a row where `has_region_b`. */
  FeqBiquadCoefficients region_a;
  FeqBiquadCoefficients region_b;
  int has_region_b;
  /** A band is lifted toward a working level before the curve. */
  int adapt;
  /** One-pole steps at the rate the set was built for. */
  double smooth_step;
  double dc_pole;
  double follow_step;
  double adapt_rise_step;
  double adapt_fall_step;
  double glide_step;
} FeqDriveSet;

/** One channel's memory through one drive. All zero is at rest. */
typedef struct FeqDrivePath {
  FeqBiquadState region_a;
  FeqBiquadState region_b;
  /** The region's last sample, pushed, the curve's integral there. */
  double pushed;
  double area;
  double region;
  double smooth;
  double dc_in;
  double dc_out;
  /** The region's power before and after the curve, and before the lift. */
  double power_in;
  double power_out;
  double power_region;
  /** The mix as heard, gliding to the set's. */
  double mix_now;
  /**
   * The last set that drove this path, which a dial taken to none glides
   * out on: the curve keeps running while its share fades, rather than the
   * harmonics stopping on whatever sample they had reached.
   */
  FeqDriveSet last;
} FeqDrivePath;

/** A drive that adds nothing. */
void feq_drive_set_off(FeqDriveSet* set);

/** The whole stage's drive at `amount` (0 to 1), built for `sample_rate`. */
void feq_drive_set_stage(FeqDriveSet* set, double amount, double sample_rate);

/**
 * A band's own drive at `amount`, its region the band's: a band-pass at a
 * bell's, notch's or band-pass's frequency and width, a low-pass at a low
 * shelf's or low-pass's corner, a high-pass at a high shelf's or high-pass's.
 */
void feq_drive_set_band(FeqDriveSet* set,
                        double amount,
                        FeqFilterType type,
                        double frequency,
                        double quality,
                        double sample_rate);

/**
 * A path handed to a set it was not made by: where the region last stood is
 * the sound's and is kept, how far that pushes the curve and the curve's
 * integral there are the set's own. Call it whenever the set a path runs on
 * changes; a set at none is the one the path glides out on, and keeps the
 * last that drove it.
 */
void feq_drive_seat(const FeqDriveSet* set, FeqDrivePath* path);

/**
 * What the drive adds to the sound at this sample: the curve's work on the
 * region, level-matched, its top rolled off, no DC. Add it to `input`.
 */
double feq_drive_added(const FeqDriveSet* set, FeqDrivePath* path,
                       double input);

/** Whether it adds anything now: asked to, or still gliding out. */
int feq_drive_audible(const FeqDriveSet* set, const FeqDrivePath* path);

/**
 * How hard `amount` pushes the region, in dB: -40 at the first notch to +6
 * at the full turn, along the square root of the dial so that every step of
 * it adds about as much as the one before (`drive.cpp`).
 */
double feq_drive_push_db(double amount);

#ifdef __cplusplus
}
#endif

#endif /* FLUIDEQ_DRIVE_H */
