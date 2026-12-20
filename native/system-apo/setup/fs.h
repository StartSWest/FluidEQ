/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Where the helper puts things, and the file operations it needs to get them
 * there.
 *
 * The paths here are deliberately NOT the effect DLL's `paths.h`. That header
 * lets the environment variable `FLUIDEQ_ENGINE_ROOT` replace the whole root
 * so a test can point the effect at a temporary directory — harmless in a DLL
 * that only ever reads, and a privilege escalation in a program that runs
 * elevated and applies an ACL granting Users write access to whatever
 * directory it was handed. The helper asks the shell and nothing else.
 */
#ifndef FLUIDEQ_ENGINE_SETUP_FS_H
#define FLUIDEQ_ENGINE_SETUP_FS_H

#include <optional>
#include <string>
#include <string_view>
#include <vector>

namespace fluideq_engine::setup {

/** `%ProgramData%\FluidEQ`, the engine root's parent, or empty. */
std::wstring engine_parent();

/** `%ProgramData%\FluidEQ\engine`, or empty when the shell cannot answer. */
std::wstring engine_root();

/** `<engine root>\config` — what the effect reads. */
std::wstring config_dir();

/** `<engine root>\backup` — one file per endpoint ever attached. */
std::wstring backup_dir();

/** `<engine root>\apo-off` — Equalizer APO's state per output, before it was switched off. */
std::wstring apo_off_dir();

/** `<engine root>\mic-own-off` — a microphone's own effects, before they were taken off. */
std::wstring mic_own_off_dir();

/** `<engine root>\output-own-off` — an output's own effects, before they were taken off. */
std::wstring output_own_off_dir();

/** `<engine root>\slots` — which effect slot each output was put in. */
std::wstring slots_dir();

/** `<engine root>\last-setup.json` — the result of the last elevated run. */
std::wstring result_path();

/** `<engine root>\setup.log` — one line per run, a declined prompt included. */
std::wstring setup_log_path();

/** `%ProgramFiles%\FluidEQ Engine` — where the effect DLL is installed. */
std::wstring install_dir();

/** `<install dir>\FluidEQ-Engine.dll`. */
std::wstring installed_dll_path();

/** The directory this executable is running from. */
std::wstring module_dir();

bool path_exists(const std::wstring& path);

/**
 * Whether any existing part of `path`, from `%ProgramData%\FluidEQ` down, is
 * a junction or a link. Everything this program writes lands in that tree with
 * administrator rights, and a link planted there by anybody who could write in
 * it before its permissions were tightened would carry the write wherever the
 * link points. False for a path outside the tree, which only administrators
 * can write in.
 */
bool crosses_link(const std::wstring& path);

/**
 * Creates `path` and every missing directory above it. Refuses a path that
 * crosses a link (`crosses_link`), with `ERROR_CANT_ACCESS_FILE`.
 */
bool ensure_directory(const std::wstring& path);

/**
 * UTF-8, no byte order mark: the TypeScript side reads these with `utf8`.
 * Refuses a path that crosses a link, as `ensure_directory` does.
 */
bool write_utf8(const std::wstring& path, std::wstring_view text);

/**
 * Adds `text` to the end of `path`, creating it; the file is never truncated.
 * Refuses a path that crosses a link.
 */
bool append_utf8(const std::wstring& path, std::wstring_view text);

std::optional<std::wstring> read_utf8(const std::wstring& path);

/** Every file in `directory` matching `pattern`, names only, in any order. */
std::vector<std::wstring> files_matching(const std::wstring& directory,
                                         const std::wstring& pattern);

/**
 * A file's bytes, read through one handle that nobody may write, rename or
 * delete through while it is open — so what is checked is what gets
 * installed, not whatever sits at the path a moment later. Nothing past
 * `limit` bytes, and nothing that is not a plain file.
 */
std::optional<std::vector<unsigned char>> read_locked(const std::wstring& path,
                                                      size_t limit);

/**
 * Writes `bytes` over `to`, even when `to` is loaded into a running process.
 *
 * audiodg.exe holds the effect DLL mapped for as long as any output has it
 * attached, so writing over an existing installation fails with a sharing
 * violation — which is what reinstalling on top of a working installation
 * does. A mapped file cannot be written but can still be renamed, so the old
 * one is moved aside and left for the next reboot.
 */
bool replace_with_bytes(const std::vector<unsigned char>& bytes,
                        const std::wstring& to, std::wstring& error);

/** Deletes `directory` and everything under it. Does not follow junctions. */
bool delete_directory_tree(const std::wstring& directory);

/** The system's message for a Win32 error code, on one line. */
std::wstring describe_error(unsigned long code);

/** `text` as UTF-8 bytes. */
std::string utf8_from_wide(std::wstring_view text);

}  // namespace fluideq_engine::setup

#endif  // FLUIDEQ_ENGINE_SETUP_FS_H
