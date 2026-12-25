/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the player's two channels get of a file that has more.
 *
 * A tone of its own in each channel, so that what comes out can be asked
 * which speakers are in it and how loud. Each case that must hear a channel
 * stands beside one that must not: the same samples in a file that does not
 * name its speakers, where the centre is nowhere, as it was everywhere.
 */
#include "../src/decoders/any_decoder.h"
#include "../src/decoders/media_decoder.h"

#include "song_files.h"

#include <algorithm>

#ifdef _WIN32
#define NOMINMAX
#include <windows.h>

#include <objbase.h>
#endif

namespace {

using song_files::Channels;
using song_files::check;
using song_files::kRate;

constexpr double kPi = 3.14159265358979323846;
/** A tenth of a second: every tone below is a whole number of cycles in it. */
constexpr uint32_t kWindow = 4800;
constexpr uint32_t kFrames = kWindow * 4;
constexpr double kLevel = 0.25;
/** -3 dB. */
const double kPart = std::sqrt(0.5);

/** The tones, by speaker. */
enum Tone { L, R, C, LFE, BL, BR, SL, SR, kTones };
constexpr double kHertz[kTones] = {500, 700, 1100, 60, 1700, 2300, 3100, 4100};

Channels tones(std::initializer_list<Tone> speakers, double level = kLevel) {
  Channels channels;
  for (const Tone tone : speakers) {
    std::vector<float> samples(kFrames);
    for (uint32_t at = 0; at < kFrames; ++at) {
      samples[at] = static_cast<float>(
          level * std::sin(2.0 * kPi * kHertz[tone] * at / kRate));
    }
    channels.push_back(samples);
  }
  return channels;
}

/** Every channel the same tone in step: the most a fold can add up to. */
Channels together(size_t count) {
  return Channels(count, tones({L}, 1.0)[0]);
}

/** The file through a decoder, in the odd-sized pieces a player asks for. */
Channels read(const FeqDecoderOps& ops, const std::string& path,
              uint32_t channels = 2) {
  FeqDecoderInfo info{};
  info.channels = channels;
  void* handle = ops.open(ops.user, path.c_str(), &info);
  Channels out(channels);
  if (handle == nullptr) {
    return out;
  }
  constexpr uint32_t kPiece = 1237;
  std::vector<float> storage(static_cast<size_t>(channels) * kPiece);
  std::vector<float*> planes(channels);
  for (uint32_t channel = 0; channel < channels; ++channel) {
    planes[channel] = storage.data() + static_cast<size_t>(channel) * kPiece;
  }
  for (;;) {
    const uint32_t got = ops.read(ops.user, handle, planes.data(), kPiece);
    if (got == 0) {
      break;
    }
    for (uint32_t channel = 0; channel < channels; ++channel) {
      out[channel].insert(out[channel].end(), planes[channel],
                          planes[channel] + got);
    }
  }
  ops.close(ops.user, handle);
  return out;
}

/** How loud a tone is in a channel. */
double level_of(const std::vector<float>& samples, Tone tone) {
  if (samples.size() < kWindow * 2) {
    return -1.0;
  }
  double across = 0.0;
  double along = 0.0;
  for (uint32_t at = 0; at < kWindow; ++at) {
    const double angle = 2.0 * kPi * kHertz[tone] * at / kRate;
    across += samples[kWindow + at] * std::cos(angle);
    along += samples[kWindow + at] * std::sin(angle);
  }
  return 2.0 * std::hypot(across, along) / kWindow;
}

/** What each speaker is expected at on one side, as a share of its level. */
using Shares = std::vector<std::pair<Tone, double>>;

/** 16-bit files are within a step of it; the smallest share is far over. */
constexpr double kExact = 5e-4;
/** What a codec that throws sound away may be off by. */
constexpr double kLossy = 5e-3;

void expect(const std::vector<float>& side, const Shares& shares,
            const std::string& what, double off_by = kExact) {
  bool ok = side.size() == kFrames;
  for (const auto& [tone, share] : shares) {
    const double level = level_of(side, tone);
    if (std::fabs(level - share * kLevel) > off_by) {
      std::printf("       %.0f Hz: %.5f, wanted %.5f\n", kHertz[tone], level,
                  share * kLevel);
      ok = false;
    }
  }
  check(ok, what);
}

/** A 5.1 file folded: every speaker on its side, the voice on both. */
void expect_five_one(const Channels& heard, const std::string& what,
                     double off_by = kExact) {
  const double scale = 1.0 / (1.0 + 2.0 * kPart);
  const double part = kPart * scale;
  expect(heard[0],
         {{L, scale}, {R, 0}, {C, part}, {LFE, 0}, {BL, part}, {BR, 0}},
         what + ": the left has the front left, the centre and its surround",
         off_by);
  expect(heard[1],
         {{L, 0}, {R, scale}, {C, part}, {LFE, 0}, {BL, 0}, {BR, part}},
         what + ": the right has the front right, the centre and its surround",
         off_by);
}

/** The first two channels as they come, and nothing else. */
void expect_front_pair(const Channels& heard, const std::string& what) {
  expect(heard[0], {{L, 1}, {R, 0}, {C, 0}, {LFE, 0}, {BL, 0}, {BR, 0}},
         what + ": the left is the first channel");
  expect(heard[1], {{L, 0}, {R, 1}, {C, 0}, {LFE, 0}, {BL, 0}, {BR, 0}},
         what + ": the right is the second");
}

bool same(const std::vector<float>& heard, const std::vector<float>& wanted) {
  return heard.size() == wanted.size() &&
         std::memcmp(heard.data(), wanted.data(),
                     heard.size() * sizeof(float)) == 0;
}

std::vector<float> through_int16(const std::vector<float>& samples) {
  std::vector<float> out(samples.size());
  std::transform(samples.begin(), samples.end(), out.begin(), [](float value) {
    return static_cast<float>(song_files::to_int16(value)) / 32768.0f;
  });
  return out;
}

float loudest(const Channels& heard) {
  float most = 0.0f;
  for (const auto& side : heard) {
    for (const float sample : side) {
      most = std::max(most, std::fabs(sample));
    }
  }
  return most;
}

}  // namespace

/** `five-one.ogg`: half a second of the same six tones, by libvorbis. */
int main(int argc, char** argv) {
  if (argc < 2) {
    std::printf("usage: source_channels_test <five-one.ogg>\n");
    return 2;
  }
#ifdef _WIN32
  if (FAILED(CoInitializeEx(nullptr, COINIT_MULTITHREADED))) {
    return 1;
  }
#endif
  const song_files::Folder folder("fluideq-source-channels-test");
  const FeqDecoderOps ops = feq_decoder_ops();
  const Channels five_one = tones({L, R, C, LFE, BL, BR});

  std::printf("files that name their speakers\n");
  const std::string named =
      folder.write("named.wav", song_files::wav(five_one, 0x3F));
  expect_five_one(read(ops, named), "5.1 WAV");
  expect_five_one(read(ops, folder.write("side.wav",
                                         song_files::wav(five_one, 0x60F))),
                  "5.1 WAV with side surrounds");
  expect_five_one(
      read(ops, folder.write("short.wav",
                             song_files::wav(five_one, 0x3F, false))),
      "5.1 WAV in 16 bits");
  expect_five_one(
      read(ops, folder.write("named.flac", song_files::flac(five_one))),
      "5.1 FLAC");
  {
    Channels heard = read(ops, argv[1]);
    const float most = loudest(heard);
    // The file is as long as its last packet, and the check asks for a length.
    for (auto& side : heard) {
      side.resize(kFrames);
    }
    expect_five_one(heard, "5.1 Vorbis", kLossy);
    check(most < 0.5f, "5.1 Vorbis: nothing louder than what is in it");
  }
  {
    const Channels heard = read(
        ops, folder.write("seven.wav",
                          song_files::wav(tones({L, R, C, LFE, BL, BR, SL, SR}),
                                          0x63F)));
    const double scale = 1.0 / (1.0 + 3.0 * kPart);
    const double part = kPart * scale;
    expect(heard[0],
           {{L, scale}, {R, 0}, {C, part}, {BL, part}, {SL, part}, {SR, 0}},
           "7.1 WAV: the left has both of its surrounds");
    expect(heard[1],
           {{R, scale}, {L, 0}, {C, part}, {BR, part}, {SR, part}, {SL, 0}},
           "7.1 WAV: the right has both of its surrounds");
  }
  {
    const Channels heard = read(ops, named, 1);
    const double side = 0.5 / (1.0 + 2.0 * kPart);
    expect(heard[0],
           {{L, side}, {R, side}, {C, 2 * kPart * side}, {BL, kPart * side}},
           "5.1 WAV on one speaker: both sides together");
  }

  std::printf("a file that says otherwise\n");
  const Channels two_one = tones({L, R, LFE});
  const Channels tagged =
      read(ops, folder.write("tagged.flac", song_files::flac(two_one, "0xb")));
  expect(tagged[0], {{L, 1}, {R, 0}, {LFE, 0}},
         "2.1 FLAC by its tag: no bass effects in the left");
  const Channels untagged =
      read(ops, folder.write("untagged.flac", song_files::flac(two_one)));
  expect(untagged[0],
         {{L, 1 / (1 + kPart)}, {R, 0}, {LFE, kPart / (1 + kPart)}},
         "the same FLAC with no tag: the third channel is the centre");

  std::printf("files that do not name them (the control)\n");
  expect_front_pair(
      read(ops, folder.write("unnamed.wav", song_files::wav(five_one, 0))),
      "5.1 WAV with no mask");
  expect_front_pair(
      read(ops, folder.write("wrong.wav", song_files::wav(five_one, 0x3))),
      "5.1 WAV whose mask names two speakers");

#ifdef _WIN32
  std::printf("the platform's own decoder\n");
  expect_five_one(read(feq_media_decoder_ops(), named), "5.1 by Windows");
#endif

  std::printf("nothing goes over full scale\n");
  for (const auto& [count, mask] :
       {std::pair<size_t, uint32_t>{6, 0x3F}, {8, 0x63F}, {4, 0x33}}) {
    const float most = loudest(read(
        ops, folder.write("loud.wav",
                          song_files::wav(together(count), mask))));
    char what[96];
    std::snprintf(what, sizeof(what),
                  "%u channels at full scale in step reach %.6f",
                  static_cast<unsigned>(count), most);
    check(most <= 1.0f && most > 0.999f, what);
  }

  std::printf("one and two channels, sample for sample\n");
  const Channels pair = tones({L, R}, 0.9);
  const Channels single = {pair[0]};
  {
    const Channels heard =
        read(ops, folder.write("pair.wav", song_files::wav(pair, 0x3)));
    check(same(heard[0], pair[0]) && same(heard[1], pair[1]), "stereo WAV");
  }
  {
    const Channels heard =
        read(ops, folder.write("odd.wav", song_files::wav(pair, 0x4)));
    check(same(heard[0], pair[0]) && same(heard[1], pair[1]),
          "stereo WAV with a mask that makes no sense");
  }
  {
    const Channels heard =
        read(ops, folder.write("single.wav", song_files::wav(single, 0x4)));
    check(same(heard[0], pair[0]) && same(heard[1], pair[0]),
          "mono WAV, in both ears");
  }
  {
    const Channels heard =
        read(ops, folder.write("pair.flac", song_files::flac(pair)));
    check(same(heard[0], through_int16(pair[0])) &&
              same(heard[1], through_int16(pair[1])),
          "stereo FLAC");
  }
  {
    const Channels heard =
        read(ops, folder.write("single.flac", song_files::flac(single)));
    check(same(heard[0], through_int16(pair[0])) && same(heard[1], heard[0]),
          "mono FLAC, in both ears");
  }
  return song_files::finish();
}
