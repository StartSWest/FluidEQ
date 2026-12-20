# What the machine is doing before a heavy job: free memory, the biggest
# processes, and any heavy job already running from ANY session (a Jest run,
# a webpack build, electron-builder, a native compile, a headless Chrome).
#
#   powershell -NoProfile -File ram-snapshot.ps1
#
# A dev app can run elevated: a normal shell cannot read its processes'
# command lines (they show empty) but tasklist still counts them, which
# is why both are used. Start nothing heavy when free memory is under a
# quarter of the total, or when another heavy job is listed: wait for it to
# end (on the process, never on a timer), or stop an idle server of your own.
$ErrorActionPreference = 'Stop'
$os = Get-CimInstance Win32_OperatingSystem
$totalGb = [math]::Round($os.TotalVisibleMemorySize / 1MB, 1)
$freeGb = [math]::Round($os.FreePhysicalMemory / 1MB, 1)
$share = [math]::Round(100 * $os.FreePhysicalMemory / $os.TotalVisibleMemorySize)
"Memory: $freeGb GB free of $totalGb GB ($share% free)"
if ($share -lt 25) { "  UNDER A QUARTER FREE: stop idle processes of your own before anything heavy" }

"`nBiggest processes:"
Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 12 |
  ForEach-Object { "  {0,-28} {1,6:N0} MB  pid {2}" -f $_.ProcessName, ($_.WorkingSet64 / 1MB), $_.Id }

"`nCounts (tasklist sees elevated processes too):"
foreach ($image in 'node.exe', 'electron.exe', 'chrome.exe', 'cl.exe', 'cmake.exe', 'ninja.exe') {
  $rows = @(tasklist /FI "IMAGENAME eq $image" /FO CSV /NH 2>$null | Where-Object { $_ -match '^"' })
  "  {0,-14} {1}" -f $image, $rows.Count
}

"`nHeavy jobs running now (by command line; elevated ones show no command line):"
# Only the processes that do the work: shells and consoles quoting these words are noise.
$heavy = 'jest|webpack|electron-builder|build-native-dsp|run-tests-one-worker|--headless=new|pnpm(\.cjs)? (install|package)|typescript[\\/]bin[\\/]tsc'
$workers = 'node.exe', 'chrome.exe', 'cmake.exe', 'ninja.exe', 'cl.exe', 'link.exe'
$found = Get-CimInstance Win32_Process |
  Where-Object {
    $workers -contains $_.Name -and $_.CommandLine -and $_.ProcessId -ne $PID -and
    ($_.Name -ne 'chrome.exe' -or $_.CommandLine -notmatch '--type=') -and
    ($_.CommandLine -match $heavy -or $_.Name -in 'cmake.exe', 'ninja.exe', 'cl.exe', 'link.exe')
  }
if (-not $found) { "  none visible" }
foreach ($p in $found) {
  $line = $p.CommandLine
  if ($line.Length -gt 150) { $line = $line.Substring(0, 150) + '...' }
  "  pid {0,-6} {1}" -f $p.ProcessId, $line
}
