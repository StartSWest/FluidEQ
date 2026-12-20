/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "voice_model.h"

#include <CommonCrypto/CommonDigest.h>
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>

#include <array>
#include <cerrno>

namespace fluideq_mac {

namespace {

// The Windows effect's own pin (`watcher_source.cpp`), which is the app's
// (`denoiseModel.ts`): the three move together or the module stays off here.
constexpr int64_t kModelBytes = 10596848;
constexpr const char* kModelSha256 =
    "0b399f8a58dc4d70d8cd97541f5c39869406145193b957d00a03b66070944928";

std::string hex(const std::array<unsigned char, CC_SHA256_DIGEST_LENGTH>& from) {
  constexpr char kHex[] = "0123456789abcdef";
  std::string out;
  out.reserve(from.size() * 2);
  for (const unsigned char byte : from) {
    out.push_back(kHex[byte >> 4]);
    out.push_back(kHex[byte & 15]);
  }
  return out;
}

bool is_the_model(int file) {
  CC_SHA256_CTX hash;
  CC_SHA256_Init(&hash);
  std::array<unsigned char, 65536> bytes{};
  for (;;) {
    const ssize_t got = ::read(file, bytes.data(), bytes.size());
    if (got < 0 && errno == EINTR) {
      continue;
    }
    if (got < 0) {
      return false;
    }
    if (got == 0) {
      break;
    }
    CC_SHA256_Update(&hash, bytes.data(), static_cast<CC_LONG>(got));
  }
  std::array<unsigned char, CC_SHA256_DIGEST_LENGTH> digest{};
  CC_SHA256_Final(digest.data(), &hash);
  return hex(digest) == kModelSha256;
}

/** Keeps the checked file's descriptor for as long as anything holds it. */
struct OpenFile {
  explicit OpenFile(int opened) : file(opened) {}
  ~OpenFile() { ::close(file); }
  OpenFile(const OpenFile&) = delete;
  OpenFile& operator=(const OpenFile&) = delete;
  const int file;
};

}  // namespace

std::shared_ptr<void> VoiceModel::verified(const std::string& path) {
  const int opened = ::open(path.c_str(), O_RDONLY | O_CLOEXEC);
  if (opened < 0) {
    let_go();
    return nullptr;
  }
  auto file = std::make_shared<OpenFile>(opened);
  struct stat info {};
  if (::fstat(opened, &info) != 0 || !S_ISREG(info.st_mode)) {
    let_go();
    return nullptr;
  }
  // Nanoseconds, so a file replaced within a second is a different one.
  const Stamp stamp{static_cast<int64_t>(info.st_size),
                    static_cast<int64_t>(info.st_mtimespec.tv_sec) * 1000000000 +
                        info.st_mtimespec.tv_nsec};
  if (path == path_ && stamp_ && *stamp_ == stamp) {
    return held_;
  }
  path_ = path;
  stamp_ = stamp;
  held_ = info.st_size == kModelBytes && is_the_model(opened)
              ? std::static_pointer_cast<void>(file)
              : nullptr;
  return held_;
}

void VoiceModel::let_go() noexcept {
  path_.clear();
  stamp_.reset();
  held_.reset();
}

}  // namespace fluideq_mac
