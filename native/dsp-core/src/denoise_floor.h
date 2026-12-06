/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The hiss stage's floor: the live tracker, and the shape every floor is held
 * to.
 *
 * Measured against a known hiss under a clean master (white at -50 dBFS, and
 * a -3 dB/octave one at -64), the floor is the whole of how well the stage
 * works. Handed the hiss's true spectrum, the stage took 17-20 dB of it out of
 * the gaps and left the music within 0.1 dB, with no musical noise; handed
 * its own estimates, it took the music down 1-5 dB, because both estimates
 * read the quietest thing a band does over some time, and in a dense master
 * that is still the music: the live floor sat 10 to 32 dB over the hiss, the
 * scanned one 5 to 30.
 */
#ifndef FLUIDEQ_DENOISE_FLOOR_H
#define FLUIDEQ_DENOISE_FLOOR_H

#include <array>
#include <cstdint>
#include <vector>

/**
 * The live floor's two look-backs.
 *
 * The short one is twelve subwindows over a second and a half, which is what
 * lets the floor follow a quieter source within a second. The long one keeps
 * twelve of those whole look-backs, eighteen seconds, which is what music
 * needs: a held chord, a pad or a reverb tail outlasts a second and a half,
 * and the short minimum then reads the chord as the floor and takes it down
 * — 1.6 to 4.9 dB off the loud passages of the reference master at full
 * strength. With the long tier the same passages lose 0.2 to 1.6 dB and the
 * floor sits 4-12 dB nearer the hiss. A floor that rises takes the long
 * look-back to follow; a falling one is followed at once, so the slow
 * direction is the one that removes less.
 */
constexpr double kDenoiseFloorShortSeconds = 1.5;
constexpr uint32_t kDenoiseFloorSubwindows = 12;
constexpr uint32_t kDenoiseFloorLongSlots = 12;

/**
 * A frame quieter than this is not evidence of a floor: -110 dBFS, under the
 * dither of a 16-bit master (about -101). A paused player sends digital
 * silence, and a minimum that took it as the floor removed nothing from the
 * next song for as long as its look-back held the silence — eighteen seconds
 * now, a second and a half before.
 */
constexpr double kDenoiseFloorSilentDbfs = -110.0;

/**
 * A stretch with nothing in it but the noise: what lets the floor's own shape
 * through the shape limit below.
 *
 * Summed over every bin from 500 Hz up, noise is steady to a tenth of a
 * decibel from frame to frame and sits on the sum of its own floor, because
 * a thousand bins average out each other's scatter. Music mostly does
 * neither: even at its quietest, the bins of a frame are not all at their
 * quietest at once, and its level moves. A held chord can do both, which is
 * why a gap's noise is read in bands (`kDenoiseFloorGapBandOctaves`). Half a
 * second steady within a decibel, and within 3 dB of the floor, is a gap —
 * the lead-in of a record, a pause in speech — and the noise's shape is read
 * from it. Read nowhere else: the limit then holds, which is what a dense
 * master needs. A quarter of a second let the fading notes that open the
 * clean reference master pass as gaps three times in four seconds; half a
 * second, once, in a pause at -45 dBFS, and its passages lose nothing
 * between 200 Hz and 3 kHz. The record's own gaps are long: every one of them
 * is still read.
 */
constexpr double kDenoiseFloorSteadySeconds = 0.5;
/** Frames the steadiness is judged over, at most: 0.5 s at 281 fps. */
constexpr uint32_t kDenoiseFloorSteadyFramesMax = 160;
constexpr double kDenoiseFloorSteadyHz = 500.0;

/**
 * A gap's noise is read across frequency as well as in time: in bands a third
 * of an octave wide and never under eight bins, each band's level the 25th
 * percentile of its bins, drawn between the band centres.
 *
 * A level steady for half a second and on its own floor is not only a pause.
 * A held chord in the low mids, twelve partials each swelling by 4 dB at its
 * own rate, passed both tests every two to four seconds, and with each bin
 * read as the noise the limit rose to the chord and took 24 dB out of it.
 * A partial fills a few bins of a band and leaves the rest at the noise, so
 * the band's low percentile is the noise between the partials (and see
 * `kDenoiseFloorGapRoughness`). A noise fills every bin, and its band reads
 * at its level once the percentile's own offset is put back: the 25th
 * percentile of the stage's smoothed periodogram of white noise sits 1.6 dB
 * under the noise (1.57 at 48 kHz, 1.64 at 44.1, 1.57 at 192 with its
 * window). Left under, the limit held the floor short in every gap and the
 * bins that cleared it a frame at a time were musical noise: the brown lead
 * scored +0.51, against +0.24 with the offset put back and +0.28 with each
 * bin read alone. Each bin alone, but held within 6 dB of its band, let the
 * chord lose 5.2 dB.
 */
constexpr double kDenoiseFloorGapBandOctaves = 1.0 / 3.0;
constexpr uint32_t kDenoiseFloorGapBandBins = 8;
constexpr double kDenoiseFloorGapPercentile = 0.25;
constexpr double kDenoiseFloorGapPercentileDb = 1.6;

/**
 * And only from a band that flickers like noise.
 *
 * Partials packed closer than the window resolves fill every bin of a band,
 * and its low percentile is then the chord: twelve in two octaves, at 23 Hz a
 * bin, still lost 2.0 dB of their low end to bands read as noise. What tells
 * them apart is time. A bin of noise is a new random draw every frame — its
 * raw power stands a mean 0.64 of the smoothed power away from it — while a
 * held tone barely moves: 0.013 at most, and less the louder it is. A band
 * whose bins average under 0.4, over the gap's quarter second, is music, and
 * takes the noise's level drawn between the bands either side that read as
 * noise. The chord then loses nothing at any sensitivity the presets use
 * (under 0.05 dB), and noise reads as before: the brown lead is lifted the
 * same 12.8 dB in its low mids.
 */
constexpr double kDenoiseFloorGapRoughness = 0.4;

/** Everything the tracker measures in time, derived from the hop. */
struct DenoiseFloorTiming {
  uint32_t subwindow_frames = 1;
  /** Frames the smoother runs before its minimum is read; see the tracker. */
  uint32_t settle_frames = 0;
  /** Frames a gap has to hold steady; see `kDenoiseFloorSteadySeconds`. */
  uint32_t steady_frames = 1;
  /** Frames a gap's shape is trusted for after the gap: both tiers. */
  uint32_t confirmed_frames = 1;
  double frames_per_second = 0.0;
  double power_approach = 1.0;
  double floor_glide = 1.0;
  double gap_glide = 1.0;
};

DenoiseFloorTiming denoise_floor_timing(double sample_rate, uint32_t hop);

/**
 * Minimum statistics (Martin, 2001) over two tiers of subwindows.
 *
 * The quietest thing a bin does is its noise, because music stops and noise
 * does not. The periodogram is smoothed in time first: a raw bin is
 * exponentially distributed, so its minimum lands 10-15 dB under its mean
 * while a steady tone's minimum is its level, which removed a 1 kHz tone by
 * the full 30 dB and left noise within a decibel. Smoothed, the noise's
 * minimum sits a known distance under its mean, `denoise_floor_bias_db`.
 *
 * Subwindows rather than one running minimum: each closes into a history and
 * the oldest retires, so the estimate refreshes every subwindow and can rise
 * as well as fall. A single block minimum only fell until its block ended and
 * then snapped, which was heard as sticky.
 */
struct DenoiseFloorTracker {
  std::vector<double> smoothed_power;
  /** The subwindow still filling. */
  std::vector<double> subwindow_minimum;
  /** The closed short subwindows, bin-major, and their minimum. */
  std::vector<double> subwindow_history;
  std::vector<double> history_minimum;
  /**
   * The long tier: each slot is one whole short look-back's minimum, stored
   * as it wraps. Float, because a relative error of 1e-7 in a power is
   * nothing a decibel can show, and it halves the tier: 393 KB per channel
   * at 384 kHz, where the window is 16384.
   */
  std::vector<float> long_history;
  std::vector<float> long_minimum;
  /** The published floor, a bin power in dB, glided toward the estimate. */
  std::vector<double> adaptive_db;
  /**
   * The same floor as a bin power, zero where it is silence: converted once
   * where it is glided, for the gap test and the stage. Each read converted it
   * again, a thousand powers of ten a frame twice over.
   */
  std::vector<double> adaptive_power;
  /**
   * The noise's level at each bin, read in bands from the gaps (see
   * `kDenoiseFloorSteadySeconds`), and whether a gap is recent enough for
   * them to stand: one look-back of both tiers since the last.
   */
  std::vector<double> gap_power;
  /** A band's bins, sorted to their percentile; and each band's level, dB. */
  std::vector<double> gap_sort;
  std::vector<double> gap_band_db;
  /** Each band's flicker (`kDenoiseFloorGapRoughness`), averaged. */
  std::vector<double> gap_rough;
  bool gap_known = false;
  uint32_t gap_age = 0;
  /** The broadband level of the latest frames, in dB, as a ring. */
  std::array<double, kDenoiseFloorSteadyFramesMax> level_db{};
  uint32_t level_slot = 0;
  uint32_t level_count = 0;
  uint32_t subwindow_age = 0;
  uint32_t subwindow_slot = 0;
  uint32_t long_slot = 0;
  /**
   * Usable frames since a reset, up to `settle_frames`.
   *
   * The smoother is seeded with the first frame it is handed, and one raw
   * frame is an exponential draw: a bin seeded 10 dB low stayed the minimum
   * for the whole look-back. Its minimum is read only once the smoother has
   * run three of its time constants, when a seed's error is down to 5%.
   */
  uint32_t warmup = 0;
  /** Frames the minimum spans, up to both tiers: what sets the bias. */
  uint32_t covered = 0;
  bool primed = false;
  /** Whether a first subwindow has closed; until then nothing is published. */
  bool floor_ready = false;
};

void denoise_floor_prepare(DenoiseFloorTracker& tracker, uint32_t bins);
void denoise_floor_reset(DenoiseFloorTracker& tracker);

struct DenoiseFloorShape;

/**
 * One frame. `power` is the frame's periodogram; `usable` is false while the
 * analysis window still holds the zeros a reset left in it, and for a frame of
 * digital silence, and such a frame moves nothing.
 */
void denoise_floor_track(DenoiseFloorTracker& tracker,
                         const double* power,
                         uint32_t bins,
                         bool usable,
                         const DenoiseFloorTiming& timing,
                         const DenoiseFloorShape& shape);

/**
 * How far the minimum of the smoothed periodogram of stationary noise sits
 * under the noise's mean, for a minimum taken over `seconds`.
 */
double denoise_floor_bias_db(double seconds);

/**
 * The shape every floor is held to: no steeper than pink noise going down in
 * frequency from its quietest point between 1.5 and 8 kHz.
 *
 * Hiss is broadband and smooth. Tape and electronic hiss are white, a
 * record's surface noise near pink; nothing that is hiss rises faster than
 * 3 dB an octave toward the bass. A floor that does is the music, whose
 * energy climbs 30 dB from the presence region to the low mids, and a floor
 * read off it took the low mids down by 7-21 dB on the reference song. Held to
 * this shape, the same master's low mids lost nothing and its known hiss came
 * out as before. Above the anchor the floor is left alone; the bass below
 * 500 Hz is tapered off by `hiss_weight` anyway.
 *
 * A noise that is steeper — a room's rumble, brown at 6 dB an octave — is
 * read off a gap instead (`kDenoiseFloorSteadySeconds`), and the limit gives
 * way to it: held to 3 dB an octave alone, such a noise under the same master
 * lost 0.5 dB of its 200 Hz-1 kHz part where it could lose 13, and the
 * remains warbled. No limit at all costs the music: 8.5 dB of the low mids'
 * SNR in the loud passages, against 1 with it.
 */
constexpr double kDenoiseFloorShapeSlopeDb = 3.0;
constexpr uint32_t kDenoiseFloorAnchorBands = 10;
/** The first and last anchor band centres. */
constexpr double kDenoiseFloorAnchorLowestHz = 1500.0;
constexpr double kDenoiseFloorAnchorHighestHz = 8000.0;

struct DenoiseFloorShape {
  /** Quarter-octave bands from 1.5 kHz up to 8 kHz: bins and centres. */
  std::array<uint32_t, kDenoiseFloorAnchorBands> first{};
  std::array<uint32_t, kDenoiseFloorAnchorBands> last{};
  std::array<double, kDenoiseFloorAnchorBands> hz{};
  uint32_t bands = 0;
  /** log2 of each bin's frequency in hertz; bin 0 holds the lowest bin's. */
  std::vector<double> octave;
  /**
   * The slope's part of the limit at each bin as a power,
   * 10^(-slope * octave / 10), so the limit is a product per bin rather than a
   * power of ten (`denoise_floor_cap_power`).
   */
  std::vector<double> slope_power;
  /** The first bin a gap is judged from: `kDenoiseFloorSteadyHz`. */
  uint32_t steady_first = 1;
  /**
   * The bands a gap's noise is read in (`kDenoiseFloorGapBandOctaves`), up to
   * the highest anchor band, above which no floor is limited: band `b` is
   * bins `gap_first[b]` to `gap_first[b + 1]`, centred at `gap_centre[b]`
   * (log2 Hz).
   */
  std::vector<uint32_t> gap_first;
  std::vector<double> gap_centre;
  uint32_t gap_bands = 0;
};

void denoise_floor_shape_prepare(DenoiseFloorShape& shape,
                                 double sample_rate,
                                 uint32_t window);

/**
 * The anchor from the anchor bands' levels, in band order: the quietest,
 * scanning up and stopping before a band 20 dB under the one below it — an
 * encoder's low-pass, which would otherwise anchor every floor at nothing.
 * False with no band.
 */
bool denoise_floor_anchor(const DenoiseFloorShape& shape,
                          const double* band_db,
                          double& anchor_db,
                          double& anchor_octave);

/** The highest a floor may sit at `bin`; no limit above the anchor. */
double denoise_floor_cap_db(const DenoiseFloorShape& shape,
                            uint32_t bin,
                            double anchor_db,
                            double anchor_octave);

/**
 * The same limit as a bin power, for every frame: `anchor_scale` is
 * `denoise_floor_anchor_scale` of the anchor, taken once a frame.
 */
double denoise_floor_anchor_scale(double anchor_db, double anchor_octave);
double denoise_floor_cap_power(const DenoiseFloorShape& shape,
                               uint32_t bin,
                               double anchor_scale,
                               double anchor_octave);

/**
 * The gap reader (`denoise_floor_gap.cpp`): whether this frame is part of a
 * gap (`kDenoiseFloorSteadySeconds`), and if so the noise's level read in
 * bands into `gap_power`; and the bands it reads in.
 */
void denoise_floor_read_gap(DenoiseFloorTracker& tracker,
                            const double* power,
                            uint32_t bins,
                            const DenoiseFloorTiming& timing,
                            const DenoiseFloorShape& shape);
void denoise_floor_gap_bands_prepare(DenoiseFloorShape& shape,
                                     uint32_t bins,
                                     double bin_hz);

/**
 * The limit at `bin` as a bin power, `cap_power`, lifted to the noise a
 * recent gap measured there.
 */
double denoise_floor_limit_power(const DenoiseFloorTracker& tracker,
                                 uint32_t bin,
                                 double cap_power);

#endif /* FLUIDEQ_DENOISE_FLOOR_H */
