# Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later
#
# What the FluidEQ that is open now costs, read from Windows' own counters.
# Reads and nothing else: it starts nothing, touches no window and changes
# nothing. One line per process and one for all of them.
#
#   powershell -NoProfile -File scripts/window-cost/probe-app.ps1 [-Seconds 10] [-State "Library, playing"] [-Out file.json]
#
# Own memory is Task Manager's "Memory" column (the private working set) and
# what the process has asked for in all (private bytes). Summed working sets
# are not shown: every process counts the same shared pages of Chromium again,
# and the sum came out several hundred megabytes too high.

param(
  [int]$Seconds = 10,
  [string]$State = '',
  [string]$Out = ''
)

$ErrorActionPreference = 'Stop'

# The installed app's own program; a development copy runs as electron.exe and
# its numbers are not the ones a person has.
$app = Get-CimInstance Win32_Process -Filter "Name = 'FluidEQ.exe'"
if (-not $app) {
  Write-Output 'No installed FluidEQ is open.'
  exit 1
}

$root = $app | Where-Object { $_.CommandLine -notmatch '--type=' } | Select-Object -First 1
$all = Get-CimInstance Win32_Process
$tree = @($root)
$parents = @($root.ProcessId)
while ($parents.Count -gt 0) {
  $children = @($all | Where-Object { $parents -contains $_.ParentProcessId -and $_.CreationDate -ge $root.CreationDate })
  $tree += $children
  $parents = @($children | ForEach-Object { $_.ProcessId })
}
$ids = @($tree | ForEach-Object { $_.ProcessId } | Sort-Object -Unique)

function Get-Role($process) {
  $line = [string]$process.CommandLine
  if ($line -match '--type=renderer') { return 'window' }
  if ($line -match '--type=gpu-process') { return 'graphics' }
  if ($line -match 'utility-sub-type=([\w.]+)') { return "helper $($Matches[1])" }
  if ($line -match '--type=(\S+)') { return $Matches[1] }
  if ($process.ProcessId -eq $root.ProcessId) { return 'main' }
  return $process.Name
}

function Get-Spent {
  $spent = @{}
  Get-CimInstance Win32_Process | Where-Object { $ids -contains $_.ProcessId } | ForEach-Object {
    $spent[[int]$_.ProcessId] = ($_.KernelModeTime + $_.UserModeTime) / 1e7
  }
  return $spent
}

# The graphics card's memory and time, which Windows keeps per process.
function Get-Graphics {
  $card = @{}
  $names = '\GPU Process Memory(*)\Dedicated Usage', '\GPU Process Memory(*)\Shared Usage', '\GPU Engine(*)\Utilization Percentage'
  foreach ($sample in (Get-Counter -Counter $names -ErrorAction SilentlyContinue).CounterSamples) {
    if ($sample.InstanceName -match '^pid_(\d+)_' -and $ids -contains [int]$Matches[1]) {
      $id = [int]$Matches[1]
      if (-not $card[$id]) { $card[$id] = @{ dedicated = 0.0; shared = 0.0; busy = 0.0 } }
      if ($sample.Path -match 'dedicated usage') { $card[$id].dedicated += $sample.CookedValue / 1MB }
      elseif ($sample.Path -match 'shared usage') { $card[$id].shared += $sample.CookedValue / 1MB }
      else { $card[$id].busy += $sample.CookedValue }
    }
  }
  return $card
}

$before = Get-Spent
$clock = [Diagnostics.Stopwatch]::StartNew()
# The length of the reading is what is being measured, so a clock ends it.
Start-Sleep -Seconds $Seconds
$after = Get-Spent
$elapsed = $clock.Elapsed.TotalSeconds
$graphics = Get-Graphics
$private = @{}
Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $ids -contains $_.IDProcess } | ForEach-Object {
  $private[[int]$_.IDProcess] = @{ own = $_.WorkingSetPrivate / 1MB; asked = $_.PrivateBytes / 1MB }
}

$rows = foreach ($process in $tree | Sort-Object ProcessId -Unique) {
  $id = [int]$process.ProcessId
  if (-not $private[$id]) { continue }
  $card = $graphics[$id]
  [pscustomobject]@{
    Role        = Get-Role $process
    OwnMB       = [math]::Round($private[$id].own, 1)
    AskedMB     = [math]::Round($private[$id].asked, 1)
    CpuPercent  = [math]::Round(100 * ($after[$id] - $before[$id]) / $elapsed, 1)
    CardMB      = if ($card) { [math]::Round($card.dedicated + $card.shared, 1) } else { 0 }
    CardPercent = if ($card) { [math]::Round($card.busy, 1) } else { 0 }
  }
}
$rows = @($rows | Sort-Object OwnMB -Descending)
$sum = [pscustomobject]@{
  Role        = 'ALL'
  OwnMB       = [math]::Round(($rows | Measure-Object OwnMB -Sum).Sum, 1)
  AskedMB     = [math]::Round(($rows | Measure-Object AskedMB -Sum).Sum, 1)
  CpuPercent  = [math]::Round(($rows | Measure-Object CpuPercent -Sum).Sum, 1)
  CardMB      = [math]::Round(($rows | Measure-Object CardMB -Sum).Sum, 1)
  CardPercent = [math]::Round(($rows | Measure-Object CardPercent -Sum).Sum, 1)
}

$open = [int]((Get-Date) - $root.CreationDate).TotalMinutes
Write-Output "FluidEQ $((Get-Item $root.ExecutablePath).VersionInfo.ProductVersion), open for $open min$(if ($State) { ", $State" }). CpuPercent is of one core."
($rows + $sum) | Format-Table -AutoSize | Out-String -Width 120

if ($Out) {
  [pscustomobject]@{
    taken     = (Get-Date).ToString('o')
    state     = $State
    openMin   = $open
    seconds   = $elapsed
    processes = $rows
    all       = $sum
  } | ConvertTo-Json -Depth 4 | Out-File -FilePath $Out -Encoding utf8
}
