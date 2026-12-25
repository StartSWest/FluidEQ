/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** A configuration folder of a test's own, gone with it. */
#ifndef FLUIDEQ_MAC_ENGINE_TESTS_TEST_CONFIGURATION_H
#define FLUIDEQ_MAC_ENGINE_TESTS_TEST_CONFIGURATION_H

#include <unistd.h>

#include <cstdlib>
#include <filesystem>
#include <fstream>
#include <stdexcept>
#include <string>

namespace fluideq_mac_test {

struct Configuration {
  std::filesystem::path root;
  Configuration() {
    std::string pattern =
        (std::filesystem::temp_directory_path() / "fluideq-mac-test-XXXXXX")
            .string();
    const char* made = ::mkdtemp(pattern.data());
    if (made == nullptr) {
      throw std::runtime_error("could not create test config");
    }
    root = made;
  }
  ~Configuration() { std::filesystem::remove_all(root); }
  Configuration(const Configuration&) = delete;
  Configuration& operator=(const Configuration&) = delete;
  void write(const std::string& name, const std::string& text) const {
    std::ofstream file(root / name);
    file << text;
    if (!file) {
      throw std::runtime_error("could not write test config");
    }
  }
};

}  // namespace fluideq_mac_test

#endif  // FLUIDEQ_MAC_ENGINE_TESTS_TEST_CONFIGURATION_H
