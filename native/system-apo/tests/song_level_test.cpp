/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// Louder music and the level: one step down that goes a little further than
// it was asked and gives the rest back, and a song that is turned down once,
// the first time it is heard, and plays at its level from then on (Ivan,
// 2026-12-14: "a song starts at nice volume and I jump ahead to a hard part
// and the volume lowers and lowers"). `song_level_memory.h`, and
// `kLouderMarginDb` in output_guard.cpp.

#include "../src/output_guard.h"
#include "../src/song_level_memory.h"
#include "graph_test_support.h"
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

using namespace fluideq_engine_test;
using fluideq_engine::OutputGuard;
using fluideq_engine::SongLevelMemory;
using fluideq_engine::library_song;

namespace {

constexpr uint64_t kSong = 0x1111;
constexpr uint64_t kOtherSong = 0x2222;
constexpr uint64_t kChain = 0xABCDEF0123456789ull;
constexpr uint64_t kOtherChain = 0x1234567899999999ull;

/** What a 1 kHz tone of this amplitude asks of the level: -1 dBTP under it. */
double need_of(double amplitude) { return std::min(0.0, -1.0 - 20.0 * std::log10(amplitude)); }

uint32_t g_at = 0;

/** `seconds` of a tone through the guard; the level it is left at. */
double play(OutputGuard& guard, double amplitude, double seconds) {
  const auto frames = static_cast<uint32_t>(seconds * kRate);
  std::vector<std::vector<float>> audio(2, tone(1000, amplitude, frames, g_at));
  g_at += frames;
  for (uint32_t offset = 0; offset < frames; offset += 480) {
    float* planes[] = {audio[0].data() + offset, audio[1].data() + offset};
    guard.process(planes, std::min<uint32_t>(480, frames - offset), true);
  }
  return guard.gain_db();
}

// Music that turns louder takes the level down once, half as far again as
// the window that asked (1.5 dB at most), so the louder hits that follow
// find room; and what that took too much comes back at the climb's pace, to
// what the passage has asked and no further.
void louder_music_takes_one_step_and_gives_the_rest_back() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(0);
  play(guard, 0.05, 1.0);
  const double stepped = play(guard, 2.0, 1.0);
  // A hit 0.8 dB louder, a second on: inside what the step left.
  const double held = play(guard, 2.2, 1.0);
  std::printf("louder music: asked %.2f dB, stepped to %.2f; a louder hit asks %.2f, level %.2f\n",
              need_of(2.0), stepped, need_of(2.2), held);
  CHECK(std::abs(stepped - (need_of(2.0) - 1.5)) < 0.05);
  CHECK(std::abs(held - stepped) < 0.01);
  // Given back: to what the passage asked at its loudest, not over it.
  const double rested = play(guard, 2.0, 22.0);
  std::printf("  twenty seconds on: %.2f dB (the passage asked %.2f)\n", rested, need_of(2.2));
  CHECK(std::abs(rested - need_of(2.2)) < 0.05);

  // A share, not an amount: a passage half a decibel louder costs a quarter
  // more, not a decibel and a half.
  const double small = play(guard, 2.2 * std::pow(10.0, 0.5 / 20.0), 2.0);
  CHECK(std::abs(small - (need_of(2.2) - 0.5 - 0.25)) < 0.05);
  // And a second step within five seconds of the last goes where it is
  // asked: the music is still showing what it needs. (Two seconds on, so
  // the stray peak where the tones join is a lone window, left to the
  // limiter.)
  const double again = play(guard, 4.0, 1.0);
  std::printf("  a second step a second later: %.2f dB (asked %.2f)\n", again, need_of(4.0));
  CHECK(std::abs(again - need_of(4.0)) < 0.05);
}

// The memory by itself: a turn is one song under one chain; what it asked is
// kept when another begins, and handed back when it comes round again.
void a_song_is_kept_by_its_chain() {
  SongLevelMemory songs;
  const uint32_t tag = SongLevelMemory::tag_of(kChain);
  CHECK(!songs.turn_of(tag));
  const auto first = songs.begin(kSong, kChain);
  CHECK(first.started && !first.known_db);
  const auto turn = songs.turn_of(tag);
  CHECK(turn.has_value());
  CHECK(std::isnan(songs.known(*turn)));
  songs.note(*turn, -5.0);
  songs.note(*turn, -3.0);
  CHECK(songs.cap(*turn) == -5.0);
  // The same song and chain again is the same turn.
  CHECK(!songs.begin(kSong, kChain).started);
  CHECK(songs.turn_of(tag) == turn);
  // Another chain's guard finds nothing of its own here.
  CHECK(!songs.turn_of(SongLevelMemory::tag_of(kOtherChain)));

  CHECK(songs.begin(kOtherSong, kChain).started);
  const auto other = songs.turn_of(tag);
  CHECK(other.has_value() && *other != *turn);
  // A write for the turn that is over is refused, and so is its reading.
  songs.note(*turn, -20.0);
  CHECK(songs.cap(*other) == 0.0);
  CHECK(songs.cap(*turn) == 0.0);

  const auto back = songs.begin(kSong, kChain);
  CHECK(back.started && back.known_db && *back.known_db == -5.0);
  const auto again = songs.turn_of(tag);
  CHECK(again.has_value() && songs.known(*again) == -5.0 && songs.cap(*again) == -5.0);
  // Skipped after its quiet start, it has shown less than it did: the
  // deeper need is not forgotten.
  songs.note(*again, -2.0);
  songs.begin(kOtherSong, kChain);
  CHECK(*songs.begin(kSong, kChain).known_db == -5.0);
  // Under another sound it is another matter, never heard.
  CHECK(!songs.begin(kSong, kOtherChain).known_db);
  // A song nobody can name is followed by nobody and kept by nothing.
  songs.begin(0, kChain);
  CHECK(!songs.turn_of(tag));
  CHECK(*songs.begin(kSong, kChain).known_db == -5.0);
}

// A Library song is named by the levels the Library measured of it: the
// same three name the same song, any other digit another, and none is 0.
void a_library_song_is_named_by_its_levels() {
  const uint64_t song = library_song(-7.967587952210672, 0.0688233913961512, -5.649235470145372);
  CHECK(song != 0);
  CHECK(song == library_song(-7.967587952210672, 0.0688233913961512, -5.649235470145372));
  CHECK(song != library_song(-7.967587952210673, 0.0688233913961512, -5.649235470145372));
  CHECK(song != library_song(-7.967587952210672, 0.0688233913961513, -5.649235470145372));
  CHECK(song != library_song(-7.967587952210672, 0.0688233913961512, -5.649235470145373));
  CHECK(library_song(0.0, 0.0, 0.0) != 0);
}

// The first time a song is heard: once its hard part has taken the level
// down, the quiet passages after it do not bring it back up. The control is
// the same music with no song to go by, which climbs as it always has.
void a_song_is_turned_down_once() {
  SongLevelMemory songs;
  songs.begin(kSong, kChain);
  OutputGuard followed(kRate, 2);
  OutputGuard plain(kRate, 2);
  followed.follow_songs(&songs, SongLevelMemory::tag_of(kChain));
  double with_song = 0, without = 0;
  for (OutputGuard* guard : {&followed, &plain}) {
    guard->set_curve_level(0);
    g_at = 0;
    play(*guard, 0.05, 1.0);
    play(*guard, 2.0, 20.0);
    const double level = play(*guard, 0.05, 30.0);
    (guard == &followed ? with_song : without) = level;
  }
  std::printf("thirty quiet seconds after the hard part: %.2f dB with the song, %.2f without\n",
              with_song, without);
  CHECK(std::abs(with_song - need_of(2.0)) < 0.05);
  CHECK(without > need_of(2.0) + 3.0);
  // And the hard part again, in the same listen, moves nothing.
  const double before = followed.gain_db();
  const double after = play(followed, 2.0, 2.0);
  CHECK(std::abs(after - before) < 0.01);
}

// Heard before: the song plays at the level it asked then from its first
// moment, down in a tenth of a second or up in a quarter, and its hard part
// moves nothing. A new song through the same chain builds no graph, so the
// guard is told nothing: it finds the turn by its chain.
void a_song_heard_before_starts_at_its_level() {
  SongLevelMemory songs;
  songs.begin(kSong, kChain);
  OutputGuard guard(kRate, 2);
  guard.follow_songs(&songs, SongLevelMemory::tag_of(kChain));
  guard.set_curve_level(0);
  g_at = 0;
  play(guard, 0.05, 1.0);
  play(guard, 2.0, 20.0);
  // Another song, quiet enough for the level to climb well over the first's.
  songs.begin(kOtherSong, kChain);
  const double climbed = play(guard, 0.05, 40.0);
  CHECK(climbed > need_of(2.0) + 4.0);
  // The first again: down to its level before its music asks.
  CHECK(songs.begin(kSong, kChain).known_db.has_value());
  const double started = play(guard, 0.05, 0.4);
  std::printf("heard before: from %.2f dB to %.2f in four tenths of its quiet start\n",
              climbed, started);
  CHECK(std::abs(started - need_of(2.0)) < 0.05);
  // Its hard part: nothing moves, and nothing is over the ceiling to limit.
  // (The second left out is the limiter's own, coming back from the one
  // stray peak where this test's two tones are joined.)
  play(guard, 2.0, 1.0);
  double lowest = 0, highest = -100;
  for (int tenth = 0; tenth < 30; ++tenth) {
    const double level = play(guard, 2.0, 0.1);
    lowest = std::min(lowest, level);
    highest = std::max(highest, level);
  }
  std::printf("  its hard part: between %.3f and %.3f dB\n", lowest, highest);
  CHECK(highest - lowest < 0.01);
  CHECK(std::abs(lowest - need_of(2.0)) < 0.05);

  // And up: a guard that stands lower than the song asks rises to it.
  OutputGuard low(kRate, 2);
  low.follow_songs(&songs, SongLevelMemory::tag_of(kChain));
  low.set_curve_level(-15);
  g_at = 0;
  songs.begin(kOtherSong, kChain);
  play(low, 0.05, 1.0);
  songs.begin(kSong, kChain);
  const double part_way = play(low, 0.05, 0.2);
  const double there = play(low, 0.05, 0.3);
  CHECK(part_way > -15.0 && part_way < need_of(2.0) - 0.3);
  CHECK(std::abs(there - need_of(2.0)) < 0.05);
}

// A guard playing another chain keeps out of this one's turn: it neither
// writes what its own peaks ask nor is held by what the song asked here.
void another_chains_guard_keeps_out() {
  SongLevelMemory songs;
  songs.begin(kSong, kChain);
  OutputGuard other(kRate, 2);
  other.follow_songs(&songs, SongLevelMemory::tag_of(kOtherChain));
  other.set_curve_level(0);
  g_at = 0;
  play(other, 0.05, 1.0);
  play(other, 2.0, 20.0);
  const auto turn = songs.turn_of(SongLevelMemory::tag_of(kChain));
  CHECK(turn.has_value() && songs.cap(*turn) == 0.0);
  // POSITIVE CONTROL: the chain's own guard writes it, once the turn's
  // first three seconds are behind it.
  OutputGuard own(kRate, 2);
  own.follow_songs(&songs, SongLevelMemory::tag_of(kChain));
  own.set_curve_level(0);
  play(own, 2.0, 2.0);
  CHECK(songs.cap(*turn) == 0.0);
  play(own, 2.0, 3.0);
  CHECK(std::abs(songs.cap(*turn) - need_of(2.0)) < 0.05);
  // And the other one still climbs, as with no song at all.
  const double climbed = play(other, 0.05, 30.0);
  CHECK(climbed > need_of(2.0) + 3.0);
}

// An edit made while a song heard before plays: the level that settles the
// edit is the song's own under the new sound, not ten seconds' worth of it.
void an_edit_settles_at_the_songs_level() {
  SongLevelMemory songs;
  songs.begin(kSong, kChain);
  OutputGuard first(kRate, 2);
  first.follow_songs(&songs, SongLevelMemory::tag_of(kChain));
  first.set_curve_level(0);
  g_at = 0;
  play(first, 2.0, 20.0);
  songs.begin(kSong, kOtherChain);
  // The same song under the other sound, from a guard at -3 dB; the edit
  // back to the first sound is held, and its prediction says 1 dB down.
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-3);
  play(guard, 0.05, 1.0);
  songs.begin(kSong, kChain);
  guard.follow_songs(&songs, SongLevelMemory::tag_of(kChain));
  guard.hold(-3, kRate / 20, true);
  const double held = play(guard, 0.05, 0.3);
  CHECK(guard.holding() && std::abs(held + 3) < 0.05);
  guard.settle(-1, kRate / 20);
  const double settled = play(guard, 0.05, 0.3);
  std::printf("an edit under a song heard before: settled at %.2f dB (the song asked %.2f, "
              "the prediction %.2f)\n", settled, need_of(2.0), -4.0);
  CHECK(std::abs(settled - need_of(2.0)) < 0.05);
}

}  // namespace

int main() {
  louder_music_takes_one_step_and_gives_the_rest_back();
  a_song_is_kept_by_its_chain();
  a_library_song_is_named_by_its_levels();
  a_song_is_turned_down_once();
  a_song_heard_before_starts_at_its_level();
  another_chains_guard_keeps_out();
  an_edit_settles_at_the_songs_level();
  return report();
}
