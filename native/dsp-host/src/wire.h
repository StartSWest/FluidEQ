/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Fixed-size binary frames, little-endian, over the child process's stdio.
 *
 * Binary and not JSON, because the alternative was a hand-rolled JSON reader
 * in C++ — a parser nobody would test as hard as it needs and that fails by
 * misreading a field rather than by refusing it. These frames have one layout,
 * one length, and a magic word that says which kind arrived; a frame that is
 * not exactly right is dropped rather than guessed at.
 *
 * Stdio and not a named pipe, which is what the spec first said. A supervised
 * child's stdio is private by construction: there is no endpoint for anything
 * else on the machine to connect to, so there is no token to invent, mint,
 * pass or leak. If the host ever needs to outlive its parent or be reached by
 * a second client, that is when it earns a real endpoint.
 *
 * Every field is naturally aligned and every frame is padded to a multiple of
 * eight, so the same struct can be memcpy'd on both sides without a packing
 * pragma changing the layout under one compiler and not the other.
 */
#ifndef FLUIDEQ_HOST_WIRE_H
#define FLUIDEQ_HOST_WIRE_H

#include <stdint.h>

#include "fluideq/room.h"

/* For the profile's band and partial counts, which size its payload. */
#include "fluideq/deesser.h"
#include "fluideq/denoise.h"
#include "fluideq/footsteps.h"
#include "fluideq/compander.h"
/* For the gate's report and the long window's size, `feq_wire_voice_report`. */
#include "fluideq/meters.h"
#include "fluideq/voice.h"
/* For FEQ_BASS_FORGE_BANDS, which sizes the two runs in the analysis frame. */
#include "fluideq/bass_forge.h"

/*
 * Bumped on every frame layout change. 2 was Denoise growing the analysis
 * frame; 4 is the telemetry frame gaining the transport; 5 is the stats frame,
 * which is a new kind rather than a changed one — and an added kind is a
 * breaking change here precisely because an unknown magic is fatal to the
 * reader by design: it means the stream has desynchronised and there is no
 * safe number of bytes to skip.
 *
 * The handshake already refuses a host whose protocol differs; what it cannot
 * catch is a host built before a layout change that did not move this number.
 * That host agrees it speaks the version it was told, is accepted, and then
 * desynchronises on the first frame of the kind that changed — reported as
 * diagnostic 3005 with magic 0, which names the symptom and nothing about the
 * cause. `pnpm dev` does not rebuild the native host, so a pull across this
 * change is exactly when it happens.
 *
 * The analysis frame states its own size in the handshake and is checked
 * exactly; the other three are fixed structs whose sizes are hard-coded on
 * both sides, so this number is what stands between them and a stale binary.
 * Move it, or the next person debugging silence starts where we started.
 *
 * Not moved for the EQ tap's long window (`eq_detail_bins`), deliberately:
 * the analysis header says how many of its floats follow, and every host
 * before it says zero, so a stale host is read correctly by a newer app —
 * which is the one stale pairing `pnpm dev` produces. Moving the number would
 * refuse that host and silence the Library to protect a frame that was never
 * at risk.
 *
 * Nor for the channels' frame (`FEQ_MAGIC_CHANNELS`), a new kind: it is only
 * ever sent to an app that has asked for it, with a command of its own and no
 * payload. An app from before never asks, and a host from before answers
 * UNSUPPORTED and reads nothing more, as `FEQ_CMD_SET_DECK_GAIN` is probed.
 */
#define FEQ_WIRE_PROTOCOL_VERSION 11

/**
 * `FEQ_CMD_LOAD_DECK` with the deck left to the host.
 *
 * HANDOFF is the track about to be faded or cut to: the free deck, or while a
 * fade is still running the quieter of the two, where the new track fades in
 * from silence and the other goes out from where it was
 * (`feq_player_handoff_deck`). A track already readied as the next one is
 * taken as it is. SPARE names the next track, which the host readies on the
 * free deck as soon as there is one — now, or when the running fade ends —
 * and acknowledges without a deck.
 *
 * The app used to name the deck itself and could only guess whether the
 * host's fade was over; the guess is what played the wrong track.
 */
#define FEQ_DECK_HANDOFF 2u
#define FEQ_DECK_SPARE 3u

/* 'FEQ' plus a letter for the kind, so a desynchronised stream is obvious. */
#define FEQ_MAGIC_HANDSHAKE 0x48514546u /* FEQH */
#define FEQ_MAGIC_COMMAND 0x43514546u   /* FEQC */
#define FEQ_MAGIC_ACK 0x41514546u       /* FEQA */
#define FEQ_MAGIC_TELEMETRY 0x54514546u /* FEQT */
#define FEQ_MAGIC_ANALYSIS 0x4E514546u  /* FEQN */
#define FEQ_MAGIC_STATS 0x53514546u     /* FEQS */
#define FEQ_MAGIC_CHANNELS 0x4C514546u  /* FEQL */

enum FeqWireCommand {
  FEQ_CMD_HELLO = 1,
  FEQ_CMD_START = 2,
  FEQ_CMD_STOP = 3,
  FEQ_CMD_SET_PARAMETER = 4,
  /** Followed immediately by `parameter_id` doubles of payload. */
  FEQ_CMD_APPLY_SNAPSHOT = 5,
  /**
   * Render `parameter_id` blocks of silence through the engine.
   *
   * Not a debug hook. Offline rendering is a real capability the parity
   * harness and any future export both need, and until the device backend
   * exists it is also the only way to exercise the engine end to end — which
   * is precisely the thing that has to work before a device is worth adding.
   */
  FEQ_CMD_RUN_OFFLINE_BLOCKS = 6,
  FEQ_CMD_SHUTDOWN = 7,
  /**
   * The output-path signal generator: `parameter_id` selects it (0 silence,
   * 1 sine) and `value` sets the frequency.
   *
   * A generator on a console, not a stub for a decoder. It is the only way to
   * put a known waveform through the whole chain and hear whether what comes
   * back is what went in, and that stays true after decoding exists.
   */
  FEQ_CMD_SET_DIAGNOSTIC_SIGNAL = 8,
  /**
   * The whole chain, as `parameter_id` doubles of payload.
   *
   * Separate from `APPLY_SNAPSHOT` because they answer different questions.
   * The snapshot is the flat parameter table: sixty-odd scalars addressed by a
   * permanent id, which is what one dragged control needs. A chain also has
   * arrays — up to sixty-four EQ bands — and a flat list of scalars cannot
   * carry those without inventing an indexing scheme both sides would then
   * have to agree about forever. The layout here is the one `chainParams`
   * already writes for the parity fixtures, so the decoder the app depends on
   * at runtime is the decoder those twenty-seven whole-chain cases exercise.
   */
  FEQ_CMD_APPLY_CHAIN = 9,
  /**
   * Load a file into a deck. `parameter_index` is the deck, `parameter_id` the
   * byte length of the UTF-8 path that follows.
   *
   * A length and bytes rather than a fixed field: a path is not bounded by
   * anything useful, and truncating one produces a file-not-found for a file
   * that exists.
   *
   * `parameter_index` may instead ask the host to choose the deck —
   * `FEQ_DECK_HANDOFF` or `FEQ_DECK_SPARE` below — and then `value` is the
   * position to cue it at, in seconds, and the ack's `sanitized_value` is the
   * deck it chose, or -1 when there is none to name yet.
   */
  /**
   * A file onto the deck `parameter_index`, cued at `value` seconds.
   * `parameter_id` bytes of payload: its path as UTF-8, and for a song known to
   * need it a NUL and one double, the dB its fold is played under its own
   * level (`fold_level.h`; `foldTrimDb` in the Library's analysis).
   *
   * After a NUL, so that a host built before it opens the same file: it reads
   * the whole payload and its path ends there.
   */
  FEQ_CMD_LOAD_DECK = 10,
  FEQ_CMD_UNLOAD_DECK = 11,
  /** `parameter_id` non-zero to play. */
  FEQ_CMD_SET_PLAYING = 12,
  /** `parameter_index` is the deck, `value` the position in seconds. */
  FEQ_CMD_SEEK_DECK = 13,
  /** `parameter_index` is the deck to become audible, with no fade. */
  FEQ_CMD_SELECT_DECK = 14,
  /**
   * `parameter_index` is the deck to fade to, `value` the duration in ms and
   * `parameter_id` the curve's index in `CROSSFADE_CURVES`.
   */
  FEQ_CMD_CROSSFADE = 15,
  /**
   * The whole-track gains from analysis, as two doubles of payload: the input
   * gain and the master loudness gain, both in dB. `parameter_id` non-zero
   * lands on them rather than gliding.
   *
   * Both in one command because they always arrive together. Split across two,
   * a track would play for a block with one applied and not the other — which
   * is a level step on every track change rather than the ramp that exists to
   * prevent exactly that.
   */
  FEQ_CMD_SET_TRACK_GAINS = 16,
  /**
   * Render `parameter_id` frames from the loaded deck to a 32-bit float WAV.
   *
   * `parameter_index` is the deck and the path follows the frame as UTF-8
   * bytes, `value` carrying their length. Refused while the device is running,
   * for the same reason an offline block render is: two producers into one
   * chain interleave their blocks and both results are wrong.
   *
   * Not a test hook. Offline rendering is the export path, and it is also the
   * only way to ask "do the two engines agree on this actual song" and get an
   * answer in samples rather than in somebody's opinion, which is what the
   * whole migration turns on.
   */
  FEQ_CMD_RENDER_TO_FILE = 17,
  /**
   * Turn the panel's measurements on or off. `parameter_id` non-zero to enable.
   *
   * A command rather than something always on, because the DSP tab is one of
   * several and is usually closed. Three transforms and a scope window per
   * block is real work to do for a picture nobody is looking at, and the whole
   * reason the engine moved to C++ was to stop spending cycles like that.
   */
  FEQ_CMD_SET_ANALYSIS = 18,
  /**
   * The listener's volume, 0 to 1, in `value`.
   *
   * Needed at all because the elements are muted while the native engine is
   * audible, so the fader on the player reached nothing: it moved and the sound
   * did not change. Applied before the chain, which is where the element path
   * has always applied it — an element routed through Web Audio hands its
   * volume to the graph, so the dynamics stages have always responded to it and
   * the two engines would part company here if this went after them.
   */
  FEQ_CMD_SET_VOLUME = 19,
  /**
   * The Custom curve's shape, as `2 * FEQ_CROSSFADE_TABLE_POINTS` doubles of
   * payload: the outgoing side first, then the incoming one.
   *
   * One command for both sides because a fade drawn against two different
   * shapes steps in the middle of the overlap.
   */
  FEQ_CMD_SET_CROSSFADE_TABLE = 20,
  /**
   * The measured noise floor, as `FEQ_DENOISE_PROFILE_WIRE` doubles.
   *
   * Its own command rather than part of the chain snapshot, matching
   * `SET_TRACK_GAINS`: it comes from analysis rather than from a dial and
   * changes once per track, not once per knob-drag. A payload length of zero
   * clears it, which is what a track with no scan sends — the stage then
   * follows the floor live and says so, rather than subtracting the previous
   * song's hiss from this one.
   */
  FEQ_CMD_SET_NOISE_PROFILE = 21,
  /**
   * The voice model and the ONNX Runtime, as one UTF-8 payload of
   * `parameter_id` bytes: the model path, a newline, then the runtime path.
   *
   * One command for both because neither is any use without the other, and a
   * module half-pointed at a model is a control that reads as ready while
   * doing nothing. A zero-length payload unloads.
   */
  FEQ_CMD_LOAD_VOICE_MODEL = 22,
  FEQ_CMD_SET_RAW_SHARING = 23,
  /**
   * A deck's own file's gain: `parameter_index` the deck, `value` linear 0 to
   * 1, gliding over 20 ms. No payload, on purpose: it is what the app probes
   * for layers with, and a host built before them answers UNSUPPORTED and
   * reads nothing more (`setDeckGain` in main's `wire.ts`).
   */
  FEQ_CMD_SET_DECK_GAIN = 24,
  /**
   * A second file on a deck, sample-locked to it (`feq_player_load_layer`):
   * `parameter_index` the deck, `parameter_id` the byte length of the UTF-8
   * path that follows. Zero bytes takes the layer off.
   */
  FEQ_CMD_LOAD_LAYER = 25,
  /** The layer's gain, as SET_DECK_GAIN's. No payload. */
  FEQ_CMD_SET_LAYER_GAIN = 26,
  /**
   * Whether a meter is showing the channels of a song with more than two:
   * `parameter_id` non-zero to send them (`FeqWireChannelsFrame`). No payload.
   */
  FEQ_CMD_SET_CHANNEL_LEVELS = 27
};

/** Bands, then floor, fundamental and partial count, then the partials. */
#define FEQ_DENOISE_PROFILE_WIRE \
  (FEQ_DENOISE_PROFILE_BANDS + 3 + FEQ_DENOISE_MAX_HUM_PARTIALS * 2)


enum FeqWireStatus {
  FEQ_WIRE_APPLIED = 0,
  FEQ_WIRE_REJECTED = 1,
  FEQ_WIRE_UNSUPPORTED = 2
};

typedef struct FeqWireHandshake {
  uint32_t magic;
  uint32_t protocol_version;
  uint32_t parameter_schema_version;
  uint32_t abi_version;
  uint32_t parameter_count;
  /**
   * `sizeof(FeqWireAnalysisFrame)`, asked of the compiler rather than agreed.
   *
   * The analysis frame is the only one whose length is not fixed, so the
   * reader takes this many bytes as its header and reads the rest of the
   * length out of it. A host whose header is a different size therefore does
   * not send one bad frame — it sends the next frame's first bytes as part of
   * this one, and every frame after that is misread. The desynchronisation is
   * permanent and its symptom is silence, because the supervisor's only
   * answer to a lost stream is to kill the host.
   *
   * That happened. The frame went from 160 bytes to 320 when Denoise's forty
   * floor bands landed, `FEQ_WIRE_PROTOCOL_VERSION` stayed at 1 because
   * nothing makes it move, and a host binary from twenty-two minutes earlier
   * handshook cleanly and then destroyed the stream. The version is a number
   * somebody has to remember to change; this is one the compiler cannot get
   * wrong, and it is checked before a single frame is read.
   *
   * An older host leaves this zero, which is not any frame size and is
   * refused like any other mismatch.
   */
  uint32_t analysis_frame_bytes;
  char core_version[24];
  char architecture[16];
  char build_revision[24];
  /** Which device backend was compiled in — "wasapi-shared", "unsupported". */
  char backend[16];
} FeqWireHandshake;

typedef struct FeqWireCommandFrame {
  uint32_t magic;
  uint16_t protocol_version;
  uint16_t command;
  uint32_t request_id;
  uint32_t settings_revision;
  uint32_t parameter_id;
  int32_t parameter_index;
  double value;
} FeqWireCommandFrame;

typedef struct FeqWireAckFrame {
  uint32_t magic;
  uint16_t protocol_version;
  uint16_t status;
  uint32_t request_id;
  uint32_t accepted_revision;
  uint64_t applied_at_sample_frame;
  double sanitized_value;
} FeqWireAckFrame;

typedef struct FeqWireTelemetryFrame {
  uint32_t magic;
  uint32_t applied_revision;
  uint64_t sequence;
  uint64_t frames_processed;
  uint32_t latency_frames;
  /**
   * Bumped every time the endpoint is reopened, which the renderer must notice.
   *
   * Reopening rebuilds the chain and the player, and a rebuilt player has no
   * decks: whatever was loaded is gone and `player_has_source` is false again.
   * So following the default output device to a new endpoint, on its own, is a
   * working stream playing nothing — the device change was handled and the
   * music still stopped.
   *
   * The renderer is the only side that knows which file was playing and where,
   * so it has to be told to cue it again. This is how: a counter it can compare
   * with the last one it saw, riding a frame that already arrives forty times a
   * second, rather than a new frame type for an event that happens when
   * somebody plugs in headphones.
   */
  uint32_t device_generation;
  float peak_left;
  float peak_right;
  double callback_p50_us;
  double callback_p99_us;
  uint64_t xruns;
  uint64_t drops;
  uint64_t repaired_samples;
  /** What the device negotiated, which is rarely what was asked for. */
  uint32_t sample_rate;
  uint32_t channels;
  /**
   * The transport, from the engine that is actually playing it.
   *
   * Until now the renderer's `<audio>` element owned the clock: it decoded the
   * same file a second time, muted, purely so the seek bar had a number and
   * the queue had an end-of-track event. Two clocks that could disagree, and
   * they did — a track cued at the position the PREVIOUS one had reached
   * played from the middle while the bar read zero, because each was telling
   * the truth about a different player.
   *
   * One engine owns the position now, and it is the one making the sound.
   *
   * Seconds rather than frames: the decks resample to the device rate, so a
   * frame count means nothing without also sending which rate it was counted
   * at, and every consumer wants seconds anyway.
   */
  uint32_t active_deck;
  /** `FeqDeckState`: empty, ready, or ended. Ended is end-of-track. */
  uint32_t deck_state;
  double deck_position_seconds;
  /** Zero when the decoder could not say, which is legal for some streams. */
  double deck_duration_seconds;
  /** Processing delay, separate from the device buffer at offset 24. */
  uint32_t processing_frames;
  uint32_t processing_parts[8];
  uint32_t processing_active;
  char processing_endpoint[40];
} FeqWireTelemetryFrame;

/**
 * What this process costs the machine, since nothing else can say.
 *
 * Electron measures its own children and this is not one of them — it is a
 * separate executable spawned by main — so the app's process list showed the
 * engine with a dash where its memory and CPU belong. That is the row somebody
 * most wants a number for: it is the process decoding audio and running the
 * chain, and it is also the one Task Manager files away from the FluidEQ group
 * entirely, being a different binary.
 *
 * Sent every half second of audio while something plays, and after any work
 * the host does with nothing playing — a model loaded, a device closed — so
 * the memory an idle host holds is on the list. Never on a clock: an idle
 * host changes nothing, and the CPU field is a running total that goes on
 * reading as idle without another frame. See `process_stats.h`.
 */
typedef struct FeqWireStatsFrame {
  uint32_t magic;
  /** Zero. Present so `cpu_seconds` lands on an eight-byte boundary. */
  uint32_t reserved;
  uint64_t working_set_bytes;
  /** A running total since the host started, not a percentage. */
  double cpu_seconds;
} FeqWireStatsFrame;

/**
 * What the panel draws, when it is open.
 *
 * Followed by its payload: for each stage named in `stage_mask`, ascending,
 * `bins` floats of dB; then `pairs * 2` floats of interleaved left and right
 * for the goniometer; then `bands` amounts and `bands` levels; then
 * `eq_detail_bins` floats of the EQ tap's long window, in dB.
 * Variable length, like `LOAD_DECK` and `APPLY_CHAIN`
 * before it — a fixed field big enough for three spectra would make every
 * telemetry frame carry twelve kilobytes it does not need.
 *
 * Separate from `FeqWireTelemetryFrame` because they answer to different
 * clocks. Telemetry reports per callback and must stay small enough to be sent
 * that often; this is published when a tap has a new window — with every
 * block of audio for the EQ tap, about 23 times a second for the rest — and
 * is two orders of magnitude larger.
 */
/** The most channels a frame below names. */
#define FEQ_WIRE_CHANNELS 8u

/**
 * Each channel of the song being heard, as its file has them, over the stretch
 * heard since the frame before: about forty a second while it plays.
 *
 * Sent once with every level at 0 when it stops, and once with no channels at
 * all when what is heard has only the two that every other reading is of.
 */
typedef struct FeqWireChannelsFrame {
  uint32_t magic;
  uint32_t channels;
  /** 0 when it has stopped: what sounds then is something else. */
  uint32_t playing;
  uint32_t reserved;
  /** WAVE's bit for each channel's speaker, in the file's order. */
  uint32_t speakers[FEQ_WIRE_CHANNELS];
  /** 1 is full scale; a float file may go over. */
  float peak[FEQ_WIRE_CHANNELS];
  float rms[FEQ_WIRE_CHANNELS];
} FeqWireChannelsFrame;

typedef struct FeqWireAnalysisFrame {
  uint32_t magic;
  uint32_t sequence;
  /** Bit per `FeqMeterStage`; a stage absent this frame simply had no window. */
  uint32_t stage_mask;
  /** Per stage present, so a reader can skip a frame it disagrees with. */
  uint32_t bins;
  uint32_t pairs;
  /**
   * EQ bands whose activity follows the scope, as amount then level pairs.
   *
   * A dynamic band's effect is the one thing in the rack that cannot be drawn
   * from its settings, so it has to be measured and sent: the curve is drawn at
   * full strength and its at-rest twin at zero, and neither moves when the
   * threshold does. The worklet used to report this and no longer processes
   * anything, which is why the dial went dead.
   */
  uint32_t bands;
  double correlation;
  float peak_left;
  float peak_right;
  /**
   * The exciter three bands and its organic stage, always present.
   *
   * In the header rather than the payload because there are four of them and
   * they are always available — a length and an offset for sixteen bytes would
   * be more protocol than the thing it describes.
   */
  float exciter_bands[3];
  float exciter_organic;
  /** Deepest Maximizer reduction over the block, dB. Never positive. */
  float maximizer_reduction_db;
  /**
   * How much widening Dimension is allowing, 0 to 1.
   *
   * Occupies the float that was padding the pair above to eight-byte
   * alignment, so the frame does not grow and no offset below it moves.
   */
  float dimension_guard;
  /**
   * The Master tail, and the Normalizer's bars.
   *
   * In the header for the same reason the exciter's four are: they are always
   * available and there are a fixed number of them, so a length and an offset
   * would be more protocol than the thing it describes. Present because the
   * worklet used to post them and is a passthrough now — the Master card's five
   * readouts and the Normalizer's four bars had no source at all, and printed
   * their defaults over a chain that was measuring every one of them.
   */
  float auto_headroom_reduction_db;
  float auto_headroom_true_peak_db;
  /**
   * The final guard's readings, until the guard was removed on 2026-09-22.
   *
   * Six words that stayed in the layout as zeros: everything after them is
   * found by offset, and a frame the app reads by the same offsets must not
   * move because a stage went. Two of them carry the EQ tap's long window
   * now, below; the other four are still zeros.
   */
  float safety_reduction_db;
  float safety_true_peak_db;
  float dc_correction_db;
  /**
   * The EQ tap's long window (`FEQ_METER_DETAIL_WINDOW`), from a writer whose
   * EQ spectrum is the live, unsmoothed one (`meters_eq_live.h`); zero from
   * every writer before, which is how the app tells the two apart.
   */
  uint32_t eq_detail_window;
  /**
   * How many of that window's bins follow the bands in this frame:
   * `FEQ_METER_DETAIL_BINS` when a fresh one was read, zero between, which
   * is about one frame in two at a 60 Hz poll.
   */
  uint32_t eq_detail_bins;
  uint32_t safety_enabled;
  float normalizer_input_peaks[2];
  float normalizer_output_peaks[2];
  float normalizer_applied_gain_db;
  /** Tagged Room flags at116; zero means an older writer with no report. */
  uint32_t reserved_tail;
  /**
   * What the output actually measures, by BS.1770: momentary, short term,
   * integrated, and the loudness range in LU.
   *
   * The Master page offered a loudness target and had no way to show whether
   * the chain reached it — the only LUFS on screen was the number the user had
   * dialled. That is how the makeup came to apply exactly zero decibels to
   * every track for the life of the stage without anybody being able to see it.
   */
  float loudness_momentary_lufs;
  float loudness_short_term_lufs;
  float loudness_integrated_lufs;
  float loudness_range_lu;
  /*
   * Denoise, appended after every pre-existing offset and never inserted.
   *
   * The TypeScript reader's guards are `length < ANALYSIS_HEADER_BYTES` — a
   * floor rather than an exact check — so a field placed above one of these
   * does not fail there, it reads whatever float has moved into the old offset
   * and hands the panel a plausible number. The static_assert below is the
   * only thing that catches a change here, so it moves in the same commit.
   */
  float denoise_reduction_db;
  float denoise_noise_floor_db;
  uint32_t denoise_clicks_repaired;
  uint32_t denoise_voice_underruns;
  /*
   * Two words rather than one bitfield, and it costs nothing: the second slot
   * was padding anyway. They are two independent facts — a profile can be
   * loaded with no model and a model with no profile — and the card says
   * something different about each, so packing them would be a bit test on
   * both sides to recover what the struct can just state.
   */
  uint32_t denoise_profile_ready;
  uint32_t denoise_voice_model_loaded;
  /**
   * The live floor per profile band, in the profile's density units.
   *
   * Forty floats is a lot for a fixed header and they earn it: without them
   * the Adaptive mode has no visible behaviour at all, and a mode whose only
   * evidence is whether the sound got better is a mode nobody can tune.
   */
  float denoise_floor_bands[FEQ_DENOISE_PROFILE_BANDS];
  /*
   * The two bass stages, appended after every pre-existing offset.
   *
   * Forge sends its eight bands twice — the dry low band and the forged one —
   * because the graph draws the generated content as the AREA BETWEEN the two
   * curves. One run of levels would show that something is happening in the
   * bass and say nothing at all about what the stage made, which is the only
   * question the card is asked.
   *
   * In the header rather than the payload for the same reason the exciter's
   * four are: fixed in number and always available, so a length and an offset
   * would be more protocol than the thing it describes.
   */
  float bass_forge_input_db[FEQ_BASS_FORGE_BANDS];
  float bass_forge_output_db[FEQ_BASS_FORGE_BANDS];
  /*
   * Punch reports applied gain, not level, so these rest at 0 dB rather than
   * at the -120 floor the two runs above rest at. A reader that floors them
   * would be showing a stage ducking by 120 dB while it sits idle.
   */
  float bass_punch_transient_db;
  float bass_punch_sustain_db;
  float bass_punch_duck_db;
  /*
   * Pads the frame back to eight-byte alignment, and the assert below names
   * the arithmetic: nineteen floats is 76 bytes onto 320, and 396 is not a
   * multiple of the eight that `correlation` at offset 24 forces on the whole
   * struct. The compiler would insert this byte-for-byte anyway; spelling it
   * out is what keeps the TypeScript constant derivable by reading this file.
   */
  /** Room reference gain dB at396; meaningful only with the tag at116. */
  float bass_reserved_tail;
  /**
   * Hiss gain that actually reached the audio, in dB per profile band.
   *
   * Appended after the complete previous header. These are measured gains,
   * not settings: sensitivity and smoothing depend on the signal, so the
   * renderer cannot truthfully derive this curve from the dials.
   */
  float denoise_hiss_reduction_bands[FEQ_DENOISE_PROFILE_BANDS];
  /*
   * The De-esser, appended after the complete previous header: what it cut
   * and where, how sure it was that it was a voice and each of the three
   * tells that says so, and every band's level, threshold and cut
   * (`FeqDeEsserReport`). Measured, not settings: none of it can be drawn
   * from the dials. 56 words, 224 bytes, onto 560: 784, still eight-aligned.
   */
  float deesser_reduction_db;
  float deesser_frequency_hz;
  float deesser_confidence;
  float deesser_centre;
  float deesser_shape;
  float deesser_onset;
  float deesser_sibilance_db;
  uint32_t deesser_band_count;
  float deesser_band_hz[FEQ_DEESSER_MAX_BANDS];
  float deesser_band_level_db[FEQ_DEESSER_MAX_BANDS];
  float deesser_band_threshold_db[FEQ_DEESSER_MAX_BANDS];
  float deesser_band_cut_db[FEQ_DEESSER_MAX_BANDS];
  /*
   * Footsteps, appended after the complete previous header: the loudest the
   * whole signal and the steps band were, the steps band's bed, each band's
   * largest lift and the rumble's deepest calm (`FeqFootstepsReport`).
   * Measured, not settings. Seven words, 28 bytes, onto 784: 812, rounded
   * to the struct's eight-byte alignment by `footsteps_reserved_tail`.
   */
  float footsteps_level_db;
  float footsteps_cue_db;
  float footsteps_bed_db;
  float footsteps_lift_db[FEQ_FOOTSTEPS_BANDS];
  float footsteps_calm_db;
  /**
   * Padding the compiler would insert anyway, spelled out for the reason
   * `bass_reserved_tail` is: the TypeScript constant has to be derivable by
   * reading this file. Written 0.
   */
  float footsteps_reserved_tail;
  /*
   * The Game filter's other two parts, appended after the complete previous
   * header: the environment's furthest gain with its sign, how much of the
   * sound was environment, how sure a voice was speaking, the voice's lift
   * and everything else's step back (`FeqFootstepsReport`). Five words, 20
   * bytes, onto 816: 836, rounded by `game_reserved_tail`.
   */
  float game_environment_db;
  float game_ambience;
  float game_voice;
  float game_voice_db;
  float game_duck_db;
  /** Padding, written 0, as `footsteps_reserved_tail` is. */
  float game_reserved_tail;
  /** DYN1: measured current gains, not the configured transfer curves. */
  uint32_t dynamics_tag;
  uint32_t dynamics_active;
  float dynamics_level_db[FEQ_COMPANDER_BANDS];
  float dynamics_gain_db[FEQ_COMPANDER_BANDS];
  /**
   * VOI1 (engine 1.32): a mic's gate as it heard and acted - its detector's
   * level, which is the voice after the cleaner, and its gain - and how many
   * of the arrival tap's long-window bins follow the EQ tap's in the payload
   * (`FEQ_METER_STAGE_VOICE_IN`). Inactive and zero bins on an output's rack.
   */
  uint32_t voice_tag;
  uint32_t voice_active;
  float voice_gate_level_db;
  float voice_gate_gain_db;
  uint32_t voice_detail_window;
  uint32_t voice_detail_bins;
  /** Voice level's gain and the level it heard (engine 1.33). */
  float voice_level_gain_db;
  float voice_level_heard_db;
} FeqWireAnalysisFrame;

#ifdef __cplusplus
/**
 * The frame sizes, asserted rather than commented.
 *
 * These numbers are duplicated in `src/main/dspHost/wire.ts`, which has to
 * decode the same bytes and cannot ask the compiler what they are. Written by
 * hand they were wrong for two of the four structs on the first attempt — a
 * mistake that costs nothing here and produces a desynchronised stream and
 * garbage telemetry there. If one of these fails, fix the TypeScript to match;
 * do not pad the struct to suit it.
 */
/** The De-esser's window into the frame; both writers call this. */
inline void feq_wire_deesser_report(FeqWireAnalysisFrame& frame,
                                    const FeqDeEsserReport& report) {
  frame.deesser_reduction_db = report.reduction_db;
  frame.deesser_frequency_hz = report.frequency_hz;
  frame.deesser_confidence = report.confidence;
  frame.deesser_centre = report.centre;
  frame.deesser_shape = report.shape;
  frame.deesser_onset = report.onset;
  frame.deesser_sibilance_db = report.sibilance_db;
  frame.deesser_band_count = report.band_count;
  for (uint32_t band = 0; band < FEQ_DEESSER_MAX_BANDS; ++band) {
    frame.deesser_band_hz[band] = report.band_hz[band];
    frame.deesser_band_level_db[band] = report.band_level_db[band];
    frame.deesser_band_threshold_db[band] = report.band_threshold_db[band];
    frame.deesser_band_cut_db[band] = report.band_cut_db[band];
  }
}
/** Footsteps' window into the frame; both writers call this. */
inline void feq_wire_footsteps_report(FeqWireAnalysisFrame& frame,
                                      const FeqFootstepsReport& report) {
  frame.footsteps_level_db = report.level_db;
  frame.footsteps_cue_db = report.cue_db;
  frame.footsteps_bed_db = report.bed_db;
  for (int band = 0; band < FEQ_FOOTSTEPS_BANDS; ++band) {
    frame.footsteps_lift_db[band] = report.lift_db[band];
  }
  frame.footsteps_calm_db = report.calm_db;
  frame.game_environment_db = report.environment_db;
  frame.game_ambience = report.ambience;
  frame.game_voice = report.voice;
  frame.game_voice_db = report.voice_db;
  frame.game_duck_db = report.duck_db;
}
inline void feq_wire_dynamics_report(FeqWireAnalysisFrame& frame,
                                     const FeqCompanderReport& report) {
  frame.dynamics_tag = 0x314e5944u;  // DYN1
  frame.dynamics_active = report.active;
  for (int band = 0; band < FEQ_COMPANDER_BANDS; ++band) {
    frame.dynamics_level_db[band] = report.level_db[band];
    frame.dynamics_gain_db[band] = report.gain_db[band];
  }
}
/**
 * A mic's gate and how many arrival-tap detail bins follow; both writers
 * call this, the Library host with no voice and no bins.
 */
inline void feq_wire_voice_report(FeqWireAnalysisFrame& frame,
                                  const FeqVoiceReport& report,
                                  uint32_t detail_bins) {
  frame.voice_tag = 0x31494f56u;  // VOI1
  frame.voice_active = report.active;
  frame.voice_gate_level_db = report.gate_level_db;
  frame.voice_gate_gain_db = report.gate_gain_db;
  frame.voice_detail_window = detail_bins != 0 ? FEQ_METER_DETAIL_WINDOW : 0u;
  frame.voice_detail_bins = detail_bins;
  frame.voice_level_gain_db = report.level_gain_db;
  frame.voice_level_heard_db = report.level_heard_db;
}
inline void feq_wire_room_report(FeqWireAnalysisFrame& frame,
                                 const FeqRoomReport& room) {
  frame.reserved_tail = room.flags;
  frame.bass_reserved_tail = room.reference_gain_db;
}
static_assert(offsetof(FeqWireAnalysisFrame, reserved_tail) == 116,
              "Room flags offset");
static_assert(offsetof(FeqWireAnalysisFrame, bass_reserved_tail) == 396,
              "Room gain offset");
static_assert(offsetof(FeqWireAnalysisFrame, eq_detail_window) == 84,
              "EQ detail window offset");
static_assert(offsetof(FeqWireAnalysisFrame, eq_detail_bins) == 88,
              "EQ detail bins offset");
static_assert(sizeof(FeqWireHandshake) == 104, "handshake frame size");
static_assert(sizeof(FeqWireCommandFrame) == 32, "command frame size");
static_assert(sizeof(FeqWireAckFrame) == 32, "ack frame size");
static_assert(sizeof(FeqWireTelemetryFrame) == 192, "telemetry frame size");
static_assert(sizeof(FeqWireStatsFrame) == 24, "stats frame size");
static_assert(sizeof(FeqWireChannelsFrame) == 112, "channels frame size");
static_assert(offsetof(FeqWireChannelsFrame, playing) == 8 &&
                  offsetof(FeqWireChannelsFrame, speakers) == 16 &&
                  offsetof(FeqWireChannelsFrame, peak) == 48 &&
                  offsetof(FeqWireChannelsFrame, rms) == 80,
              "channels frame offsets");
/*
 * 120, then 136 when Master loudness landed, then Denoise's six words took it
 * to 160 and its forty floor bands to 320. The two bass stages add sixteen
 * floats for Forge and three for Punch — 76 bytes, which lands on 396 and is
 * rounded to 400 by the explicit `bass_reserved_tail`. Denoise's forty live
 * hiss-gain bands append 160 bytes, for a 560-byte header, the De-esser's
 * fifty-six words 224 more, for 784, Footsteps' seven and its pad 32 more,
 * for 816, and the Game filter's five and their pad 24 more, for 840.
 * Dynamics' tagged 32 took it to 872, a mic's gate and long window 24 more,
 * to 896, and Voice level's gain and level 8 more, to 904.
 */
static_assert(sizeof(FeqWireAnalysisFrame) == 904, "analysis frame size");
static_assert(offsetof(FeqWireAnalysisFrame, voice_level_gain_db) == 896,
              "Voice level offset");
static_assert(offsetof(FeqWireAnalysisFrame, voice_tag) == 872,
              "Voice offset");
static_assert(offsetof(FeqWireAnalysisFrame, deesser_reduction_db) == 560,
              "De-esser offset");
static_assert(offsetof(FeqWireAnalysisFrame, footsteps_level_db) == 784,
              "Footsteps offset");
static_assert(offsetof(FeqWireAnalysisFrame, dynamics_tag) == 840,
              "Dynamics offset");
static_assert(offsetof(FeqWireAnalysisFrame, game_environment_db) == 816,
              "Game offset");
#endif

#endif /* FLUIDEQ_HOST_WIRE_H */
