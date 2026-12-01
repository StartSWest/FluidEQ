/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * `create_audio_backend` for Linux: PipeWire when this session runs it,
 * ALSA otherwise, the unsupported stub only when neither library exists.
 */

#include <cstdio>
#include <cstdlib>
#include <string>

#include "../compat/sound_server.h"
#include "pipewire_backend.h"

/**
 * The shared stub (`dsp-host/src/platform/unsupported_backend.cpp`),
 * compiled on Linux with its factory renamed to this (linux/CMakeLists.txt),
 * so it stays the last resort without a line of it changing.
 */
std::unique_ptr<IAudioOutputBackend> create_unsupported_audio_backend(
    const FeqBackendHooks& hooks);

namespace {

/**
 * A machine with no output at all, on a machine that has one: the Linux
 * side of `FLUIDEQ_DSP_NO_ENDPOINT` (`wasapi_backend.cpp` says why it is an
 * environment variable and never a build flag). `smoke-native-dsp.ts` uses
 * it as the positive control for its silent-machine skip; without it that
 * control failed on Linux and every smoke script after it never ran.
 */
class AbsentBackend final : public IAudioOutputBackend {
 public:
  bool open(FeqBackendFormat& negotiated, std::string& error) override {
    (void)negotiated;
    error = "no default output device";
    return false;
  }
  bool endpoint_absent() const override { return true; }
  bool start(std::string& error) override {
    error = "no default output device";
    return false;
  }
  void close() override {}
  bool is_open() const override { return false; }
  bool is_running() const override { return false; }
  FeqBackendStats stats() const override { return {}; }
  const char* name() const override { return "absent"; }
};

bool forced_absent() {
  const char* value = std::getenv("FLUIDEQ_DSP_NO_ENDPOINT");
  return value != nullptr && value[0] == '1';
}

}  // namespace

std::unique_ptr<IAudioOutputBackend> create_audio_backend(
    const FeqBackendHooks& hooks) {
  if (forced_absent()) {
    return std::make_unique<AbsentBackend>();
  }
  std::string pipewire_why = "PipeWire is not running for this user";
  if (fluideq_linux::pipewire_running()) {
    if (auto backend = fluideq_linux::make_pipewire_backend(hooks, pipewire_why)) {
      return backend;
    }
  }
  std::string alsa_why;
  if (auto backend = fluideq_linux::make_alsa_backend(hooks, alsa_why)) {
    return backend;
  }
  std::fprintf(stderr, "FluidEQ-DSP: no audio output: %s; %s\n",
               pipewire_why.c_str(), alsa_why.c_str());
  return create_unsupported_audio_backend(hooks);
}
