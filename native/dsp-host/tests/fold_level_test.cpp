/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song with more than two channels plays at its own level, and no louder
 * than full scale.
 *
 * Its channels hold steady values rather than music, so that what comes out
 * over what went in is the gain itself, frame by frame: where it is, how fast
 * it moves and that it never comes back up. Beside every "never over" is the
 * same fold without its level, which is.
 */
#include "../src/decoders/any_decoder.h"
#include "../src/decoders/fold_level.h"

#include "song_files.h"

#include <algorithm>

namespace {

using song_files::Channels;
using song_files::check;
using song_files::kRate;

/** The left's most in 5.1: itself, and its centre and surround at -3 dB. */
const double kMost = 1.0 + 2.0 * std::sqrt(0.5);
constexpr uint32_t kFiveOne = 0x3F;

struct Part {
  double seconds;
  double value;
};

/** Six channels in step, each part at one value. */
Channels steady(std::initializer_list<Part> parts) {
  std::vector<float> samples;
  for (const Part& part : parts) {
    samples.insert(samples.end(),
                   static_cast<size_t>(part.seconds * kRate),
                   static_cast<float>(part.value));
  }
  return Channels(6, samples);
}

/** What the fold is with no level of its own. */
std::vector<float> fold_of(const Channels& song) {
  const ChannelMap map(layout_from_mask(6, kFiveOne), 2);
  std::vector<float> left(song[0].size());
  std::vector<float> right(song[0].size());
  float* out[2] = {left.data(), right.data()};
  map.write(out, 0, static_cast<uint32_t>(left.size()),
            [&](uint32_t frame, uint32_t channel) {
              return song[channel][frame];
            });
  return left;
}

/** One open file, in the odd-sized pieces a player asks for. */
class Playing {
 public:
  Playing(const std::string& path, double trim_db)
      : next_{trim_db}, ops_(feq_decoder_ops(&next_)) {
    FeqDecoderInfo info{};
    info.channels = 2;
    handle_ = ops_.open(ops_.user, path.c_str(), &info);
  }
  ~Playing() {
    if (handle_ != nullptr) {
      ops_.close(ops_.user, handle_);
    }
  }
  Playing(const Playing&) = delete;
  Playing& operator=(const Playing&) = delete;

  /** The left, up to `most` frames or the end of the file. */
  std::vector<float> read(size_t most = SIZE_MAX) {
    constexpr uint32_t kPiece = 1237;
    std::vector<float> left(kPiece);
    std::vector<float> right(kPiece);
    float* planes[2] = {left.data(), right.data()};
    std::vector<float> heard;
    while (handle_ != nullptr && heard.size() < most) {
      const auto asked = static_cast<uint32_t>(
          std::min<size_t>(kPiece, most - heard.size()));
      const uint32_t got = ops_.read(ops_.user, handle_, planes, asked);
      heard.insert(heard.end(), left.begin(), left.begin() + got);
      if (got < asked) {
        break;
      }
    }
    return heard;
  }

  bool seek(double seconds) {
    return ops_.seek(ops_.user, handle_,
                     static_cast<uint64_t>(seconds * kRate)) != 0;
  }

 private:
  FeqFileToOpen next_;
  FeqDecoderOps ops_;
  void* handle_ = nullptr;
};

float loudest(const std::vector<float>& samples) {
  float most = 0.0f;
  for (const float sample : samples) {
    most = std::max(most, std::fabs(sample));
  }
  return most;
}

/** The gain each frame was played at. */
std::vector<double> gains(const std::vector<float>& heard,
                          const std::vector<float>& fold) {
  std::vector<double> out;
  for (size_t at = 0; at < heard.size() && at < fold.size(); ++at) {
    out.push_back(static_cast<double>(heard[at]) / fold[at]);
  }
  return out;
}

double at_second(const std::vector<double>& gain, double seconds) {
  const auto at = static_cast<size_t>(seconds * kRate);
  return at < gain.size() ? gain[at] : -1.0;
}

bool about(double value, double wanted) {
  return std::fabs(value - wanted) < 1e-5;
}

/** The most it goes up, and down, from one frame to the next. */
std::pair<double, double> steps(const std::vector<double>& gain) {
  double up = 0.0;
  double down = 0.0;
  for (size_t at = 1; at < gain.size(); ++at) {
    up = std::max(up, gain[at] - gain[at - 1]);
    down = std::max(down, gain[at - 1] - gain[at]);
  }
  return {up, down};
}

/** A steady value divided by itself is off by a float's rounding. */
constexpr double kRounding = 5e-7;

}  // namespace

int main() {
  const song_files::Folder folder("fluideq-fold-level-test");

  std::printf("a song whose channels never add up to full scale\n");
  {
    // 0.35 in six channels is 0.84 on each side, and its first sample, a step
    // from nothing, peaks a tenth over that between samples.
    const Channels song = steady({{2.5, 0.35}, {1.5, 0.1}});
    const std::string path =
        folder.write("fits.wav", song_files::wav(song, kFiveOne));
    const std::vector<float> fold = fold_of(song);
    const std::vector<float> heard = Playing(path, 0.0).read();
    check(heard.size() == fold.size() &&
              std::memcmp(heard.data(), fold.data(),
                          fold.size() * sizeof(float)) == 0,
          "is its own fold, sample for sample, all of it");
  }

  std::printf("a loud passage nobody has measured\n");
  const Channels surprise = steady({{4.0, 0.3}, {1.0, 1.0}, {3.0, 0.3}});
  const std::string surprise_path =
      folder.write("surprise.wav", song_files::wav(surprise, kFiveOne));
  const std::vector<float> surprise_fold = fold_of(surprise);
  {
    check(loudest(surprise_fold) > 2.4f, "the control: the fold is over");
    const std::vector<float> heard = Playing(surprise_path, 0.0).read();
    const std::vector<double> gain = gains(heard, surprise_fold);
    check(heard.size() == surprise_fold.size(), "every frame of it");
    check(at_second(gain, 0.0) == 1.0 && at_second(gain, 2.9) == 1.0,
          "at its own level until a second before");
    check(about(at_second(gain, 4.0), 1.0 / kMost) &&
              about(at_second(gain, 7.9), 1.0 / kMost),
          "down by the passage's first frame, and it stays");
    const auto [up, down] = steps(gain);
    // The whole way down in a second, a frame at a time.
    const double slope = (1.0 - 1.0 / kMost) / kRate;
    check(up <= kRounding && down <= slope + kRounding,
          "never up, and never faster than the second it has");
    check(loudest(heard) <= 1.0f && loudest(heard) > 0.99f,
          "at full scale in the passage and never over");
  }
  {
    // 0.6 in six channels is 1.45: down by what it asks and no more.
    const Channels song = steady({{2.0, 0.2}, {2.0, 0.6}});
    const std::string path =
        folder.write("partly.wav", song_files::wav(song, kFiveOne));
    const std::vector<float> heard = Playing(path, 0.0).read();
    // The step up to it peaks a little over the value it settles at.
    check(loudest(heard) <= 1.0f && loudest(heard) > 0.9f,
          "a smaller one takes only its own share");
  }

  std::printf("a song that has been measured\n");
  {
    const double trim_db = -20.0 * std::log10(kMost);
    const std::vector<double> gain =
        gains(Playing(surprise_path, trim_db).read(), surprise_fold);
    const auto [up, down] = steps(gain);
    check(gain.size() == surprise_fold.size() &&
              about(gain[0], 1.0 / kMost) && up <= kRounding &&
              down <= kRounding,
          "is at one gain from its first sample to its last");
  }
  {
    const std::vector<double> gain =
        gains(Playing(surprise_path, -60.0).read(), surprise_fold);
    check(about(gain[0], 1.0 / kMost),
          "never under what channels at full scale could ask");
    check(at_second(gains(Playing(surprise_path, 6.0).read(), surprise_fold),
                    0.0) == 1.0,
          "nor over its own level");
  }

  std::printf("a jump\n");
  {
    Playing playing(surprise_path, 0.0);
    playing.read(kRate);
    bool ok = playing.seek(4.5);
    const std::vector<float> heard = playing.read(kRate);
    check(ok && loudest(heard) <= 1.0f && loudest(heard) > 0.99f,
          "into the loud passage is under full scale from its first frame");
    ok = playing.seek(0.5);
    const std::vector<float> back = playing.read(kRate);
    check(ok && back.size() == kRate &&
              about(back[0] / surprise_fold[0], 1.0 / kMost) &&
              about(back.back() / surprise_fold[0], 1.0 / kMost),
          "and back out of it does not turn the song up again");
  }

  std::printf("the ends\n");
  {
    // Shorter than the second read ahead, and exactly one read of the decoder.
    for (const size_t frames : {size_t{1}, size_t{4096}, size_t{20000}}) {
      Channels song = steady({{1.0, 1.0}});
      for (auto& channel : song) {
        channel.resize(frames);
      }
      const std::vector<float> heard =
          Playing(folder.write("short.wav", song_files::wav(song, kFiveOne)),
                  0.0)
              .read();
      check(heard.size() == frames && loudest(heard) <= 1.0f,
            std::to_string(frames) + " frames, all of them");
    }
  }

  std::printf("the trim of a measured peak\n");
  check(fold_trim_db(-2.0, kMost) == 0.0 && fold_trim_db(0.0, kMost) == 0.0,
        "none under full scale");
  check(std::fabs(fold_trim_db(3.0, kMost) + 3.0) < 1e-12, "its excess over it");
  check(std::fabs(fold_trim_db(30.0, kMost) + 20.0 * std::log10(kMost)) < 1e-12,
        "and no more than the fold can reach");
  return song_files::finish();
}
