@echo off
rem Builds saferun.exe from saferun.cpp beside this script into the shared
rem tools folder (outside every repository), once; later runs reuse it.
rem   build-saferun.cmd [out folder]   (default: tools\ in FLUIDEQ_SCRATCH, or in
rem   a _claude-scratch folder beside the checkout this script is in)
rem It also builds crash-control.exe, which crashes ONLY under a debugger:
rem harmless run bare, and the proof that saferun catches a crash.
setlocal
set "HERE=%~dp0"
set "OUT=%~1"
if "%OUT%"=="" if defined FLUIDEQ_SCRATCH set "OUT=%FLUIDEQ_SCRATCH%\tools"
if "%OUT%"=="" for %%i in ("%HERE%..\..\..\..\..\_claude-scratch\tools") do set "OUT=%%~fi"
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
if not exist "%VSWHERE%" (echo vswhere not found: Visual Studio is not installed & exit /b 1)
for /f "usebackq delims=" %%i in (`"%VSWHERE%" -latest -property installationPath`) do set "VS=%%i"
if not defined VS (echo no Visual Studio installation found & exit /b 1)
call "%VS%\VC\Auxiliary\Build\vcvars64.bat" >nul 2>&1 || exit /b 1
if not exist "%OUT%" mkdir "%OUT%"
pushd "%OUT%"
cl /nologo /O2 /EHsc /std:c++17 /W4 "%HERE%saferun.cpp" /Fe:saferun.exe /link /SUBSYSTEM:CONSOLE >nul || (popd & exit /b 1)
> crash-control.cpp echo #include ^<windows.h^>
>> crash-control.cpp echo int main() { if (IsDebuggerPresent()) { *(volatile int*)nullptr = 1; } return 0; }
cl /nologo /O2 crash-control.cpp /Fe:crash-control.exe >nul || (popd & exit /b 1)
del /q saferun.obj crash-control.obj crash-control.cpp 2>nul
popd
echo built %OUT%\saferun.exe and %OUT%\crash-control.exe
