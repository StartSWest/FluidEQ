/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Linux engine without a sound server: a configuration folder, the
 * engine over a tone, and an edit to the folder heard in the tone — the
 * watcher's inotify wait, the shared resolver, the graph handover and the
 * status file, end to end. Then an output of six channels, and each one's
 * level as the display connection carries it to the app.
 *
 * Waits are on the status file being renamed into place (inotify), which the
 * watcher does after every publish; never on a clock. CTest's timeout is the
 * only bound, for a watcher that never wakes.
 */

#include <poll.h>
#include <sys/inotify.h>
#include <sys/socket.h>
#include <sys/un.h>
#include <unistd.h>

#include <array>
#include <cmath>
#include <cstring>
#include <cstdio>
#include <cstdlib>
#include <filesystem>
#include <fstream>
#include <memory>
#include <string>
#include <vector>

#include "../../dsp-core/tests/dsp_test_support.h"
#include "../engine/output_engine.h"

using feq_test::check;

namespace {

constexpr uint32_t kRate = 48000;
constexpr uint32_t kBlock = 480;
constexpr double kPi = 3.14159265358979323846;
const wchar_t* const kEndpoint = L"{F354B29C-4AAA-80C9-9D56-CB958C0C1F98}";

/** Writes aside and renames, as the app does. */
void publish(const std::string& dir, const std::string& name,
             const std::string& text) {
  const std::string aside = dir + "/." + name + ".tmp";
  std::ofstream(aside) << text;
  std::filesystem::rename(aside, dir + "/" + name);
}

struct Tone {
  double phase = 0.0;
  /** Plays `seconds` of a 1 kHz tone at 0.25 through `engine`; RMS of the last tenth. */
  double play(fluideq_linux::OutputEngine& engine, double seconds) {
    std::vector<float> left(kBlock);
    std::vector<float> right(kBlock);
    float* planes[2] = {left.data(), right.data()};
    const auto blocks = static_cast<uint32_t>(seconds * kRate / kBlock);
    const uint32_t measured_from = blocks - kRate / 10 / kBlock;
    double sum = 0.0;
    uint64_t count = 0;
    for (uint32_t b = 0; b < blocks; ++b) {
      for (uint32_t f = 0; f < kBlock; ++f) {
        const auto sample = static_cast<float>(0.25 * std::sin(phase));
        left[f] = sample;
        right[f] = sample;
        phase += 2.0 * kPi * 1000.0 / kRate;
      }
      engine.process(planes, kBlock);
      if (b >= measured_from) {
        for (uint32_t f = 0; f < kBlock; ++f) sum += left[f] * left[f];
        count += kBlock;
      }
    }
    return std::sqrt(sum / static_cast<double>(count));
  }
};

double decibels(double rms) { return 20.0 * std::log10(rms / (0.25 / std::sqrt(2.0))); }

/** Blocks until a status file is renamed into `root`. */
void await_status(int inotify) {
  alignas(inotify_event) char buffer[4096];
  for (;;) {
    pollfd wait{inotify, POLLIN, 0};
    ::poll(&wait, 1, -1);
    const ssize_t got = ::read(inotify, buffer, sizeof(buffer));
    for (ssize_t at = 0; at < got;) {
      const auto* event = reinterpret_cast<const inotify_event*>(buffer + at);
      if (event->len > 0 && std::string(event->name).rfind("status-", 0) == 0) {
        return;
      }
      at += static_cast<ssize_t>(sizeof(inotify_event) + event->len);
    }
  }
}

/** FL FR FC LFE BL BR. */
constexpr unsigned long kFiveOne = 0x3F;
constexpr uint32_t kSix = 6;
constexpr std::array<float, kSix> kLevels = {0.5f, 0.4f, 0.8f,
                                             0.2f, 0.1f, 0.3f};
const wchar_t* const kSurround = L"{0B1E5A77-51AA-4C0D-8E6F-6C4A2D9B7E10}";

/** FluidEQ's end of the display connection (`engineAnalysisPipe.ts`). */
class Display {
 public:
  explicit Display(const std::string& path)
      : listening_(::socket(AF_UNIX, SOCK_STREAM | SOCK_CLOEXEC, 0)) {
    sockaddr_un address{};
    address.sun_family = AF_UNIX;
    std::memcpy(address.sun_path, path.c_str(), path.size() + 1);
    check(::bind(listening_, reinterpret_cast<sockaddr*>(&address),
                 sizeof(address)) == 0 &&
              ::listen(listening_, 1) == 0,
          "the display's socket is there before the engine is");
  }
  ~Display() {
    if (engine_ >= 0) ::close(engine_);
    ::close(listening_);
  }
  Display(const Display&) = delete;
  Display& operator=(const Display&) = delete;

  /** The engine's greeting. It connects once by itself, as it is made. */
  bool greeted() {
    engine_ = ::accept(listening_, nullptr, nullptr);
    return engine_ >= 0 && all(hello.data(), hello.size(), false);
  }

  /** One request, and its answer: empty where the engine has none. */
  std::vector<unsigned char> ask(unsigned char command) {
    uint32_t size = 0;
    const bool is_answered = all(&command, 1, true) &&
                             all(&size, sizeof(size), false) && size <= 4096;
    check(is_answered, "the engine answers a request");
    if (!is_answered) return {};
    std::vector<unsigned char> answer(size);
    check(size == 0 || all(answer.data(), size, false), "with all its bytes");
    return answer;
  }

  std::array<unsigned char, 44> hello{};

 private:
  bool all(void* data, size_t size, bool writing) {
    auto* bytes = static_cast<unsigned char*>(data);
    size_t done = 0;
    while (done < size) {
      const ssize_t moved =
          writing ? ::send(engine_, bytes + done, size - done, MSG_NOSIGNAL)
                  : ::recv(engine_, bytes + done, size - done, 0);
      if (moved <= 0) return false;
      done += static_cast<size_t>(moved);
    }
    return true;
  }

  int listening_;
  int engine_ = -1;
};

/** Blocks of each channel at its own level, the sign turning every 48 frames. */
void play_levels(fluideq_linux::OutputEngine& engine, int blocks) {
  std::array<std::vector<float>, kSix> channels;
  float* planes[kSix] = {};
  for (uint32_t channel = 0; channel < kSix; ++channel) {
    channels[channel].resize(kBlock);
    planes[channel] = channels[channel].data();
  }
  for (int block = 0; block < blocks; ++block) {
    for (uint32_t channel = 0; channel < kSix; ++channel) {
      for (uint32_t frame = 0; frame < kBlock; ++frame) {
        channels[channel][frame] =
            frame / 48 % 2 == 0 ? kLevels[channel] : -kLevels[channel];
      }
    }
    engine.process(planes, kBlock);
  }
}

/**
 * Six channels, each at a level no other has, through a preamp of -6 dB: what
 * the display is told is every channel apart, after the graph, with the
 * stream's own mask.
 */
void test_channel_levels(const std::string& socket, const std::string& config) {
  publish(config, "config.txt", "Preamp: -6 dB\n");
  Display display(socket);
  fluideq_linux::OutputEngine engine(
      fluideq_engine::Endpoint{kSurround, L"Test surround"},
      fluideq_linux::OutputFormat{kRate, kSix, kFiveOne, 1024});
  check(display.greeted(), "the engine greets the display");
  check((display.hello[39] & 4) != 0,
        "an output of six channels offers their levels");

  // Nobody looked until now, so nothing was kept: the first answer is empty.
  play_levels(engine, 4);
  check(display.ask(4).empty(), "nothing is kept while nobody looks");

  // Enough blocks for the preamp to have come to rest, then a fresh stretch.
  play_levels(engine, 50);
  display.ask(4);
  play_levels(engine, 10);
  const std::vector<unsigned char> packet = display.ask(4);
  check(packet.size() == 76, "then a reading of every channel");
  if (packet.size() == 76) {
    std::array<uint32_t, 3> words{};
    std::array<float, 8> peak{};
    std::array<float, 8> rms{};
    std::memcpy(words.data(), packet.data(), sizeof(words));
    std::memcpy(peak.data(), packet.data() + 12, sizeof(peak));
    std::memcpy(rms.data(), packet.data() + 44, sizeof(rms));
    check(words[0] == 0x4c514546 && words[1] == kSix && words[2] == kFiveOne,
          "named as the app reads it, with the stream's channels and mask");
    const float half = std::pow(10.0f, -6.0f / 20.0f);
    bool own = true;
    for (uint32_t channel = 0; channel < kSix; ++channel) {
      own = own && std::fabs(peak[channel] - kLevels[channel] * half) < 2e-3f &&
            std::fabs(rms[channel] - kLevels[channel] * half) < 2e-3f;
    }
    check(own, "each channel at its own level, as its speaker is given it");
    check(peak[6] == 0.0f && peak[7] == 0.0f,
          "and nothing for the channels the output has not got");
    std::printf("  six channels after -6 dB: %.3f %.3f %.3f %.3f %.3f %.3f\n",
                peak[0], peak[1], peak[2], peak[3], peak[4], peak[5]);
  }
  engine.retire();
}

}  // namespace

int main() {
  char pattern[] = "/tmp/fluideq-engine-test-XXXXXX";
  const std::string root = mkdtemp(pattern);
  setenv("FLUIDEQ_ENGINE_ROOT", root.c_str(), 1);
  // Where the engine looks for the display's socket.
  setenv("XDG_RUNTIME_DIR", root.c_str(), 1);
  const std::string config = root + "/config";
  std::filesystem::create_directories(config);
  publish(config, "config.txt", "Preamp: -6 dB\n");

  const int inotify = inotify_init1(IN_CLOEXEC);
  inotify_add_watch(inotify, root.c_str(), IN_MOVED_TO);

  const std::string socket = root + "/fluideq-analysis.sock";
  auto display = std::make_unique<Display>(socket);
  fluideq_linux::OutputEngine engine(
      fluideq_engine::Endpoint{kEndpoint, L"Test output"},
      fluideq_linux::OutputFormat{kRate, 2, 0x3, 1024});
  // An output of two has no channels the window cannot already tell apart.
  check(display->greeted() && (display->hello[39] & 7) == 3,
        "an output of two channels offers no channel levels");
  display.reset();
  std::filesystem::remove(socket);
  Tone tone;
  const double first = decibels(tone.play(engine, 0.5));
  check(std::abs(first + 6.0) < 0.1, "the configuration's preamp is heard");
  std::printf("  preamp -6 dB: measured %.2f dB\n", first);

  // An edit while the tone plays: heard once the watcher has published it.
  publish(config, "config.txt", "Preamp: 0 dB\nFilter: ON PK Fc 1000 Hz Gain 6 dB Q 1\n");
  double after = first;
  for (int wake = 0; wake < 8 && std::abs(after - 6.0) > 0.1; ++wake) {
    await_status(inotify);
    after = decibels(tone.play(engine, 0.2));
  }
  check(std::abs(after - 6.0) < 0.1, "an edit to the folder is heard");
  std::printf("  +6 dB at 1 kHz: measured %.2f dB\n", after);

  const std::string status =
      root + "/status-" + "{F354B29C-4AAA-80C9-9D56-CB958C0C1F98}" + ".json";
  check(std::filesystem::exists(status), "the output's status is there");
  engine.retire();
  std::ifstream in(status);
  const std::string text((std::istreambuf_iterator<char>(in)),
                         std::istreambuf_iterator<char>());
  check(text.find("\"locked\":false") != std::string::npos,
        "and says the output is let go once the engine is");

  test_channel_levels(socket, config);

  ::close(inotify);
  std::filesystem::remove_all(root);
  if (feq_test::g_failures > 0) {
    std::printf("%d failure(s)\n", feq_test::g_failures);
    return 1;
  }
  std::printf("output engine: all checks passed\n");
  return 0;
}
