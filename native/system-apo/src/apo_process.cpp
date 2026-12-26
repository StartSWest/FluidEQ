/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Locking, unlocking, and the audio thread.
 *
 * Split from `apo.cpp` because the rules on this side are different in kind,
 * not in degree. `LockForProcess` is where every allocation this effect will
 * ever make happens — the deinterleave scratch, the graph, the watcher
 * thread — precisely so that `APOProcess` can be arithmetic over memory that
 * already exists.
 *
 * `APOProcess` runs on a thread audiodg.exe has raised above almost
 * everything else on the machine and given a few milliseconds to answer. It
 * does not allocate, free, lock, log or throw. Its bounded OS calls are the
 * sharing clock read and kernel-event notifications after rendering; it
 * never waits for a receiver, watcher or inference worker.
 */

#include "apo.h"

#include <cstring>
#include <memory>
#include <new>
#include <string>

#include "fluideq/denormals.h"
#include "log.h"
#include "paths.h"

namespace fluideq_engine {

namespace {

/**
 * Above this a sample is sound, under it the stream is idle: -90 dBFS.
 *
 * An output nobody is playing through still hands its effects valid blocks,
 * and they are not empty — the machine this was written for measured about
 * -180 dBFS in them. Music, however quiet, is orders of magnitude above
 * this; nothing a listener could hear sits under it.
 */
constexpr float kSilenceFloor = 3.2e-5f;

}  // namespace

STDMETHODIMP Apo::LockForProcess(UINT32 input_count,
                                 APO_CONNECTION_DESCRIPTOR** inputs,
                                 UINT32 output_count,
                                 APO_CONNECTION_DESCRIPTOR** outputs) {
  if (locked_) {
    return APOERR_APO_LOCKED;
  }
  // Every refusal below is logged: a refused lock is an output Windows
  // quietly plays unprocessed, and the format it offered is the only clue.
  if (input_count != 1 || output_count != 1) {
    trace_built(endpoint_.guid, [&] {
      return "lock refused: " + std::to_string(input_count) + " inputs and " +
             std::to_string(output_count) +
             " outputs; this effect takes one of each";
    });
    return APOERR_NUM_CONNECTIONS_INVALID;
  }
  if (inputs == nullptr || outputs == nullptr || inputs[0] == nullptr ||
      outputs[0] == nullptr) {
    trace(endpoint_.guid, "lock refused: a connection was missing");
    return E_POINTER;
  }
  const APO_CONNECTION_DESCRIPTOR& in = *inputs[0];
  const APO_CONNECTION_DESCRIPTOR& out = *outputs[0];
  if (in.pFormat == nullptr || out.pFormat == nullptr) {
    trace(endpoint_.guid, "lock refused: a connection carried no format");
    return APOERR_INVALID_CONNECTION_FORMAT;
  }

  const ConnectionFormat input_format =
      describe_format(in.pFormat->GetAudioFormat());
  const ConnectionFormat output_format =
      describe_format(out.pFormat->GetAudioFormat());
  const auto describe = [](const ConnectionFormat& format) {
    return std::to_string(format.channels) + " ch " +
           std::to_string(format.rate) + " Hz" +
           (format.acceptable ? "" : " (not float32, or too many channels)");
  };
  if (!input_format.acceptable || !output_format.acceptable) {
    trace_built(endpoint_.guid, [&] {
      return "lock refused: format in " + describe(input_format) + ", out " +
             describe(output_format);
    });
    return APOERR_FORMAT_NOT_SUPPORTED;
  }
  // The registration flags told the audio engine these must agree; checking
  // rather than trusting, because the cost of being wrong is reading one
  // channel count and writing another.
  if (input_format.channels != output_format.channels ||
      input_format.rate != output_format.rate) {
    trace_built(endpoint_.guid, [&] {
      return "lock refused: in " + describe(input_format) +
             " does not match out " + describe(output_format);
    });
    return APOERR_FORMAT_NOT_SUPPORTED;
  }
  if (in.u32MaxFrameCount == 0) {
    trace(endpoint_.guid, "lock refused: zero-frame input connection");
    return APOERR_INVALID_CONNECTION_FORMAT;
  }
  if (out.u32MaxFrameCount < in.u32MaxFrameCount) {
    trace_built(endpoint_.guid, [&] {
      return "lock refused: output holds " +
             std::to_string(out.u32MaxFrameCount) + " frames, input up to " +
             std::to_string(in.u32MaxFrameCount);
    });
    return APOERR_INVALID_OUTPUT_MAXFRAMECOUNT;
  }
  if (in.pBuffer == 0 || out.pBuffer == 0) {
    trace(endpoint_.guid, "lock refused: a connection had no buffer");
    return E_POINTER;
  }

  try {
    channels_ = input_format.channels;
    sample_rate_.store(input_format.rate, std::memory_order_relaxed);
    max_frames_ = in.u32MaxFrameCount;

    // One planar buffer per channel, carved out of a single allocation: the
    // graph works on separated channels and the connection carries them
    // interleaved, and this is the only place the conversion can be paid for.
    scratch_.assign(static_cast<size_t>(channels_) * max_frames_, 0.0f);
    planes_.resize(channels_);
    for (uint32_t channel = 0; channel < channels_; ++channel) {
      planes_[channel] = scratch_.data() + static_cast<size_t>(channel) *
                                               max_frames_;
    }

    // Before the watcher, which reads it whenever it writes a status, and
    // before any audio, which is the only thing that ever sets it.
    carried_ = output_carried_flag(endpoint_.guid);
    carried_told_ = false;
    timing_ = output_block_timing(endpoint_.guid);
    LARGE_INTEGER frequency{};
    ticks_per_second_ = QueryPerformanceFrequency(&frequency) != 0
                            ? static_cast<uint64_t>(frequency.QuadPart)
                            : 0;
    timing_step_told_ = 0;
    blocks_timed_ = 0;
    log_ = std::make_unique<Log>(endpoint_.guid);
    watcher_ = std::make_unique<Watcher>(
        slot_, *log_, endpoint_, config_dir(),
        sample_rate_.load(std::memory_order_relaxed), channels_, max_frames_,
        input_format.mask, &split_, is_default_processing_mode());
  } catch (const std::bad_alloc&) {
    release_locked_state();
    return E_OUTOFMEMORY;
  } catch (...) {
    release_locked_state();
    return E_FAIL;
  }

  // From here on nothing may refuse the lock. Everything below is the effect
  // finding out what to apply, and an endpoint that gets no answer plays
  // unprocessed audio — which is the right outcome. Failing the lock instead
  // would leave Windows with an output it cannot open at all.
  try {
    log_->write("locked: " + std::to_string(channels_) + " ch, " +
                std::to_string(sample_rate_.load(std::memory_order_relaxed)) +
                " Hz, up to " +
                std::to_string(max_frames_) + " frames, device \"" +
                to_utf8(endpoint_.friendly_name) + "\"");
    if (!is_default_processing_mode()) {
      // Not a failure: Windows creates one instance per signal-processing
      // mode and this is one of the others. It still processes, but a user
      // who reports "the EQ stops working on calls" needs this line to know
      // the call is on a different instance of the same effect.
      log_->write("this instance is not the default signal-processing mode");
    }
    // Synchronously, before any audio flows: starting unprocessed and
    // switching to processed a moment later is heard as the volume changing
    // by itself every time an output is selected.
    watcher_->load_initial();
    channel_meter_ = watcher_->channel_meter();
    // A watcher that could not start is not a reason to refuse the endpoint —
    // the audio still runs, with whatever the configuration said at this
    // moment, and the log carries the reason it will not follow changes.
    watcher_->start();
  } catch (...) {
    // Pass-through, with no graph published. Nothing here is recoverable and
    // nothing here is worth an endpoint for.
  }

  locked_ = true;
  return S_OK;
}

STDMETHODIMP Apo::UnlockForProcess() {
  if (!locked_) {
    return APOERR_ALREADY_UNLOCKED;
  }
  release_locked_state();
  return S_OK;
}

void Apo::release_locked_state() noexcept {
  // Order is the whole point: the watcher is stopped and joined first, so by
  // the time anything is freed there is no thread left that could publish a
  // graph into a slot that is about to go away.
  channel_meter_ = nullptr;
  if (watcher_) {
    watcher_->stop();
    watcher_.reset();
  }
  slot_.clear();
  slot_.set_latency(0);
  split_.store(nullptr, std::memory_order_relaxed);
  // What the stream cost, once, from the instance that carried it: the line
  // a report needs to say whether the engine was too slow for the machine.
  if (log_ && timing_ && blocks_timed_ > 0) {
    try {
      log_->write("this stream: " + describe_timing(timing_->read()));
    } catch (...) {
      // A line the log never gets costs the report, not the audio.
    }
  }
  timing_.reset();
  log_.reset();
  // The next stream starts with nothing owed and no graph read.
  silence_flush_.clear();
  voice_graph_ = nullptr;
  voice_seen_ = 0;
  voice_told_ = 0;
  // Swapped with an empty vector rather than cleared and shrunk: this
  // function is `noexcept` and runs inside audiodg.exe, where an exception
  // escaping is a terminate() that takes the machine's audio with it —
  // and `shrink_to_fit` is allowed to throw.
  std::vector<float*>().swap(planes_);
  std::vector<float>().swap(scratch_);
  carried_.reset();
  carried_told_ = false;
  reported_graph_ = nullptr;
  channels_ = 0;
  sample_rate_.store(0, std::memory_order_relaxed);
  max_frames_ = 0;
  locked_ = false;
}

STDMETHODIMP_(void)
Apo::APOProcess(UINT32 input_count, APO_CONNECTION_PROPERTY** inputs,
                UINT32 output_count, APO_CONNECTION_PROPERTY** outputs) {
  if (input_count != 1 || output_count != 1 || inputs == nullptr ||
      outputs == nullptr || inputs[0] == nullptr || outputs[0] == nullptr) {
    return;
  }
  const APO_CONNECTION_PROPERTY& in = *inputs[0];
  APO_CONNECTION_PROPERTY& out = *outputs[0];

  // For the whole call, the swap included: it carries filter histories over.
  // Without it, the silence a paused player keeps sending costs the EQ 13x
  // its work (fluideq/denormals.h), on a thread every other effect shares.
  const FeqScopedDenormalsOff denormals;

  // The whole call, from here to the last sample written: how long Windows
  // waited on this effect, which is what a missed period is made of
  // (`block_timing.h`). The counter the Share Audio tap below reads too.
  LARGE_INTEGER started{};
  if (timing_ != nullptr) {
    QueryPerformanceCounter(&started);
  }

  // The swap, at the block boundary and nowhere else: a graph exchanged
  // mid-block would filter the first half of a buffer with one set of
  // coefficients and the second half with another, which is a click.
  Graph* const graph = slot_.adopt();

  const uint32_t frames = in.u32ValidFrameCount;
  const bool usable =
      frames <= max_frames_ && in.pBuffer != 0 && out.pBuffer != 0;
  const bool valid = in.u32BufferFlags == BUFFER_VALID;

  // One role and one raw publication per block, before any graph runs. Each
  // receiver owns its complete processing path, so neither main's preset nor
  // its graph crossover can change the sound another output receives.
  LARGE_INTEGER now{};
  bool mixing = false;
  SplitTap* const split = split_.load(std::memory_order_acquire);
  if (split != nullptr && split->active() && usable && frames > 0) {
    QueryPerformanceCounter(&now);
    split->begin();
    mixing = split->reading();
    // Bounded to this block, independent of every receiver's progress. Null
    // publishes silence without reading bytes Windows marked as invalid.
    if (split->write(valid ? reinterpret_cast<const float*>(in.pBuffer) : nullptr,
                      frames, now.QuadPart) && watcher_) watcher_->split_wake();
  }

  // Each channel's level, while somebody looks: after the graph, as its speaker
  // is given it. With the Room on that is two ears: what came in is read
  // instead, before the graph writes over it.
  ChannelMeter* meter = usable ? channel_meter_ : nullptr;
  if (meter != nullptr && !meter->wanted()) meter = nullptr;
  if (meter != nullptr && graph != nullptr && graph->room_plays()) {
    meter->add(valid ? reinterpret_cast<const float*>(in.pBuffer) : nullptr,
               channels_, frames);
    meter = nullptr;
  }

  // Silence flags bypass the graph. Report that boundary as well, otherwise
  // the DSP page freezes on the last music window when Windows sends silence.
  if (graph != nullptr) {
    graph->report_meter_activity((valid || mixing) && frames > 0 && usable &&
                                 !graph->is_passthrough());
  }
  // A microphone's rack plays out what is still inside it once Windows sends
  // silence, then skips as every rack does (`silence_flush.h`). Never an
  // output's: there a silent block stays the free block it always was.
  const bool flushing = usable && !valid && !mixing && graph != nullptr &&
                        !graph->is_passthrough() && graph->is_voice() &&
                        silence_flush_.take(frames);
  if (!usable) {
    // Refused rather than clamped. A short block is a gap the user hears
    // once; a block written past the end of somebody else's buffer is a
    // crash in the process that owns every speaker on the machine.
    out.u32ValidFrameCount = 0;
    out.u32BufferFlags = BUFFER_SILENT;
  } else if (!valid && !mixing && !flushing) {
    if (graph != nullptr && in.u32BufferFlags == BUFFER_SILENT) {
      graph->report_input_silence(frames);
    }
    // Silence in, silence out, and no work: the flag means the buffer's
    // contents are not to be read at all, whatever bytes happen to be there.
    out.u32ValidFrameCount = frames;
    out.u32BufferFlags = in.u32BufferFlags;
    if (meter != nullptr) meter->add(nullptr, channels_, frames);
  } else {
    // Null when the block is silence another output's sound is added to.
    const auto* input =
        valid ? reinterpret_cast<const float*>(in.pBuffer) : nullptr;
    auto* output = reinterpret_cast<float*>(out.pBuffer);
    const bool bypass = graph == nullptr || graph->is_passthrough();

    // Sound — not merely a block — has reached this instance.
    //
    // What this answers is whether the music is coming through the engine at
    // all (`EngineStatus::carried`), and on the machine that needed it every
    // other field said yes while the EQ did nothing: Windows had created the
    // engine in one of the output's effect slots and was playing through a
    // chain that slot is not in. That instance was handed blocks all the
    // same, marked valid and holding nothing but the noise of an idle
    // stream — a peak of about -180 dBFS — so "a block arrived" would have
    // called it healthy. A sample above -90 dBFS is sound; anything under it
    // is a stream nobody is playing through.
    //
    // Once per lock, and the scan stops at the first sample that settles it,
    // so the cost falls away as soon as music starts.
    if (!carried_told_ && input != nullptr) {
      const size_t samples = static_cast<size_t>(channels_) * frames;
      for (size_t at = 0; at < samples; ++at) {
        const float sample = input[at];
        if (sample > kSilenceFloor || sample < -kSilenceFloor) {
          carried_told_ = true;
          if (carried_ != nullptr) {
            carried_->store(true, std::memory_order_relaxed);
          }
          if (watcher_) {
            watcher_->say_it_carried();
          }
          break;
        }
      }
    }

    if (bypass && !mixing) {
      // The pointers this block was actually handed, not what the connection
      // descriptor said at lock time: an in-place APO is normally given one
      // buffer, but a host that hands it two on some block and one on the
      // next would otherwise get the previous block's audio.
      if (input != output) {
        std::memcpy(output, input,
                    sizeof(float) * static_cast<size_t>(channels_) * frames);
      }
    } else {
      const uint32_t channels = channels_;
      float* const* planes = planes_.data();
      for (uint32_t channel = 0; channel < channels; ++channel) {
        float* plane = planes[channel];
        if (input == nullptr) {
          std::memset(plane, 0, sizeof(float) * frames);
          continue;
        }
        const float* from = input + channel;
        for (uint32_t frame = 0; frame < frames; ++frame) {
          plane[frame] = from[static_cast<size_t>(frame) * channels];
        }
      }
      if (mixing) {
        if (split->mix(planes, frames, now.QuadPart) && watcher_) {
          watcher_->split_wake();
        }
        // The receiver's keep-alive stream is silent; audible raw input
        // arriving through the ring still means this engine carried sound.
        if (!carried_told_) {
          for (uint32_t channel = 0; channel < channels && !carried_told_; ++channel) {
            for (uint32_t frame = 0; frame < frames; ++frame) {
              const float sample = planes[channel][frame];
              if (sample > kSilenceFloor || sample < -kSilenceFloor) {
                carried_told_ = true;
                if (carried_) carried_->store(true, std::memory_order_relaxed);
                if (watcher_) watcher_->say_it_carried();
                break;
              }
            }
          }
        }
      }
      if (!bypass) {
        // Local and shared raw sound take this endpoint's full graph once.
        // Its existing handover owns any crossover; no receiver can make
        // main run another rack or wait for the receiver's graph to settle.
        graph->process(planes, frames);
        if (valid) {
          silence_flush_.heard(graph->latency_frames(),
                               sample_rate_.load(std::memory_order_relaxed));
        }
      }
      if (mixing) split->trim_output(planes, frames);
      for (uint32_t channel = 0; channel < channels; ++channel) {
        const float* plane = planes[channel];
        float* to = output + channel;
        for (uint32_t frame = 0; frame < frames; ++frame) {
          to[static_cast<size_t>(frame) * channels] = plane[frame];
        }
      }
    }
    out.u32ValidFrameCount = frames;
    out.u32BufferFlags = BUFFER_VALID;
    if (meter != nullptr) meter->add(output, channels_, frames);

    // Timed only here, where there was audio to do: a silent block costs
    // nothing and would only water the count down.
    if (timing_ != nullptr && frames > 0) {
      LARGE_INTEGER finished{};
      QueryPerformanceCounter(&finished);
      const uint32_t slowest = timing_->record(
          static_cast<uint64_t>(finished.QuadPart - started.QuadPart),
          ticks_per_second_, frames,
          sample_rate_.load(std::memory_order_relaxed));
      ++blocks_timed_;
      // A step at a time, a quarter of the period each: a handful of status
      // writes in a stream, never one per block.
      const uint32_t step = timing_step(slowest);
      if (step > timing_step_told_) {
        timing_step_told_ = step;
        if (watcher_) {
          watcher_->say_it_was_slow();
        }
      }
      if (graph != nullptr) {
        // The voice cleaner's late blocks, by what this graph added since it
        // was last read: three atomic loads and two stores.
        const uint32_t late = graph->voice_late();
        uint32_t added = 0;
        if (graph != voice_graph_) {
          voice_graph_ = graph;
        } else if (late > voice_seen_) {
          added = late - voice_seen_;
        }
        voice_seen_ = late;
        const uint64_t total = timing_->record_voice(added, graph->voice_hops());
        // Told at the first, second, fourth, eighth late block: a cleaner
        // falling behind shows in the status at once, a long stream of them
        // costs a handful of writes.
        if (total > voice_told_ && (voice_told_ == 0 || total >= voice_told_ * 2)) {
          voice_told_ = total;
          if (watcher_) {
            watcher_->say_it_was_slow();
          }
        }
      }
    }
  }

  // Always, on every path that reached the swap: this counter is the only
  // evidence the watcher has that a block which might have been holding an
  // older graph has finished with it, and a path that skipped it would stall
  // reclamation for as long as that path kept being taken.
  slot_.finish_block();
  // APOs have no caller-owned post-period hook. After all output samples are
  // written, ring only this endpoint's armed inference workers. The wake is
  // an atomic exchange and SetEvent: no wait, lock, allocation or inference,
  // and no second output's worker is reachable from the main graph.
  if (graph != nullptr) graph->wake_workers();
  if (graph != reported_graph_ && watcher_) {
    reported_graph_ = graph;
    watcher_->graph_adopted();
  }
}

}  // namespace fluideq_engine
