@echo off
rem Builds named native TEST targets from a checkout's native\ sources into a
rem build folder of its own, configured exactly as the DSP receipts' builds are.
rem
rem   native-target.cmd --check
rem   native-target.cmd <checkout> <build folder> <target> [<target>...]
rem
rem   e.g. native-target.cmd C:\dev\FluidEQ C:\dev\_claude-scratch\x-native fluideq-room-test
rem
rem Never point it at a checkout's own native\.build: a full build there changes
rem native\.build\bin\FluidEQ-Engine.dll, the app offers that as an engine
rem update, and accepting it restarts Windows audio on the machine. Test
rem targets in a separate folder leave the engine alone. One heavy job at a
rem time: check the heavy-jobs skill's snapshot first. Run the built tests with
rem saferun (never bare). Runs at the caller's priority; start it below normal.
setlocal
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
if not exist "%VSWHERE%" (echo vswhere not found: Visual Studio is not installed & exit /b 1)
for /f "usebackq delims=" %%i in (`"%VSWHERE%" -latest -property installationPath`) do set "VS=%%i"
if not defined VS (echo no Visual Studio installation found & exit /b 1)
set "CMAKE=%VS%\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe"
set "NINJA=%VS%\Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja\ninja.exe"
if /i "%~1"=="--check" (
  if not exist "%VS%\VC\Auxiliary\Build\vcvars64.bat" (echo missing vcvars64.bat & exit /b 1)
  if not exist "%CMAKE%" (echo missing cmake: %CMAKE% & exit /b 1)
  if not exist "%NINJA%" (echo missing ninja: %NINJA% & exit /b 1)
  echo toolchain ok: %VS%
  exit /b 0
)
set "SRC=%~1\native"
set "BUILD=%~2"
if "%~3"=="" (echo usage: native-target.cmd ^<checkout^> ^<build folder^> ^<target^> [^<target^>...] & exit /b 2)
if not exist "%SRC%\CMakeLists.txt" (echo no native\CMakeLists.txt under %~1 & exit /b 1)
echo %BUILD%| findstr /i /r "native\\\.build$ native/\.build$" >nul && (echo refused: %BUILD% is a checkout's own native\.build ^(the engine Ivan gets offered^) & exit /b 1)
call "%VS%\VC\Auxiliary\Build\vcvars64.bat" >nul 2>&1 || exit /b 1
if not exist "%BUILD%\CMakeCache.txt" (
  "%CMAKE%" -S "%SRC%" -B "%BUILD%" -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_TRY_COMPILE_CONFIGURATION=Release -DCMAKE_MSVC_DEBUG_INFORMATION_FORMAT=Embedded -DCMAKE_OBJECT_PATH_MAX=128 "-DCMAKE_MAKE_PROGRAM=%NINJA%" -DFEQ_BUILD_REVISION=scratch-test || exit /b 1
)
shift & shift
set "TARGETS="
:collect
if "%~1"=="" goto build
set "TARGETS=%TARGETS% %~1"
shift
goto collect
:build
"%CMAKE%" --build "%BUILD%" --parallel 3 --target%TARGETS%
exit /b %errorlevel%
