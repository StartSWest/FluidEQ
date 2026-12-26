# The shared core's voice runtime needs explicit dl/pthread linkage before
# glibc 2.34. Apply this to every consumer without changing main's DSP code.
find_package(Threads REQUIRED)
target_link_libraries(fluideq-dsp-core PUBLIC ${CMAKE_DL_LIBS} Threads::Threads)

# MSVC supplies array begin/end transitively; GCC requires <iterator>.
# Include that standard header for this translation unit in the Linux build.
set_property(SOURCE "${CMAKE_CURRENT_SOURCE_DIR}/dsp-core/src/compander.cpp"
  APPEND PROPERTY COMPILE_OPTIONS -include iterator)
set_property(SOURCE "${CMAKE_CURRENT_SOURCE_DIR}/dsp-core/src/knob_eq.cpp"
  APPEND PROPERTY COMPILE_OPTIONS -include iterator)

# Some of main's tests count the heap with an `operator new` and an `operator
# delete` of their own. GCC 15 inlines one of the pair and leaves the other
# as a call, in the test's own lines and inside std::vector, and takes the
# matched pair for a mismatched one (-Wmismatched-new-delete): with -Werror
# that stopped the tree building here at each new test of the kind (four in
# 3.0, three more in 3.1). Off for the sources that replace the allocator,
# found by what they define, so the next one builds; every other source keeps
# the check.
file(GLOB feq_native_tests CONFIGURE_DEPENDS
  "${CMAKE_CURRENT_SOURCE_DIR}/*/tests/*.cpp")
foreach(feq_native_test IN LISTS feq_native_tests)
  file(STRINGS "${feq_native_test}" feq_own_allocator
    REGEX "^void\\* operator new\\(" LIMIT_COUNT 1)
  if(feq_own_allocator)
    set_property(SOURCE "${feq_native_test}"
      APPEND PROPERTY COMPILE_OPTIONS -Wno-mismatched-new-delete)
  endif()
endforeach()

# One of main's tests names an EQ band by its first members and leaves the
# newest, `drive`, to be zero, which is what C++ makes it. MSVC says nothing;
# GCC's -Wextra calls it a missing initializer and -Werror stopped the build.
# Off for that source alone.
set_property(SOURCE
  "${CMAKE_CURRENT_SOURCE_DIR}/dsp-core/tests/host_chain_exchange_test.cpp"
  APPEND PROPERTY COMPILE_OPTIONS -Wno-missing-field-initializers)

# Deferred CMake calls may declare targets but cannot create subdirectories.
# The Linux list uses absolute source paths and is safe to include here.
include("${CMAKE_CURRENT_LIST_DIR}/CMakeLists.txt")
