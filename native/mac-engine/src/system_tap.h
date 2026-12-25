/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every other process's sound, through the engine, to the output.
 *
 * A Core Audio process tap (macOS 14.2 and later) takes what every process
 * plays — every process but this one, or the engine would hear itself and
 * feed back — and, muted-when-tapped, silences the originals for as long as
 * somebody is reading the tap. A private aggregate device puts
 * that tap in as input and the real output as output, so one I/O cycle reads
 * the sound, runs the graph, and plays the result. An output that has inputs
 * of its own, as an audio interface does, brings them along, ahead of the
 * tap: `tap_input.h` tells the two apart.
 *
 * There are two taps, and which one is the output's doing. A stereo mix of
 * everything, wherever it was going, is what an output of two channels takes,
 * Bluetooth above all, where a tap of the output's own stream crackles
 * (measured on AirPods by another app). An output with more channels is tapped
 * at the stream its speakers are in (`output_speakers.h`), whose format the
 * tap then has: a film's centre and surrounds arrive each in its own channel,
 * and a song at the level it was played. That tap hears what is sent to this output
 * alone, so an app playing to another by its own choice stays there, as on
 * Windows. Where it cannot be had, the stereo mix is taken as before.
 *
 * Both objects belong to this process: if it exits, however it exits, macOS
 * removes them and the sound goes straight to the speakers again. That is the
 * property that makes it safe to run: the worst this engine can do is stop.
 * And muted-when-tapped means muted while read: with the device paused, the
 * originals play as they are, which is what lets the device rest whenever
 * nothing is playing.
 *
 * Hearing the tap needs macOS's "Screen & System Audio Recording" permission,
 * and macOS asks it of the app responsible for this process, not of this
 * process: FluidEQ once installed, and in development whatever started
 * `pnpm dev`. Seen in the system log on 2026-09-21: coreaudiod checked
 * `kTCCServiceScreenCapture` for the engine, attributed it to Terminal, and
 * was allowed. What a refused tap does has not been observed yet; `carried`
 * is what would show it, and the controller taps only while there is work to
 * do. Quitting FluidEQ always gives the sound back.
 */
#ifndef FLUIDEQ_MAC_ENGINE_SYSTEM_TAP_H
#define FLUIDEQ_MAC_ENGINE_SYSTEM_TAP_H

#include <CoreAudio/CoreAudio.h>

#include <array>
#include <atomic>
#include <cstdint>
#include <functional>
#include <string>
#include <vector>

#include "output_speakers.h"
#include "speaker_layout.h"
#include "surround_sound.h"

namespace fluideq_mac {

class Engine;

class SystemTap {
 public:
  /**
   * `news` runs on the I/O thread: once per `start`, when sound — not merely
   * a block — first comes through the tap, and whenever what plays turns from
   * stereo to surround or back. It may only wake somebody.
   */
  SystemTap(Engine& engine, std::function<void()> news);
  ~SystemTap();
  SystemTap(const SystemTap&) = delete;
  SystemTap& operator=(const SystemTap&) = delete;

  /**
   * Control thread. The tap and the engine's device for `output`, made and
   * ready, with no audio running yet: `resume` starts it. `speakers` is how
   * the output is set up; `layout` says afterwards what was had of it.
   */
  bool start(AudioObjectID output, const OutputSpeakers& speakers,
             std::string& error);

  /**
   * Control thread. Everything else's sound, processed, to the output — or
   * back to the output untouched, from `pause`, which returns once the I/O
   * thread has left the engine. Paused while nothing plays: a running device
   * keeps the Mac from sleeping and spends the rack's work on silence.
   */
  bool resume(std::string& error);
  void pause() noexcept;
  bool playing() const noexcept { return playing_; }

  /**
   * Control thread. The sound goes straight to the output again. Returns
   * once the I/O thread has left the engine for good, so the caller may
   * free what it was running.
   */
  void stop() noexcept;

  bool running() const noexcept { return aggregate_ != kAudioObjectUnknown; }
  AudioObjectID output() const noexcept { return output_; }
  /** The aggregate device's clock, in Hz, once started. */
  double sample_rate() const noexcept;
  /** The channels the engine is given, which its graphs are built for. */
  const SpeakerLayout& layout() const noexcept { return layout_; }
  /** For the log, on an output with more channels than two: how it is had. */
  const std::string& note() const noexcept { return note_; }
  /**
   * The channels of each stream the engine's device takes in, in order: the
   * output's own inputs, then the tap. For the log.
   */
  std::string inputs() const;
  /** What plays now reaches a speaker past the front pair. Any thread. */
  bool surround_playing() const noexcept { return surround_.playing(); }

  /**
   * Sound has come through the tap since it started: a sample above -90 dBFS
   * (`EngineStatus::carried`). A tap macOS has not allowed to hear anything
   * delivers silence — the Windows effect's threshold, where an idle stream
   * measured about -180 dBFS — so this is what tells a working engine from
   * one reading nothing.
   */
  bool carried() const noexcept {
    return carried_.load(std::memory_order_relaxed);
  }

 private:
  static OSStatus io_proc(AudioObjectID device, const AudioTimeStamp* now,
                          const AudioBufferList* input,
                          const AudioTimeStamp* input_time,
                          AudioBufferList* output,
                          const AudioTimeStamp* output_time, void* context);

  /** The tap and the device it is read through, for one way of tapping. */
  bool open(AudioObjectID output, const SpeakerLayout& layout, long stream,
            std::string& error);
  /** Both gone, whichever of them there was. */
  void close() noexcept;

  /** The I/O thread. No allocation, lock, system call or throw. */
  void render(const AudioBufferList* input, AudioBufferList* output) noexcept;

  Engine& engine_;
  std::function<void()> news_;
  std::atomic<bool> carried_{false};
  AudioObjectID tap_ = kAudioObjectUnknown;
  /** The tap's share of the device's input channels (`tap_input.h`). */
  uint32_t tap_channels_ = 0;
  AudioObjectID aggregate_ = kAudioObjectUnknown;
  AudioDeviceIOProcID proc_ = nullptr;
  bool playing_ = false;
  AudioObjectID output_ = kAudioObjectUnknown;
  SpeakerLayout layout_;
  std::string note_;
  /** Where in the output the tapped stream begins (`tap_output.h`). */
  uint32_t first_channel_ = 0;
  SurroundSound surround_;
  /**
   * A row a channel (`SpeakerLayout`), the engine's first, sized at start to
   * the largest buffer the device uses.
   */
  std::vector<float> scratch_;
  std::array<float*, kMostChannels> planar_{};
  uint32_t capacity_ = 0;
};

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_SYSTEM_TAP_H
