/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// The effects key made where Windows lets nobody make one, and taken away
// again (`setup/effects_key.h`).
//
// On a real registry, in a key of the test's own under HKEY_CURRENT_USER with
// the permissions Windows gives a device's: values may be set, keys neither
// added nor deleted. No audio device is read or written. Each thing the
// helper gets done there stands beside the plain call that Windows refuses,
// without which "it worked" would only say the key was never locked.
//
// What the privilege does needs an elevated run, which is what the helper
// always is and a developer's shell is not: unelevated, the test says what it
// left out and checks that nothing is made instead.

#include "effects_key.h"

#include <aclapi.h>
#include <sddl.h>

#include <cstdio>
#include <string>

#include "privilege.h"

using fluideq_engine::setup::delete_child_if_empty;
using fluideq_engine::setup::open_or_make_child;
using fluideq_engine::setup::RegKey;
using fluideq_engine::setup::ScopedPrivilege;

namespace {

int g_failures = 0;

void check_impl(bool ok, const char* expr, const char* file, int line) {
  if (!ok) {
    std::printf("  FAIL %s:%d: %s\n", file, line, expr);
    ++g_failures;
  }
}

#define CHECK(...) check_impl((__VA_ARGS__), #__VA_ARGS__, __FILE__, __LINE__)

const wchar_t kChild[] = L"FxProperties";
const wchar_t kLocked[] = L"locked";
const wchar_t kOpen[] = L"open";

/** What Administrators have on a device's key: read, set value, no more. */
const wchar_t kDeviceAcl[] = L"D:P(A;CI;CCDCSWRPRC;;;WD)";
/** And a key somebody locked: readable, its values nobody's to set. */
const wchar_t kReadOnlyAcl[] = L"D:P(A;CI;KR;;;WD)";
const wchar_t kEverythingAcl[] = L"D:P(A;CI;KA;;;WD)";

std::wstring g_root;

std::wstring at(const std::wstring& name) { return g_root + L"\\" + name; }

bool set_acl(const std::wstring& path, const wchar_t* sddl) {
  PSECURITY_DESCRIPTOR descriptor = nullptr;
  if (ConvertStringSecurityDescriptorToSecurityDescriptorW(
          sddl, SDDL_REVISION_1, &descriptor, nullptr) == 0) {
    return false;
  }
  BOOL present = FALSE;
  BOOL defaulted = FALSE;
  PACL dacl = nullptr;
  GetSecurityDescriptorDacl(descriptor, &present, &dacl, &defaulted);
  std::wstring name = L"CURRENT_USER\\" + path;
  // Its owner may always do this, whatever the list says.
  const DWORD set = SetNamedSecurityInfoW(
      name.data(), SE_REGISTRY_KEY,
      DACL_SECURITY_INFORMATION | PROTECTED_DACL_SECURITY_INFORMATION, nullptr,
      nullptr, dacl, nullptr);
  LocalFree(descriptor);
  return set == ERROR_SUCCESS;
}

/** Owner and permissions of a key as text, or empty when it is not there. */
std::wstring security_of(const std::wstring& path) {
  const SECURITY_INFORMATION what =
      OWNER_SECURITY_INFORMATION | DACL_SECURITY_INFORMATION;
  std::wstring name = L"CURRENT_USER\\" + path;
  PSECURITY_DESCRIPTOR descriptor = nullptr;
  if (GetNamedSecurityInfoW(name.data(), SE_REGISTRY_KEY, what, nullptr,
                            nullptr, nullptr, nullptr,
                            &descriptor) != ERROR_SUCCESS) {
    return std::wstring();
  }
  LPWSTR text = nullptr;
  std::wstring out;
  if (ConvertSecurityDescriptorToStringSecurityDescriptorW(
          descriptor, SDDL_REVISION_1, what, &text, nullptr) != 0) {
    out = text;
    LocalFree(text);
  }
  LocalFree(descriptor);
  return out;
}

/** The call the helper used to make, which Windows refuses on such a key. */
LSTATUS plain_create(const std::wstring& path) {
  RegKey key;
  return RegCreateKeyExW(HKEY_CURRENT_USER, path.c_str(), 0, nullptr,
                         REG_OPTION_NON_VOLATILE, KEY_SET_VALUE, nullptr,
                         key.receive(), nullptr);
}

bool there(const std::wstring& path) {
  RegKey key;
  return RegOpenKeyExW(HKEY_CURRENT_USER, path.c_str(), 0, KEY_QUERY_VALUE,
                       key.receive()) == ERROR_SUCCESS;
}

LSTATUS make(const std::wstring& parent, RegKey& key) {
  return open_or_make_child(HKEY_CURRENT_USER, parent, kChild, key);
}

LSTATUS take_away(const std::wstring& parent) {
  return delete_child_if_empty(HKEY_CURRENT_USER, parent, kChild);
}

LSTATUS set_value(const RegKey& key) {
  const DWORD one = 1;
  return RegSetValueExW(key.get(), L"value", 0, REG_DWORD,
                        reinterpret_cast<const BYTE*>(&one), sizeof(one));
}

/** Whether this process has `SeRestorePrivilege` switched on right now. */
bool restore_is_on() {
  HANDLE token = nullptr;
  if (OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &token) == 0) {
    return false;
  }
  PRIVILEGE_SET wanted = {};
  wanted.PrivilegeCount = 1;
  wanted.Control = PRIVILEGE_SET_ALL_NECESSARY;
  BOOL on = FALSE;
  LookupPrivilegeValueW(nullptr, L"SeRestorePrivilege",
                        &wanted.Privilege[0].Luid);
  PrivilegeCheck(token, &wanted, &on);
  CloseHandle(token);
  return on != FALSE;
}

/** Where nothing is refused: made once, kept while used, gone when empty. */
void an_open_parent() {
  std::printf("a parent anybody may add to\n");
  const std::wstring parent = at(kOpen);
  const std::wstring child = parent + L"\\" + kChild;
  CHECK(plain_create(parent) == ERROR_SUCCESS);
  // Nothing there yet is nothing to take away, and no error.
  CHECK(take_away(parent) == ERROR_SUCCESS);
  RegKey key;
  CHECK(make(parent, key) == ERROR_SUCCESS);
  CHECK(set_value(key) == ERROR_SUCCESS);
  // Somebody's value: the key stays, and the value in it.
  CHECK(take_away(parent) == ERROR_SUCCESS);
  CHECK(there(child));
  CHECK(make(parent, key) == ERROR_SUCCESS);
  CHECK(RegDeleteValueW(key.get(), L"value") == ERROR_SUCCESS);
  // Somebody's key inside it: the same.
  CHECK(plain_create(child + L"\\theirs") == ERROR_SUCCESS);
  CHECK(take_away(parent) == ERROR_SUCCESS);
  CHECK(there(child + L"\\theirs"));
  CHECK(RegDeleteKeyW(HKEY_CURRENT_USER, (child + L"\\theirs").c_str()) ==
        ERROR_SUCCESS);
  key.reset();
  CHECK(take_away(parent) == ERROR_SUCCESS);
  CHECK(!there(child));
}

/** A device Windows no longer has is not made up on the way to its key. */
void a_missing_parent() {
  std::printf("a parent that is not there\n");
  RegKey key;
  CHECK(make(at(L"gone"), key) == ERROR_FILE_NOT_FOUND);
  CHECK(key.get() == nullptr);
  CHECK(!there(at(L"gone")));
  CHECK(take_away(at(L"gone")) == ERROR_SUCCESS);
}

/** A device's own permissions, and the key it never had. */
void a_locked_parent(bool elevated) {
  std::printf("a parent with a device's permissions\n");
  const std::wstring parent = at(kLocked);
  const std::wstring child = parent + L"\\" + kChild;
  CHECK(plain_create(parent) == ERROR_SUCCESS);
  CHECK(set_acl(parent, kDeviceAcl));
  const std::wstring before = security_of(parent);
  CHECK(!before.empty());

  // The control: the reported failure, on this key.
  CHECK(plain_create(child) == ERROR_ACCESS_DENIED);

  RegKey key;
  const LSTATUS made = make(parent, key);
  if (!elevated) {
    CHECK(made == ERROR_ACCESS_DENIED);
    CHECK(!there(child));
    CHECK(security_of(parent) == before);
    return;
  }
  CHECK(made == ERROR_SUCCESS);
  CHECK(there(child));
  // The device's owner and permissions are the ones it had, and what was
  // made has what it hands down, not a list of its own.
  CHECK(security_of(parent) == before);
  CHECK(security_of(child).find(L"CIID;CCDCSWRPRC;;;WD") !=
        std::wstring::npos);
  CHECK(!restore_is_on());
  // Written, and opened again the ordinary way, as every later run does.
  CHECK(set_value(key) == ERROR_SUCCESS);
  CHECK(plain_create(child) == ERROR_SUCCESS);
  CHECK(take_away(parent) == ERROR_SUCCESS);
  CHECK(there(child));
  CHECK(RegDeleteValueW(key.get(), L"value") == ERROR_SUCCESS);
  key.reset();

  // Gone again, which is as refused the plain way as making it was.
  CHECK(RegDeleteKeyW(HKEY_CURRENT_USER, child.c_str()) ==
        ERROR_ACCESS_DENIED);
  CHECK(take_away(parent) == ERROR_SUCCESS);
  CHECK(!there(child));
  CHECK(security_of(parent) == before);
  CHECK(!restore_is_on());
}

/** A key that is there and locked stays locked: this only makes missing ones. */
void a_locked_child() {
  std::printf("a key somebody locked\n");
  const std::wstring parent = at(kOpen);
  const std::wstring child = parent + L"\\" + kChild;
  CHECK(plain_create(child) == ERROR_SUCCESS);
  CHECK(set_acl(child, kReadOnlyAcl));
  const std::wstring before = security_of(child);
  RegKey key;
  CHECK(make(parent, key) == ERROR_ACCESS_DENIED);
  CHECK(key.get() == nullptr);
  CHECK(security_of(child) == before);
}

void clean_up() {
  // Everything back within reach first: a run that failed half way leaves
  // keys their own list does not let anybody delete.
  for (const std::wstring& key :
       {at(kLocked), at(kLocked) + L"\\" + kChild, at(kOpen),
        at(kOpen) + L"\\" + kChild}) {
    if (there(key)) {
      set_acl(key, kEverythingAcl);
    }
  }
  RegDeleteTreeW(HKEY_CURRENT_USER, g_root.c_str());
}

}  // namespace

int main() {
  std::printf("fluideq engine setup effects key\n");
  g_root = L"Software\\FluidEQ-effects-key-test-" +
           std::to_wstring(GetCurrentProcessId());
  bool elevated = false;
  {
    const ScopedPrivilege restore(L"SeRestorePrivilege");
    elevated = restore.held();
    CHECK(restore_is_on() == elevated);
  }
  CHECK(!restore_is_on());
  if (!elevated) {
    std::printf("  not elevated: the key made and deleted past a device's "
                "permissions is NOT tested in this run\n");
  }
  an_open_parent();
  a_missing_parent();
  a_locked_parent(elevated);
  a_locked_child();
  clean_up();
  CHECK(!there(g_root));
  std::printf(g_failures == 0 ? "ok\n" : "%d failure(s)\n", g_failures);
  return g_failures == 0 ? 0 : 1;
}
