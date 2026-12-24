/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue: a film's voices kept over its explosions, its music and its
 * effects, so nobody rides the volume through a film (Ivan, 2026-12-20: "que
 * el volumen alto de los efectos y explosiones nunca tape la voz y los
 * diálogos ... especialmente las de español").
 *
 * A film is mixed with its loudest moments 15 to 20 dB over its voices, and a
 * dubbed one, a new dialogue laid over the original music and effects, often
 * has the voices lower still. A tone curve and any gain the whole mix shares
 * cannot help: they move the voice and the explosion over it together. This
 * stage splits what it hears into the voice and the rest, and moves only the
 * rest, measured against the voice itself:
 *
 * - **The voice's level is learnt** while a voice speaks (the anchor): the
 *   voice part (below), read K-weighted, over eight seconds.
 * - **Guard**: the rest is never let stand more than the headroom over that
 *   level (18 dB at a Guard of 0, nothing at 1), the centre's voice band a
 *   further 5 dB, so a centred blast is held too but a voice raised over its
 *   scene is not. Held down in 2 ms, let go over 400 ms, never past 15 dB.
 * - **Make room**: while a voice speaks, the rest steps back by up to 6 dB
 *   (Clarity), held through the gaps between words.
 *
 * Where the voice is: the centre of a stereo mix (the mid's band from 250 Hz
 * to 4 kHz) or the whole centre channel of a 5.1 or 7.1 one, which is the
 * film's dialogue channel. With the voice model (`ai`), the
 * voice is what the model finds in that centre (`denoise.h`'s voice cleaner,
 * run here on the centre alone) and the rest everything else, so the rest
 * steps back up to 12 dB and the guard holds it to the headroom, blast and
 * score alike, while the voice under them stays where it was. The model
 * holds the sound back by its own latency (50 ms at 48 kHz); the stage holds
 * every channel back by the same, so nothing moves against anything else.
 * Until the model is loaded the stage plays its own split, with no delay.
 *
 * Every channel shares one decision; the LFE is the rest's (a film's blasts
 * live there). Off, or while nothing is held, the stage is the input to the
 * bit. `dialogue_test.cpp` measures it at the eight shared-mode rates.
 */
#ifndef FLUIDEQ_DIALOGUE_H
#define FLUIDEQ_DIALOGUE_H

#include <stdint.h>
#include "fluideq/settings_compare.h"

#ifdef __cplusplus
extern "C" {
#endif

#define FEQ_DIALOGUE_MAX_CHANNELS 8
/** The rest's step back while a voice speaks, at a Clarity of one. */
#define FEQ_DIALOGUE_ROOM_MAX_DB 6.0
/** The same with the voice model, which leaves the voice out of the rest. */
#define FEQ_DIALOGUE_AI_ROOM_MAX_DB 12.0
/** How far the rest may stand over the voice at a Guard of zero. */
#define FEQ_DIALOGUE_HEADROOM_MAX_DB 18.0
/** The centre's voice band is let stand this much further than the rest. */
#define FEQ_DIALOGUE_VOICE_HEADROOM_DB 5.0
/** The most anything is ever taken down. */
#define FEQ_DIALOGUE_MAX_CUT_DB 15.0

typedef struct FeqDialogueSettings {
  int enabled;
  /** Play only the voice as the stage hears it. Not a sound. */
  int isolate;
  /** 0 to 1: how far the rest steps back while a voice speaks. */
  double clarity;
  /** 0 to 1: how close to the voice the loud moments are held. */
  double guard;
  /** Find the voice with the voice model, once it is loaded. */
  int ai;
  FEQ_COMPARED(FeqDialogueSettings)
} FeqDialogueSettings;

/** Off, at the Movie profile's dials, without the model. */
void feq_dialogue_settings_defaults(FeqDialogueSettings* settings);

/** What the stage did since the report was last taken, for the page. */
typedef struct FeqDialogueReport {
  /** 0 to 1: how sure the stage was that a voice was speaking. */
  float voice;
  /** The voice's learnt level, K-weighted dBFS; -120 before one is heard. */
  float anchor_db;
  /** The rest's deepest gain, dB, never positive. */
  float rest_db;
  /** The voice band's deepest gain (a centred blast held), never positive. */
  float voice_part_db;
  /** 1 while the voice model is finding the voice. */
  int ai_active;
} FeqDialogueReport;

typedef struct FeqDialogue FeqDialogue;

/** Allocates everything the audio thread will touch. Null on failure. */
FeqDialogue* feq_dialogue_create(double sample_rate, uint32_t channels,
                                 uint32_t maximum_block_frames);
void feq_dialogue_destroy(FeqDialogue* dialogue);

/**
 * Adopt the dials. CONTROL thread; may be called while the audio thread
 * processes, which reads them once at the top of a block. A change glides.
 */
void feq_dialogue_configure(FeqDialogue* dialogue,
                            const FeqDialogueSettings* settings);

/**
 * Game mode: the voice model keeps only the margin one block needs
 * (`feq_denoise_set_low_latency`), 60 ms at 48 kHz where it is 90. CONTROL
 * thread, before the model is loaded.
 */
void feq_dialogue_set_low_latency(FeqDialogue* dialogue, int low_latency);

/** The subwoofer's channel, or -1. CONTROL thread, before publishing. */
void feq_dialogue_set_lfe(FeqDialogue* dialogue, int lfe_channel);
/** The centre speaker's channel, or -1 (stereo, mono). CONTROL thread. */
void feq_dialogue_set_centre(FeqDialogue* dialogue, int centre_channel);

/**
 * Point the voice model at its file and ONNX Runtime, or null to unload.
 * CONTROL thread, after `configure` and before the stage is published:
 * builds a session and a worker (`denoise.h`), and fixes whether the model
 * runs (`ai` set and the model loaded) and so the stage's delay. Returns 1
 * when the model runs.
 */
int feq_dialogue_load_voice_model(FeqDialogue* dialogue,
                                  const char* model_path,
                                  const char* runtime_path);

/** The frames the stage holds the sound back: the model's, or none. */
uint32_t feq_dialogue_latency_frames(const FeqDialogue* dialogue);

/** One block, in place. AUDIO thread; allocates nothing, takes no lock. */
void feq_dialogue_process(FeqDialogue* dialogue, float* const* channels,
                          uint32_t frames);
/** Wake the model's worker after a block gave it work. Not the audio thread. */
void feq_dialogue_wake(FeqDialogue* dialogue);

/**
 * Whether `feq_dialogue_transfer` would carry the stage across whole, the
 * voice model's running state included.
 */
int feq_dialogue_carries(const FeqDialogue* prepared,
                         const FeqDialogue* previous);
/**
 * A handover: what `previous` heard and held comes to `prepared`, which keeps
 * its own dials. Same rate and channels only, at a quiet block boundary.
 */
void feq_dialogue_transfer(FeqDialogue* prepared, FeqDialogue* previous);

/**
 * A seek keeps the voice's learnt level (the same film); a new programme
 * (`forget` set) learns it afresh. Every history is cleared either way.
 */
void feq_dialogue_reset(FeqDialogue* dialogue, int forget);

/**
 * Its histories cleared and the voice's level forgotten, the model left as it
 * runs: a reset the AUDIO thread may ask for.
 */
void feq_dialogue_restart(FeqDialogue* dialogue);

/** What the last blocks did. AUDIO thread, after `process`. */
void feq_dialogue_block_report(FeqDialogue* dialogue, FeqDialogueReport* out);

#ifdef __cplusplus
}
#endif

#endif /* FLUIDEQ_DIALOGUE_H */
