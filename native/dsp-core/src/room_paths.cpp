/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "room_paths.h"

#include <algorithm>

#include "fluideq/convolver.h"

namespace {

/**
 * What a transform costs, counted in multiplies of one partition for one ear.
 * It only spreads the work over the callbacks, so near is enough.
 */
constexpr uint64_t kTransformWeight = 16;

/**
 * y += x * h, spectra held as all their real parts and then all their
 * imaginary ones: the one layout the compiler turns into vectors under
 * `/fp:precise`, where nothing is reordered. This is the inner loop of a
 * recorded room.
 */
void multiply_add(const float* __restrict x, const float* __restrict h,
                  float* __restrict y, uint32_t bins) {
  const float* __restrict xi = x + bins;
  const float* __restrict hi = h + bins;
  float* __restrict yi = y + bins;
  for (uint32_t bin = 0; bin < bins; ++bin)
    y[bin] += x[bin] * h[bin] - xi[bin] * hi[bin];
  for (uint32_t bin = 0; bin < bins; ++bin)
    yi[bin] += x[bin] * hi[bin] + xi[bin] * h[bin];
}

}  // namespace

/** One partition's real samples to its half spectrum. */
void RoomPaths::transform_in(const float* samples, uint32_t count,
                             float* spectrum) {
  std::copy(samples, samples + count, real_.begin());
  std::fill(real_.begin() + count, real_.end(), 0.0);
  std::fill(imaginary_.begin(), imaginary_.end(), 0.0);
  feq_fft_in_place(real_.data(), imaginary_.data(), 2 * partition_, 0);
  for (uint32_t bin = 0; bin < bins_; ++bin) {
    spectrum[bin] = static_cast<float>(real_[bin]);
    spectrum[bins_ + bin] = static_cast<float>(imaginary_[bin]);
  }
}

std::unique_ptr<RoomPaths> RoomPaths::create(const Kernels& kernels,
                                             uint32_t partition, bool spread,
                                             uint32_t max_frames) {
  size_t longest = 0;
  for (const auto& pair : kernels)
    for (const auto& ear : pair) longest = std::max(longest, ear.size());
  if (longest == 0) return nullptr;
  // Before the first transform, and here rather than there: it takes a lock.
  feq_fft_prepare(2 * partition);
  auto paths = std::make_unique<RoomPaths>();
  paths->partition_ = partition;
  paths->bins_ = partition + 1;
  paths->spread_ = spread;
  paths->partitions_ =
      static_cast<uint32_t>((longest + partition - 1) / partition);
  paths->real_.assign(2 * size_t{partition}, 0.0);
  paths->imaginary_.assign(2 * size_t{partition}, 0.0);
  const size_t spectrum = 2 * size_t{paths->bins_};
  for (int ear = 0; ear < 2; ++ear) {
    paths->sum_[ear].assign(spectrum, 0.0f);
    paths->playing_[ear].assign(partition, 0.0f);
    paths->overlap_[ear].assign(partition, 0.0f);
  }
  for (uint32_t at = 0; at < FEQ_ROOM_MAX_CHANNELS; ++at) {
    if (kernels[at][0].empty() && kernels[at][1].empty()) continue;
    Slot& slot = paths->slot_[at];
    slot.plays = true;
    ++paths->slots_;
    slot.input.assign(size_t{partition} + max_frames, 0.0f);
    slot.pending.assign(partition, 0.0f);
    slot.past.assign(paths->partitions_ * spectrum, 0.0f);
    for (int ear = 0; ear < 2; ++ear) {
      const std::vector<float>& taps = kernels[at][ear];
      slot.kernel[ear].assign(paths->partitions_ * spectrum, 0.0f);
      for (size_t part = 0; part * partition < taps.size(); ++part) {
        const size_t from = part * partition;
        paths->transform_in(
            taps.data() + from,
            static_cast<uint32_t>(
                std::min<size_t>(partition, taps.size() - from)),
            slot.kernel[ear].data() + part * spectrum);
      }
    }
  }
  return paths;
}

void RoomPaths::feed(uint32_t slot, const float* input, uint32_t frames) {
  if (slot >= FEQ_ROOM_MAX_CHANNELS || !slot_[slot].plays) return;
  std::copy(input, input + frames, slot_[slot].input.begin() + at_);
}

void RoomPaths::reset() {
  at_ = 0;
  filled_ = 0;
  working_ = false;
  for (int ear = 0; ear < 2; ++ear) {
    std::fill(playing_[ear].begin(), playing_[ear].end(), 0.0f);
    std::fill(overlap_[ear].begin(), overlap_[ear].end(), 0.0f);
  }
}

/** A partition is complete: hand it to the job that owes the next one. */
void RoomPaths::begin() {
  newest_ = (newest_ + partitions_ - 1) % partitions_;
  filled_ = std::min(filled_ + 1, partitions_);
  std::fill(sum_[0].begin(), sum_[0].end(), 0.0f);
  std::fill(sum_[1].begin(), sum_[1].end(), 0.0f);
  step_ = 0;
  // Each playing slot: its transform, then two ears of every live partition.
  steps_ = slots_ * (1 + 2 * filled_) + 1;
  done_ = 0;
  total_ = slots_ * (kTransformWeight + 2 * uint64_t{filled_}) +
           kTransformWeight;
  working_ = true;
}

void RoomPaths::step() {
  if (step_ + 1 == steps_) {
    // Both ears through one transform: a real signal's spectrum is even and
    // odd, so left + i*right comes back as left and right.
    const uint32_t size = 2 * partition_;
    for (uint32_t bin = 0; bin < bins_; ++bin) {
      const double lr = sum_[0][bin], li = sum_[0][bins_ + bin];
      const double rr = sum_[1][bin], ri = sum_[1][bins_ + bin];
      real_[bin] = lr - ri;
      imaginary_[bin] = li + rr;
      if (bin != 0 && bin != partition_) {
        real_[size - bin] = lr + ri;
        imaginary_[size - bin] = rr - li;
      }
    }
    feq_fft_in_place(real_.data(), imaginary_.data(), size, 1);
    done_ += kTransformWeight;
    ++step_;
    return;
  }
  const uint32_t each = 1 + 2 * filled_;
  uint32_t which = step_ / each;
  uint32_t at = 0;
  for (;; ++at) {
    if (slot_[at].plays && which-- == 0) break;
  }
  Slot& slot = slot_[at];
  const size_t spectrum = 2 * size_t{bins_};
  const uint32_t part = step_ % each;
  if (part == 0) {
    transform_in(slot.pending.data(), partition_,
                 slot.past.data() + newest_ * spectrum);
    done_ += kTransformWeight;
  } else {
    const uint32_t age = (part - 1) / 2;
    const uint32_t ear = (part - 1) % 2;
    multiply_add(slot.past.data() + ((newest_ + age) % partitions_) * spectrum,
                 slot.kernel[ear].data() + age * spectrum, sum_[ear].data(),
                 bins_);
    done_ += 1;
  }
  ++step_;
}

void RoomPaths::work_until(uint64_t target) {
  while (working_ && step_ < steps_ && done_ < target) step();
}

/** The job's result becomes what the coming partition plays. */
void RoomPaths::finish() {
  if (!working_) {
    for (int ear = 0; ear < 2; ++ear) {
      playing_[ear].swap(overlap_[ear]);
      std::fill(overlap_[ear].begin(), overlap_[ear].end(), 0.0f);
    }
    return;
  }
  work_until(total_);
  // `feq_fft_in_place` leaves its inverse unscaled where the caller divides.
  const double scale = 1.0 / (2.0 * partition_);
  const double* const ears[2] = {real_.data(), imaginary_.data()};
  for (int ear = 0; ear < 2; ++ear)
    for (uint32_t i = 0; i < partition_; ++i) {
      playing_[ear][i] =
          static_cast<float>(ears[ear][i] * scale + overlap_[ear][i]);
      overlap_[ear][i] = static_cast<float>(ears[ear][i + partition_] * scale);
    }
  working_ = false;
}

void RoomPaths::render(float* left, float* right, uint32_t frames) {
  uint32_t made = 0;
  while (made < frames) {
    const uint32_t count = std::min(frames - made, partition_ - at_);
    std::copy_n(playing_[0].begin() + at_, count, left + made);
    std::copy_n(playing_[1].begin() + at_, count, right + made);
    at_ += count;
    made += count;
    if (spread_) work_until(total_ * at_ / partition_);
    if (at_ < partition_) continue;
    if (spread_) finish();
    const uint32_t beyond = frames - made;
    for (Slot& slot : slot_) {
      if (!slot.plays) continue;
      std::copy_n(slot.input.begin(), partition_, slot.pending.begin());
      std::copy_n(slot.input.begin() + partition_, beyond, slot.input.begin());
    }
    at_ = 0;
    begin();
    if (!spread_) finish();
  }
}
