/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The whole signal path, in the order the panels are stacked.
 *
 * Ported from `dspProcessor.worklet.ts`, which is one node rather than eleven
 * for a reason worth restating here: a crossover built out of separate filter
 * nodes puts each band on its own path through a graph, and any difference in
 * node latency between those paths misaligns the bands by samples when they
 * are summed. One path cannot have that class of bug.
 *
 * Every stage this calls already has its own parity fixtures. What those
 * cannot see is orchestration — a stage in the wrong order, a mid/side encode
 * wrapping the wrong span, a smoothing ramp that starts a block late — so the
 * chain is held to the final worklet output in the frozen parity corpus.
 *
 * Settings are a resolved struct rather than the sparse parameter table. The
 * table addresses one control for a drag; a snapshot is the whole chain, and
 * arrays of bands do not survive a flat list of scalars without inventing an
 * indexing scheme that both sides would then have to agree about forever.
 */
#ifndef FLUIDEQ_CHAIN_H
#define FLUIDEQ_CHAIN_H

#include <stdint.h>

#include "fluideq/biquad.h"
#include "fluideq/compander.h"
#include "fluideq/crossfade.h"
#include "fluideq/deesser.h"
#include "fluideq/denoise.h"
#include "fluideq/dialogue.h"
#include "fluideq/eq.h"
#include "fluideq/exciter_oversample.h"
#include "fluideq/footsteps.h"
#include "fluideq/meters.h"
#include "fluideq/knob_eq.h"
#include "fluideq/reverb.h"
#include "fluideq/voice.h"
#include "fluideq/live_normalizer.h"
#include "fluideq/room.h"
#include "fluideq/settings_compare.h"

#ifdef __cplusplus
extern "C" {
#endif

/** Matches `EQ_MAX_BAND_COUNT` in chain.ts. */
#define FEQ_CHAIN_MAX_EQ_BANDS 64
#define FEQ_CHAIN_EXCITER_BANDS 3
/**
 * The stereo pair: the two channels the width, bass and mid/side stages work
 * on, and the pair a Library track has.
 */
#define FEQ_CHAIN_CHANNELS 2
/**
 * How many channels one chain can carry — 7.1, which is what Windows hands a
 * system-wide effect on an output configured that way.
 *
 * Every channel gets the EQ, the exciter, the restoration's alignment and
 * every level stage, and the level stages make ONE decision for all of them:
 * the maximizer and the headroom each
 * listen across every channel and apply the same gain to each, so a surround
 * mix never pumps out of balance. The stages that are stereo by nature —
 * width, both bass stages, mid/side — work on the front pair and leave the
 * rest alone, and the rest are delayed to stay in step with it. A channel
 * count of one or two is bit-for-bit what it was.
 */
#define FEQ_CHAIN_MAX_CHANNELS 8

/** `EQ_STEREO_MODES`, and the exciter's selector shares it. */
typedef enum FeqStereoMode {
  FEQ_STEREO_STEREO = 0,
  FEQ_STEREO_MID = 1,
  FEQ_STEREO_SIDE = 2
} FeqStereoMode;

/** `EQ_PHASE_MODES`. */
typedef enum FeqPhaseMode {
  FEQ_PHASE_MINIMUM = 0,
  FEQ_PHASE_LINEAR = 1
} FeqPhaseMode;

typedef struct FeqChainEqBand {
  int enabled;
  int dynamic;
  FeqFilterType type;
  double frequency;
  double gain_db;
  double quality;
  double threshold_db;
  /**
   * The one ear the band plays on: 0 both, 1 left, 2 right (Ivan,
   * 2026-10-13, "EQ per ear"). Carried in the band's switch word on the
   * wire — 1 both, 2 left, 3 right — so an engine before it reads any of
   * them as on and plays the band on both ears. Heard only on a stereo
   * arrangement of two channels or more, where the left is the first
   * channel and the right the second; in Mid or Sides, and on a mono
   * stream, every band is on both (`chain_band_ear`).
   */
  int ear;
  /**
   * The band's own Saturation, 0 to 1 (`drive.h`): what it shapes, driven
   * alone, in parallel with the stage's (Ivan, 2026-12-15). On the wire in a
   * tagged trailer of its own (`FEQ_CHAIN_BAND_DRIVE_TAG`), written only
   * while a band has some, so no band's offset moves; 0 on any line
   * without it.
   */
  double drive;
  FEQ_COMPARED(FeqChainEqBand)
} FeqChainEqBand;

typedef struct FeqChainExciterBand {
  int enabled;
  double freq_hz;
  double range;
  double drive;
  double mix;
  double texture;
  FEQ_COMPARED(FeqChainExciterBand)
} FeqChainExciterBand;

typedef struct FeqChainExciterSettings {
  int enabled;
  int isolate;
  FeqStereoMode stereo;
  int align_enabled;
  double align_amount;
  int organic_enabled;
  double organic_amount;
  double organic_focus_hz;
  double organic_range;
  FeqChainExciterBand bands[FEQ_CHAIN_EXCITER_BANDS];
  /**
   * `FeqExciterOversampling`, the listener's: Standard (0) unless a signed
   * line says otherwise, in the word after the De-esser's signature pair.
   */
  int oversampling;
  FEQ_COMPARED(FeqChainExciterSettings)
} FeqChainExciterSettings;

/**
 * How many of a preset's curve bands the rack can limit through: the
 * fifteen of a genre curve twice over (an EQ played in double mode repeats
 * every band), with room to spare.
 */
#define FEQ_CHAIN_MAX_TONE_BANDS 48

/** A band of the curve after the rack: `FEQ_FILTER_PK`, `LSC` or `HSC`. */
typedef struct FeqChainToneBand {
  FeqFilterType type;
  double frequency;
  double gain_db;
  double quality;
  FEQ_COMPARED(FeqChainToneBand)
} FeqChainToneBand;

/**
 * The preset's curve, which the Maximizer and the Master limit through.
 *
 * A preset's tone plays after the rack, as a layer of the main EQ, and an EQ
 * after a limiter puts back peaks the limiter took off: its bass bells turn
 * the phase of a limited master's bottom against its top, and the sum of the
 * two climbed 3-5 dB over the ceiling on loud records. Told the curve, the
 * rack plays it in front of the Maximizer, limits, and takes it off again
 * with its exact inverse behind the Master, so when the layer then plays,
 * the preset lands on the ceiling rather than over it. A new curve glides in
 * over 20 ms, the old one out (`chain_tone.cpp`). Bells and shelves, which
 * have an inverse; `matched` builds them as the engine builds the layer
 * (`feq_biquad_coefficients_matched`), since a copy designed differently
 * would not cancel.
 */
typedef struct FeqChainToneSettings {
  uint32_t band_count;
  int matched;
  FeqChainToneBand bands[FEQ_CHAIN_MAX_TONE_BANDS];
  FEQ_COMPARED(FeqChainToneSettings)
} FeqChainToneSettings;

typedef struct FeqChainEqSettings {
  int enabled;
  int isolate;
  FeqEqModel model;
  double model_amount;
  FeqEqEngine engine;
  FeqPhaseMode phase;
  FeqStereoMode stereo;
  double mono_below_hz;
  /** 1, 2 or 4. Structural: changing it rebuilds the oversampler's views. */
  uint32_t oversample;
  double subsonic_hz;
  /**
   * The stage's Saturation, 0 to 1 (`drive.h`): the body of the mix driven
   * and level-matched. Named for the Fuzz it was until engine 1.37, whose
   * wire word it keeps: an older engine plays the Fuzz from it.
   */
  double fuzz_amount;
  /**
   * The Treble choice: non-zero builds the bands analog-matched (Precise),
   * zero keeps the cookbook (Classic) — `feq_biquad_coefficients_designed`,
   * for the cascade, the oversampled cascade, the dynamic bands and the
   * linear-phase kernel alike, so the four agree.
   *
   * Carried in the Room's retired headphone slot rather than in a new
   * scalar (see `room` below): every engine before 1.16 decodes that slot
   * and reads nothing from it, so it keeps the cookbook whatever the app
   * asks, as it always did, and no layout moves. Zero in the defaults, so a
   * chain built without the app's settings — every test, and the parity
   * fixtures frozen from the cookbook — keeps what it had; the app sends
   * Precise unless told otherwise.
   */
  int matched;
  uint32_t band_count;
  FeqChainEqBand bands[FEQ_CHAIN_MAX_EQ_BANDS];
  FEQ_COMPARED(FeqChainEqSettings)
} FeqChainEqSettings;

typedef struct FeqChainSettings {
  int enabled;
  FeqNormalizerSettings normalizer;
  /**
   * Restoration, below the input gain and above every creative stage.
   *
   * Below the input gain because that gain comes from a cached whole-file true
   * peak: changing the waveform above it makes the measurement describe a
   * signal that no longer exists and the ceiling stops holding silently.
   */
  FeqDenoiseSettings denoise;
  /**
   * The De-esser, after the restoration and before the Exciter (`deesser.h`).
   *
   * On the wire in the multiband compressor's retired words, after their
   * first: every engine since the compressor went reads those words and
   * nothing from them, so an older engine plays a rack that asks for the
   * De-esser exactly as it played it before — without it, and without
   * refusing the line. The first word stays the compressor's switch, written
   * 0, so the engines from before it went keep their compressor off too.
   */
  FeqDeEsserSettings deesser;
  FeqChainExciterSettings exciter;
  FeqChainEqSettings eq;
  /**
   * Footsteps, after the EQ and before Bass Punch (`footsteps.h`).
   *
   * On the wire in a tagged trailer of its own (`FEQ_CHAIN_FOOTSTEPS_TAG`),
   * written only while the stage is on: every rack without it is the line it
   * always was, and the app leaves the trailer off for an engine older than
   * the stage, which would refuse a line longer than it knows.
   */
  FeqFootstepsSettings footsteps;
  /**
   * Dynamics, the upward and downward compressor, just before the Maximizer
   * (`compander.h`): what it lifts too far the Maximizer still catches. On
   * the wire in a tagged trailer of its own (`FEQ_CHAIN_DYNAMICS_TAG`),
   * written only while the stage is on, as Footsteps' is.
   */
  FeqCompanderSettings compander;
  /**
   * Voice, for a microphone (`voice.h`): low cut, proximity shelf and pop
   * guard in front of the restoration, the gate behind it. On the wire in a
   * tagged trailer of its own (`FEQ_CHAIN_VOICE_TAG`), written only while
   * the stage is on, as Dynamics' is.
   */
  FeqVoiceSettings voice;
  /**
   * Reverb, for a microphone (`reverb.h`): wet only, after Dynamics and
   * before the Maximizer. On the wire in a tagged trailer of its own
   * (`FEQ_CHAIN_REVERB_TAG`), written only while the stage is on.
   */
  FeqReverbSettings reverb;
  /**
   * The knob EQ (`knob_eq.h`), right after the Equaliser. On the wire in a
   * tagged trailer of its own (`FEQ_CHAIN_KNOB_EQ_TAG`), written only while
   * the stage is on.
   */
  FeqKnobEqSettings knob_eq;
  /**
   * Dialogue (`dialogue.h`), after the De-esser and before the Exciter: a
   * film's voices held over its blasts. On the wire in a tagged trailer of
   * its own (`FEQ_CHAIN_DIALOGUE_TAG`), written only while the stage is on.
   */
  FeqDialogueSettings dialogue;
  /**
   * Stereo width per band. Touches the side signal only, so the mono sum is
   * unchanged at every setting — `dimension_test.cpp` asserts that as equality.
   */
  struct FeqChainDimensionSettings {
    int enabled;
    double low_width;
    double mid_width;
    double high_width;
    double low_hz;
    double high_hz;
    double decorrelation;
    FEQ_COMPARED(FeqChainDimensionSettings)
  } dimension;
  /**
   * The Room: every channel a speaker around the head, rendered on the
   * front pair (`room.h`). The head itself is not a setting — the host hands
   * it over with `feq_chain_set_room_head` — and `head` names which of the
   * shipped ones the app wrote, so the engine can scale the interaural delay
   * to it. `preset` is the app's, carried here so the whole rack is one
   * line on the wire.
   *
   * The slot after `head` is not the Room's any more. It was the Room's
   * "Correct the headphones" switch, decoded from the day it shipped and
   * read by nothing — never copied into `FeqRoomSettings` below, so moving
   * it never changed a sample — until the app took the control off the
   * Room's page on 2026-09-20. Since 1.16 it carries the EQ's Treble
   * choice (`eq.matched`); the slot stays where it is because every scalar
   * after it is found by position.
   */
  struct FeqChainRoomSettings {
    int enabled;
    int preset;
    double size_m;
    double walls;
    double distance_m;
    double centre_db;
    double sub_db;
    int head;
    /* Versioned Room rendering; absent wire trailer means legacy defaults. */
    int renderer_version;
    double early_reflection_db;
    double ambience_mix;
    double ambience_decay_s;
    double ambience_damping_hz;
    int preserve_position;
    int compare_original;
    int source_already_spatial;
    double angle_deg[FEQ_ROOM_SPEAKERS];
    double level_db[FEQ_ROOM_SPEAKERS];
    /* Bass management and its crossover — see `FeqRoomSettings`. */
    int bass_management;
    double crossover_hz;
    /* The music upmix and its amount — see `FeqRoomSettings`. */
    int music_upmix;
    double upmix_amount;
    /* Each speaker's own distance (0: the ring) and mutes, the sub last:
     * `FEQ_ROOM_MUTED`, `FEQ_ROOM_HUSHED` or both — see `FeqRoomSettings`. */
    double speaker_distance_m[FEQ_ROOM_SPEAKERS];
    int mute[FEQ_ROOM_SPEAKERS + 1];
    FEQ_COMPARED(FeqChainRoomSettings)
  } room;
  /**
   * The two bass stages, carried as the chain's own copies of their settings.
   *
   * Not `FeqBassForgeSettings` and `FeqBassPunchSettings` directly: this header
   * is the wire's shape and including two stage headers into it would make
   * every consumer of a chain snapshot depend on them. The stage structs are
   * built from these in `chain_stages.cpp`, which is where the stage headers
   * already are.
   */
  struct FeqChainBassForgeSettings {
    int enabled;
    /** Monitor what the stage adds, programme dropped. @see bass_forge.h */
    int isolate;
    /** Structural: it moves the crossover. */
    double split_hz;
    double drive_db;
    double sub_amount;
    double presence_amount;
    double texture;
    /** Zero is a bit-exact bypass, which is why the default can leave it on. */
    double mix;
    FEQ_COMPARED(FeqChainBassForgeSettings)
  } bass_forge;
  struct FeqChainBassPunchSettings {
    int enabled;
    /** Monitor what the stage adds, programme dropped. @see bass_punch.h */
    int isolate;
    /** Its own, not Forge's: the two stages do different jobs. */
    double split_hz;
    double attack;
    double sustain;
    double bloom_amount;
    double bloom_decay_ms;
    double duck;
    double mix;
    FEQ_COMPARED(FeqChainBassPunchSettings)
  } bass_punch;
  struct FeqChainMaximizerSettings {
    int enabled;
    /** Gain INTO the ceiling, which is what makes this a maximizer. */
    double drive_db;
    double ceiling_db;
    /** Structural: the look-ahead sets the limiter's buffer length. */
    double look_ahead_ms;
    double release_ms;
    FEQ_COMPARED(FeqChainMaximizerSettings)
  } maximizer;
  /** The curve the rack limits through; no bands, none. */
  FeqChainToneSettings tone;
  struct FeqChainMasterSettings {
    int enabled;
    double output_trim_db;
    int loudness_maximize;
    double loudness_target_lufs;
    double ceiling_db;
    double release_ms;
    /**
     * How much gain reduction the loudness target may buy, in dB.
     *
     * Read by the engine, which has no track analysis to work from and so
     * measures the programme itself; the Library computes its makeup in the
     * app and sends it as a gain, and ignores this.
     */
    double peak_limiting_db;
    /**
     * Play the maximized result at the loudness it had before maximizing.
     *
     * Auto Headroom still reserves the whole makeup, so the limiting is
     * identical and only the final level moves. That is what makes an A/B
     * against a bypassed Master a comparison of the sound rather than of the
     * volume, which is the oldest way to be wrong about a master.
     */
    int matched_bypass;
    FEQ_COMPARED(FeqChainMasterSettings)
  } master;
  /**
   * Whether a host with more than two channels runs the rack on all of them.
   *
   * The chain itself takes whatever width it is created with; this is the
   * host's instruction for how wide to create it — every channel Windows
   * hands over, or the front pair with the rest passed through. Carried in
   * the snapshot so it lives with the rack it belongs to.
   */
  int surround_all_channels;
  /**
   * Game mode: the rack gives up the delay a stage that is ON can do
   * without.
   *
   * The room's convolution is partitioned, so it hands its output back one
   * partition late — 512 frames. With this on, the room runs its first
   * partition as a direct FIR so the rest of it lands exactly where it
   * belongs: the same sound, with no delay of its own; and the restoration
   * and the EQ take their short paths. A stage that is OFF costs nothing in
   * either mode (`chain_bass_punch_idle`): game mode used to be the only way
   * to be rid of an off Punch's 11 ms of alignment.
   *
   * The last value on the wire, after the normalizer's three, and only
   * written when it is on — so an engine that has never heard of it still
   * decodes every rack that does not ask for it.
   */
  int low_latency;
  FEQ_COMPARED(FeqChainSettings)
} FeqChainSettings;

/**
 * The flat-array layout, and the two numbers that define it.
 *
 * `encodeChainSettings` in `src/common/dsp/chainWire.ts` writes it — the only
 * thing that does — and `feq_chain_settings_decode` reads it. Everything
 * before the band array sits at a fixed offset, so adding a scalar cannot
 * silently re-point sixty-four bands: the decoder asserts the lead rather than
 * trusting it, and `dspChainWire.test.ts` holds the lead equal to the
 * encoder's `CHAIN_PARAM_LEAD`.
 *
 * What holds the decoder to the encoder's own output is `dsp_chain_test.cpp`
 * in system-apo, on a line frozen from the encoder, and
 * `preset_safety_test.cpp`, on the whole factory catalogue — never the
 * whole-chain parity fixtures, which are frozen in an older layout.
 */
/*
 * 78 before Denoise added nineteen scalars, then 97 before Bass Forge and Bass
 * Punch added seven each, then 114 before the surround switch added one, then
 * 115 before the room added twenty-three, then 138 before the room's bass
 * management added two, then 140 before the music upmix added two, then
 * 142 before each speaker's distance and the eight mutes added fifteen, then
 * 157 before the Master's limiting allowance added one. All sit just before the
 * band count — which has to stay last, because both `isChainWirePayload`
 * and the decoder read the tail's length from `FEQ_CHAIN_PARAM_LEAD - 1`.
 */
#define FEQ_CHAIN_PARAM_LEAD 158
#define FEQ_CHAIN_BAND_PARAMS 7

/**
 * What the Master's loudness makeup may reach, in dB, from either side.
 *
 * The same pair the app applies to the makeup it computes from a cached
 * analysis (`MASTER_LOUDNESS_GAIN_MIN_DB` / `MAX` in `chain.ts`): the chain
 * measuring a programme for itself must land on the same number the Library
 * would have sent it for the same music.
 */
#define FEQ_MASTER_LOUDNESS_MIN_DB (-48.0)
#define FEQ_MASTER_LOUDNESS_MAX_DB 12.0
/**
 * The pair that follows the De-esser's twelve words in the compressor's
 * retired eighteen, and says they are the De-esser's. An app from before
 * 2026-09-22 wrote the compressor there — its corners where the De-esser's
 * switch now is — and a line without the pair is read with the De-esser off,
 * never as one. Where the pair stands, that compressor wrote its third band's
 * switch (0 or 1) and threshold (never positive), so neither value can be
 * one of those.
 */
#define FEQ_CHAIN_DEESSER_SIGNATURE 4207
#define FEQ_CHAIN_DEESSER_FIELDS 12
/** ROOM tag, schema version, payload size, then eight Room values. */
#define FEQ_CHAIN_ROOM_TAG 1380929357
#define FEQ_CHAIN_ROOM_SCHEMA 1
#define FEQ_CHAIN_ROOM_FIELDS 8
#define FEQ_CHAIN_ROOM_TRAILER 11
/**
 * FOOT tag, schema version, field count, then Footsteps' switch, Isolate,
 * Lift and Calm, and from schema 2 the Game filter's Heavy, Environment,
 * Voices and Duck. After the low-latency word and the Room's trailer when
 * there is one, before the tone; written only while the stage is on
 * (`footstepsTrailer` in `footstepsWire.ts`). An engine before 1.25 refuses
 * the line, so the app takes the trailer off for one (`withoutFootsteps`);
 * 1.25 refuses schema 2, so the app writes schema 1 for that engine.
 */
#define FEQ_CHAIN_FOOTSTEPS_TAG 1179602772
#define FEQ_CHAIN_FOOTSTEPS_SCHEMA 1
#define FEQ_CHAIN_FOOTSTEPS_FIELDS 4
#define FEQ_CHAIN_FOOTSTEPS_TRAILER 7
#define FEQ_CHAIN_GAME_SCHEMA 2
#define FEQ_CHAIN_GAME_FIELDS 8
#define FEQ_CHAIN_GAME_TRAILER 11
/**
 * DYNA tag, schema version, field count, then the Dynamics stage's switch,
 * each of its three bands' upward threshold, ratio and largest lift and
 * downward threshold and ratio, then attack, release, mix and make-up. After
 * Footsteps' trailer when there is one, before the tone; written only while
 * the stage is on (`dynamicsTrailer` in `dynamicsWire.ts`). An engine before
 * 1.27 refuses the line, so the app takes the trailer off for one.
 */
#define FEQ_CHAIN_DYNAMICS_TAG 1146703425
#define FEQ_CHAIN_DYNAMICS_SCHEMA 1
#define FEQ_CHAIN_DYNAMICS_FIELDS 20
#define FEQ_CHAIN_DYNAMICS_TRAILER 23
/**
 * VOIC tag, schema version, field count, then the Voice stage's switch,
 * low cut, proximity, pop guard, and the gate's switch, threshold, range,
 * hold, attack and release. After Dynamics' trailer when there is one,
 * before the tone; written only while the stage is on (`voiceTrailer` in
 * `voiceWire.ts`). An engine before 1.31 refuses the line, so the app
 * takes the trailer off for one.
 */
#define FEQ_CHAIN_VOICE_TAG 1448036675
#define FEQ_CHAIN_VOICE_SCHEMA 1
#define FEQ_CHAIN_VOICE_FIELDS 10
#define FEQ_CHAIN_VOICE_TRAILER 13
/**
 * Schema 2 (engine 1.33) adds Voice level after the gate's five: its
 * switch, target and most lift. An engine before 1.33 refuses schema 2, so
 * the app writes schema 1 for one (`voiceForEngine`).
 */
#define FEQ_CHAIN_VOICE_LEVEL_SCHEMA 2
#define FEQ_CHAIN_VOICE_LEVEL_FIELDS 13
#define FEQ_CHAIN_VOICE_LEVEL_TRAILER 16
/**
 * REVB tag, schema version, field count, then the Reverb's switch, type,
 * mix, decay, pre-delay, tone, low cut, width, duck switch and duck depth.
 * After the Voice trailer, before the tone; written only while the stage is
 * on (`reverbTrailer` in `reverbWire.ts`). An engine before 1.33 refuses
 * the line, so the app takes the trailer off for one.
 */
#define FEQ_CHAIN_REVERB_TAG 1380275778
#define FEQ_CHAIN_REVERB_SCHEMA 1
#define FEQ_CHAIN_REVERB_FIELDS 10
#define FEQ_CHAIN_REVERB_TRAILER 13
/**
 * KNOB tag, schema version, field count, then the knob EQ's switch, its
 * Isolate, each of its three ranges' gain, frequency and focus, the
 * texture's amount and the number of its voice. After the Reverb's trailer
 * when there is one, before the tone; written only while the stage is on
 * (`knobEqTrailer` in `knobEqWire.ts`). An engine before 1.35 refuses the
 * line, so the app takes the trailer off for one. Schema 1, without Isolate,
 * was 1.34's and in no release: it is refused like any other unknown one.
 */
#define FEQ_CHAIN_KNOB_EQ_TAG 1263423298
#define FEQ_CHAIN_KNOB_EQ_SCHEMA 2
#define FEQ_CHAIN_KNOB_EQ_FIELDS 13
#define FEQ_CHAIN_KNOB_EQ_TRAILER 16
/**
 * DRIV tag, schema version, band count, then each band's own Saturation, 0
 * to 1, in the order of the line's bands. After the knob EQ's trailer when
 * there is one, before the tone; written only while a band has some
 * (`bandDriveTrailer` in `bandDriveWire.ts`). An engine before 1.37
 * refuses the line, so the app takes the trailer off for one.
 */
#define FEQ_CHAIN_BAND_DRIVE_TAG 1146243414
#define FEQ_CHAIN_BAND_DRIVE_SCHEMA 1
#define FEQ_CHAIN_BAND_DRIVE_HEADER 3
/**
 * DIAL tag, schema version, field count, then Dialogue's switch, its
 * Isolate, Clarity, Guard and the voice model's switch. After every band's
 * Saturation when there is some, before the tone; written only while the
 * stage is on (`dialogueTrailer` in `dialogueWire.ts`). An engine before
 * 1.38 refuses the line, so the app takes the trailer off for one.
 */
#define FEQ_CHAIN_DIALOGUE_TAG 1145651532
#define FEQ_CHAIN_DIALOGUE_SCHEMA 1
#define FEQ_CHAIN_DIALOGUE_FIELDS 5
#define FEQ_CHAIN_DIALOGUE_TRAILER 8
/**
 * TONE tag, schema version, band count and design, then each band's type,
 * frequency, gain and Q. Last on the line, after the low-latency word, the
 * Room's trailer and Footsteps' when there are those: `appendPresetTone` in
 * `chainWire.ts`.
 */
#define FEQ_CHAIN_TONE_TAG 1414483525
#define FEQ_CHAIN_TONE_SCHEMA 1
#define FEQ_CHAIN_TONE_HEADER 4
#define FEQ_CHAIN_TONE_BAND_PARAMS 4
/**
 * Normalizer (3), explicit low latency (1), tagged Room (11), tagged
 * Footsteps at its longest (11), Dynamics (23), a mic's Voice and Reverb,
 * the knob EQ (16), every band's Saturation, Dialogue (8), and the tone at
 * its longest.
 */
#define FEQ_CHAIN_MAX_TRAILER                                        \
  (15 + FEQ_CHAIN_GAME_TRAILER + FEQ_CHAIN_DYNAMICS_TRAILER +        \
   FEQ_CHAIN_VOICE_LEVEL_TRAILER + FEQ_CHAIN_REVERB_TRAILER +        \
   FEQ_CHAIN_KNOB_EQ_TRAILER + FEQ_CHAIN_BAND_DRIVE_HEADER +         \
   FEQ_CHAIN_MAX_EQ_BANDS + FEQ_CHAIN_DIALOGUE_TRAILER +             \
   FEQ_CHAIN_TONE_HEADER +                                           \
   FEQ_CHAIN_MAX_TONE_BANDS * FEQ_CHAIN_TONE_BAND_PARAMS)
#define FEQ_CHAIN_MAX_PARAMS (FEQ_CHAIN_PARAM_LEAD + FEQ_CHAIN_MAX_EQ_BANDS * FEQ_CHAIN_BAND_PARAMS + FEQ_CHAIN_MAX_TRAILER)

/** Non-zero on success. Leaves `out` untouched on a layout it cannot read. */
int feq_chain_settings_decode(const double* values,
                              uint32_t count,
                              FeqChainSettings* out);

typedef struct FeqChain FeqChain;


/**
 * Everything the block loop touches is allocated here.
 *
 * `maximum_block_frames` is a ceiling and not a promise: a device hands over
 * partial blocks routinely, and the chain is written for that.
 *
 * `channels` is one to `FEQ_CHAIN_MAX_CHANNELS`; anything wider is refused.
 */
FeqChain* feq_chain_create(double sample_rate,
                           uint32_t channels,
                           uint32_t maximum_block_frames);
void feq_chain_destroy(FeqChain* chain);

/** Defaults matching `DSP_DEFAULTS`, so a caller never starts from zeroes. */
void feq_chain_settings_defaults(FeqChainSettings* settings);

/**
 * Adopt a snapshot. May allocate; never call from the audio callback.
 *
 * Coefficients are rebuilt only when something they depend on moved, because
 * recomputing sixty-four biquads per block is 375 times a second for values
 * that change when a hand turns a knob.
 */
void feq_chain_configure(FeqChain* chain, const FeqChainSettings* settings);

int feq_chain_transfer_state(FeqChain* prepared, FeqChain* previous);

/**
 * The same for a switch that moved ONE stage's delay and changed nothing but
 * that stage: every other stage's state comes across, and that one is played
 * by both racks until the new one's has filled and the sound has crossed to
 * it (`chain_crossing.cpp`), where a host would otherwise have to play both
 * racks whole. AUDIO thread, between blocks; allocates nothing.
 *
 * Returns 0, with neither rack touched, for anything else: the host crosses
 * the whole rack. After a 1, `previous` is still played from inside
 * `feq_chain_process(prepared)`: the host does not process it again, and keeps
 * it until `feq_chain_crossing(prepared)` is 0.
 */
int feq_chain_transfer_crossing(FeqChain* prepared, FeqChain* previous);
/** AUDIO thread: whether a stage of this rack is still crossing. */
int feq_chain_crossing(const FeqChain* chain);
/**
 * AUDIO thread: how many frames are left before anything of the stage being
 * crossed to is heard; 0 once it is, and with no crossing.
 */
uint32_t feq_chain_crossing_unheard_frames(const FeqChain* chain);
/** AUDIO thread: over at once, for a route that no longer plays the rack. */
void feq_chain_end_crossing(FeqChain* chain);

/**
 * Whether `feq_chain_transfer_state` would carry the restoration across
 * whole, a voice cleaner's running state included. Where it would not, a
 * handover with a cleaner playing has to cross over instead, or the new
 * chain's cleaner starts from silence in the middle of a word.
 */
int feq_chain_carries_restoration(const FeqChain* prepared,
                                  const FeqChain* previous);

/** Whether the rack is a microphone's: its Voice stage switched on. */
int feq_chain_is_voice(const FeqChain* chain);

/** The voice cleaner's late blocks and its hops ahead (`denoise.h`). */
uint32_t feq_chain_voice_late(const FeqChain* chain);
uint32_t feq_chain_voice_hops(const FeqChain* chain);

/** Stop applying outgoing adaptive gain while the graph crosses to a fixed
 * rack. Keep the outgoing delay and its existing filter histories. */
void feq_chain_retire_leveling(FeqChain* outgoing, const FeqChain* incoming);

/**
 * Which channel is the subwoofer feed, or -1 for none — the LFE of a 2.1,
 * 5.1 or 7.1 stream, as the host reads it from the stream's channel mask.
 *
 * It gets the EQ and every level stage like any other channel, and not the
 * exciter: harmonics added to a subwoofer feed are heard as the subwoofer
 * buzzing, and the stage exists to add presence, which a subwoofer has none
 * of. Set before the chain is published; a chain that is never told has no
 * LFE, which is right for every stereo stream.
 */
void feq_chain_set_lfe_channel(FeqChain* chain, int channel);

/**
 * The room's head — see `feq_room_set_head`. Copied; the chain keeps it
 * across reconfigures. CONTROL thread. A null or empty head is "no head",
 * which leaves the room inactive whatever its switch says.
 */
void feq_chain_set_room_head(FeqChain* chain, const float* left,
                             const float* right, uint32_t directions,
                             uint32_t taps, int doubling);

/**
 * The recorded room the Room plays while its renderer is `FEQ_ROOM_RECORDED`
 * — see `feq_room_set_recording`. The chain keeps its own hold on it. CONTROL
 * thread.
 */
int feq_chain_set_room_recording(FeqChain* chain,
                                 const struct FeqRoomRecording* recording);

/**
 * Which room speaker each channel feeds (`FEQ_CHAIN_MAX_CHANNELS` entries,
 * 0..6 or -1), as the host reads it from the stream's mask. CONTROL thread.
 */
void feq_chain_set_room_layout(FeqChain* chain, const int* speaker);

/** Whether the room is folding this chain's channels right now. */
int feq_chain_room_active(const FeqChain* chain);

/**
 * Hand over a linear-phase kernel, or null to leave linear phase.
 *
 * Built off the audio thread by `feq_build_linear_phase_kernel`: it costs two
 * 16k transforms, which is fine inside a frame and fatal inside a callback.
 * A kernel arriving while one is already running is cross-faded in rather than
 * swapped, because stepping the impulse response mid-tail is a click on every
 * curve change.
 */
void feq_chain_set_eq_kernel(FeqChain* chain,
                             const float* kernel,
                             uint32_t length);

/**
 * The whole-track gains, which arrive from analysis rather than from a dial.
 * The input gain is ignored when the Normalizer is off.
 *
 * `snap` lands on them immediately — a direct load has no audible predecessor.
 * Without it the pair glides over two seconds, which is what a completed deck
 * handoff needs: it is already audible, so a step would be heard.
 */
void feq_chain_set_track_level_gains(FeqChain* chain,
                                     double input_gain_db,
                                     double master_loudness_gain_db,
                                     int snap);

/**
 * Hand the Denoise stage a measured floor, or null to drop the one it has.
 *
 * Its own call rather than a field in the snapshot, for the same reason
 * `set_eq_kernel` and `set_track_level_gains` are: it comes from analysis
 * rather than from a dial, it changes once per track rather than once per
 * knob-drag, and a second variable-length array inside the flat parameter
 * layout would be a decoder bug waiting to happen.
 *
 * May allocate. Never call from the audio callback.
 */
void feq_chain_set_noise_profile(FeqChain* chain,
                                 const FeqNoiseProfile* profile);

/** Point the neural module at a model file, or null to unload it. */
int feq_chain_load_voice_model(FeqChain* chain,
                               const char* model_path,
                               const char* runtime_path);

/**
 * Wake whatever worker the last block gave work to — today the voice model's.
 *
 * `feq_chain_process` stays free of system calls, so a stage whose work
 * happens on a worker only ARMS it; the owner of the callback rings it here
 * once the block has been handed on (the device thread after the period, an
 * offline loop after each block, or an APO callback tail after its output is
 * filled). Windows rings a kernel event without waiting for the worker; it
 * never runs inference or acquires the worker's locks. A chain with no voice
 * model has nothing to ring and this costs one atomic load. Never from inside
 * feq_chain_process or between its stages.
 */
void feq_chain_wake_workers(FeqChain* chain);

/** What the Denoise stage did with the last block. **Control thread.** */
void feq_chain_denoise_report(const FeqChain* chain, FeqDenoiseReport* out);

typedef enum FeqChainResetReason {
  FEQ_CHAIN_RESET_STREAM_START = 0,
  FEQ_CHAIN_RESET_SEEK = 1,
  FEQ_CHAIN_RESET_SOURCE_CHANGE = 2
} FeqChainResetReason;

void feq_chain_reset(FeqChain* chain, FeqChainResetReason reason);

/** Audio owner only. Clear Room's capture/delays at an external route boundary. */
void feq_chain_reset_room(FeqChain* chain);

/**
 * One block, in place. Planar, `channels` pointers.
 *
 * Real-time safe: allocates nothing, frees nothing, takes no lock, makes no OS
 * call. A block longer than the ceiling given to `create` is refused rather
 * than truncated — half a block of audio followed by whatever was in the
 * buffer is worse than a dropout, because it sounds like the material.
 */
void feq_chain_process(FeqChain* chain, float* const* channels,
                       uint32_t frames);

/**
 * The chain's total added delay in samples: the sum of the parts below.
 *
 * What the engine hands Windows for video sync and what the DSP page shows a
 * listener as their lag, so it has to be the delay the audio actually has —
 * `chain_latency_test.cpp` measures every configuration with an impulse. It
 * was not, for a long time: the three limiters at the end hold the audio
 * back by their look-ahead whether or not they have anything to do, and
 * none of them was counted — 432 frames, 9 ms at 48 kHz, on every rack.
 */
uint32_t feq_chain_latency_frames(const FeqChain* chain);

/** What each stage adds to that delay, in samples. */
typedef struct FeqChainLatencyParts {
  /**
   * The rack's EQ: under linear phase its kernel's half length and a
   * partition, otherwise its oversampler's round trip; and its Colour
   * stage's round trip, in either. Carried to the app as `linearEq`, the
   * name it had when the kernel was all of it.
   */
  uint32_t eq;
  /** The restoration's modules that are on. */
  uint32_t restoration;
  /** The De-esser's look-ahead; nothing while it is off. */
  uint32_t deesser;
  /** Live leveling's look-ahead; nothing while the Normalizer is off. */
  uint32_t leveler;
  /** The room's convolution partition; nothing in game mode. */
  uint32_t room;
  /** Bass Punch's FIR; nothing while it is off. */
  uint32_t bass_punch;
  /** The Maximizer's look-ahead; nothing while it is off. */
  uint32_t maximizer;
  /** The Master's auto headroom look-ahead; nothing while it holds nothing. */
  uint32_t headroom;
  /** Dialogue's voice model; nothing while it plays its own split. */
  uint32_t dialogue;
} FeqChainLatencyParts;

void feq_chain_latency_parts(const FeqChain* chain, FeqChainLatencyParts* out);

/**
 * Whether two racks hold the sound back by the same amount at every stage.
 *
 * What a host asks before handing one rack's state to the next
 * (`feq_chain_transfer_state`): each stage's line comes across the length
 * it was, so a rack whose delays differ anywhere is crossed to instead — the
 * one playing goes on, fed the same input, while the new one fills, and the
 * sound crosses from one to the other. By stage and not by the total: one
 * look-ahead out and another in can leave the sum where it was.
 */
int feq_chain_latency_parts_equal(const FeqChainLatencyParts* one,
                                  const FeqChainLatencyParts* other);

/**
 * The rack's own power. Off it hands its input on untouched and holds nothing
 * back, so between a rack that is on and one that is off there is no state to
 * carry, whatever their delays: a host crosses that switch too.
 */
int feq_chain_is_on(const FeqChain* chain);

/** Active processors, including those with no fixed buffering. Bit order is
 * leveler, restoration, exciter, bass forge, EQ, bass punch, room, dimension,
 * maximizer, headroom, master, de-esser, footsteps — the last two appended, so
 * every bit an older reader knows keeps its place. CONTROL planning snapshot,
 * read before publishing a prepared chain. Room protection reflects the planned
 * configuration, not an audio-owned Room report during a handover. */
uint32_t feq_chain_active_stages(const FeqChain* chain);
/** How many bits that mask has: the list above, then Knob EQ, Dynamics and
 * Dialogue. */
#define FEQ_CHAIN_STAGE_BITS 16u
/** AUDIO snapshot: Room and Dimension reflect the last actually processed block. */
uint32_t feq_chain_processed_stages(const FeqChain* chain);

/**
 * Hand the chain somewhere to report what the panel draws, or null for none.
 *
 * Borrowed, not owned: the host outlives the chain and keeps the meters across
 * a rebuild, so a display does not blank every time a band is added. The chain
 * taps three points into it — after the exciter, after the EQ, and at the very
 * end — because those are the three the renderer actually reads.
 *
 * Null is the ordinary state. Nothing in `feq_chain_process` costs anything
 * when the panel is closed, which is most of the time.
 */
void feq_chain_set_meters(FeqChain* chain, FeqMeters* meters);
/* Before playback: external streams have no whole-file analysis to apply. */
int feq_chain_enable_live_normalizer(FeqChain* chain);
/**
 * Give live leveling somewhere to keep what it learns beyond this chain, and to
 * hear which song is playing. After `feq_chain_enable_live_normalizer` and
 * before the chain is published; borrowed, and it must outlive the chain.
 */
void feq_chain_attach_leveling_memory(FeqChain* chain, FeqLevelingMemory* memory);
/** Audio-thread notification for host silence flags; no sample buffer is read. */
void feq_chain_notify_input_silence(FeqChain* chain, uint32_t frames);

#ifdef __cplusplus
}
#endif

#endif /* FLUIDEQ_CHAIN_H */
