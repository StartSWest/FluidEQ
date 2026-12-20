/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Auto normalize's level for an edit reaches the Mac engine.
 *
 * The effect's own tests prove the level is right (`level_*_test.cpp`, run
 * here too). What they cannot see is whether this engine asks for it: before
 * 3.0 reached the Mac it built and published every graph without a word to
 * the level's code, and nothing failed — a preset switch simply dipped and
 * climbed back for half a minute. So this plays music through the real
 * engine, edits the EQ and reads what the engine says it did.
 */
#include <fcntl.h>
#include <unistd.h>

#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <filesystem>
#include <fstream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

#include "engine.h"
#include "graph_test_support.h"
#include "posix_path.h"

using fluideq_engine_test::report;

namespace {

struct Configuration {
  std::filesystem::path root;
  Configuration() {
    std::string pattern =
        (std::filesystem::temp_directory_path() / "fluideq-mac-level-XXXXXX")
            .string();
    const char* made = ::mkdtemp(pattern.data());
    if (made == nullptr) throw std::runtime_error("could not create test config");
    root = made;
  }
  ~Configuration() { std::filesystem::remove_all(root); }
  void write(const std::string& name, const std::string& text) const {
    std::ofstream file(root / name);
    file << text;
    if (!file) throw std::runtime_error("could not write test config");
  }
};

const fluideq_engine::Endpoint kOutput{
    L"{AAAAAAAA-1111-2222-3333-444455556666}", L"A"};
constexpr fluideq_mac::EngineFormat kFormat{48000, 480};

/** The app's own shape of file: the curve's preamp, the switch, the curve. */
std::string curve(const char* auto_normalize, int bass_db) {
  return "Preamp: -" + std::to_string(bass_db) + " dB\nFluidEQAutoPreamp: " +
         auto_normalize + "\nFilter: ON LSC Fc 120 Hz Gain " +
         std::to_string(bass_db) + " dB Q 0.7\n";
}

/** Bass and voice together at a level music has, for `seconds`. */
void play(fluideq_mac::Engine& engine, double seconds, uint64_t& at) {
  std::vector<float> left(kFormat.max_frames);
  std::vector<float> right(kFormat.max_frames);
  float* planes[2] = {left.data(), right.data()};
  const auto blocks = static_cast<uint32_t>(
      seconds * kFormat.sample_rate / kFormat.max_frames);
  const double step = 2.0 * 3.14159265358979323846 / kFormat.sample_rate;
  for (uint32_t block = 0; block < blocks; ++block) {
    for (uint32_t frame = 0; frame < kFormat.max_frames; ++frame, ++at) {
      const double t = static_cast<double>(at) * step;
      const auto sample = static_cast<float>(
          0.2 * std::sin(60.0 * t) + 0.1 * std::sin(440.0 * t) +
          0.05 * std::sin(3100.0 * t));
      left[frame] = sample;
      right[frame] = sample;
    }
    engine.process(planes, kFormat.max_frames);
  }
}

/** What the engine wrote to the app's log while `work` ran. */
template <typename Work>
std::string said_during(const Configuration& config, Work work) {
  const std::string path = (config.root / "said.txt").string();
  std::fflush(stderr);
  const int kept = ::dup(STDERR_FILENO);
  const int file = ::open(path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0600);
  if (kept < 0 || file < 0) throw std::runtime_error("could not capture the log");
  ::dup2(file, STDERR_FILENO);
  ::close(file);
  try {
    work();
  } catch (...) {
    std::fflush(stderr);
    ::dup2(kept, STDERR_FILENO);
    ::close(kept);
    throw;
  }
  std::fflush(stderr);
  ::dup2(kept, STDERR_FILENO);
  ::close(kept);
  std::ifstream in(path);
  std::stringstream text;
  text << in.rdbuf();
  return text.str();
}

/**
 * An edit made while music plays: the engine's log, from the edit to the
 * level being settled.
 */
std::string an_edit_with(const char* auto_normalize) {
  Configuration config;
  config.write("config.txt", curve(auto_normalize, 3));
  fluideq_mac::Engine engine(
      fluideq_engine::wide_path(config.root.string()), nullptr);
  CHECK(engine.reload(kOutput, kFormat).processing);
  engine.settle_level();
  uint64_t at = 0;
  // More than the ten seconds a level is judged on.
  play(engine, 12.0, at);
  config.write("config.txt", curve(auto_normalize, 9));
  return said_during(config, [&] {
    CHECK(engine.reload(kOutput, kFormat).rebuilt);
    // The new graph plays before its level is worked out, as it does live.
    play(engine, 0.1, at);
    engine.settle_level();
    play(engine, 0.5, at);
  });
}

void an_edit_gets_its_level_from_the_music_just_heard() {
  const std::string said = an_edit_with("ON");
  // The effect's own sentence for a level worked out by replaying the music.
  CHECK(said.find(" s of music") != std::string::npos);
  CHECK(said.find("level prediction") == std::string::npos);
}

void with_auto_normalize_off_no_level_is_worked_out() {
  // The control beside it: the same edit, the same music, and nothing to
  // send, so the sentence above is the level's and not every edit's.
  const std::string said = an_edit_with("OFF");
  CHECK(said.find(" s of music") == std::string::npos);
}

void an_engine_asked_to_stop_leaves_the_level_owed() {
  Configuration config;
  config.write("config.txt", curve("ON", 3));
  fluideq_mac::Engine engine(
      fluideq_engine::wide_path(config.root.string()), nullptr);
  bool stopping = false;
  engine.give_way_to([&stopping] { return stopping; }, [] { return false; });
  engine.reload(kOutput, kFormat);
  uint64_t at = 0;
  play(engine, 12.0, at);
  config.write("config.txt", curve("ON", 9));
  stopping = true;
  const std::string stopped = said_during(config, [&] {
    engine.reload(kOutput, kFormat);
    play(engine, 0.1, at);
    engine.settle_level();
  });
  CHECK(stopped.find(" s of music") == std::string::npos);
  // And it is still owed: the next call, with nothing in the way, pays it.
  stopping = false;
  const std::string resumed =
      said_during(config, [&] { engine.settle_level(); });
  CHECK(resumed.find(" s of music") != std::string::npos);
}

}  // namespace

int main() {
  an_edit_gets_its_level_from_the_music_just_heard();
  with_auto_normalize_off_no_level_is_worked_out();
  an_engine_asked_to_stop_leaves_the_level_owed();
  return report();
}
