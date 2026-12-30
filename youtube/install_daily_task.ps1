# One-click installer for the daily Dour Dutch (@dour_nl) Windows Task Scheduler job
# Schedules youtube/run_youtube_buffer_sync.ps1 daily at 08:00 local time (right after 07:30 factory)
# Usage:
#   powershell -ExecutionPolicy Bypass -File youtube/install_daily_task.ps1
#   powershell -ExecutionPolicy Bypass -File youtube/install_daily_task.ps1 -Uninstall

param(
    [string]$Time = "08:00",
    [switch]$Uninstall,
    [switch]$NoRunNow
)

$TaskName = "DourDutchYouTubeBufferSync"
$Runner = Join-Path $PSScriptRoot "run_youtube_buffer_sync.ps1"

if ($Uninstall) {
    schtasks /Delete /TN $TaskName /F
    Write-Host "Removed scheduled task: $TaskName"
    exit $LASTEXITCODE
}

if (-not (Test-Path $Runner)) {
    Write-Error "Missing runner script: $Runner"
    exit 1
}

$Cmd = "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$Runner`""
schtasks /Create /TN $TaskName /TR $Cmd /SC DAILY /ST $Time /F
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to create scheduled task $TaskName (exit $LASTEXITCODE)."
    exit $LASTEXITCODE
}

Write-Host "Scheduled task '$TaskName' installed cleanly (Daily at $Time)."
Write-Host "Log file: $(Join-Path $PSScriptRoot 'logs\buffer-sync.log')"

if (-not $NoRunNow) {
    Write-Host "Running '$TaskName' once right now to schedule ready queued videos..."
    schtasks /Run /TN $TaskName
}
