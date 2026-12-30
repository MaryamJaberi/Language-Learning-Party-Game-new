# Dour Dutch (@dour_nl) Daily YouTube Gate-Protected Buffer Sync
# Runs youtube/youtube_auto_upload.py directly on Windows (outside sandbox).
# Strictly obeys V50: upload_gate.mjs runs before every upload/schedule.
# If no video is approved yet (NO_APPROVED_VIDEO), open slots stay empty with zero error alerts.

$ErrorActionPreference = "Continue"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$UploadScript = Join-Path $PSScriptRoot "youtube_auto_upload.py"
$LogDir = Join-Path $PSScriptRoot "logs"
$LogFile = Join-Path $LogDir "buffer-sync.log"

New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$Timestamp = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss zzz")

Set-Location $RepoRoot
Add-Content -Path $LogFile -Value "==================== $Timestamp ====================" -Encoding UTF8

$Output = & python $UploadScript --fill-buffer 7 --slots-per-day auto --max-uploads 5 2>&1
$ExitCode = $LASTEXITCODE
$OutputText = ($Output | Out-String).Trim()
Add-Content -Path $LogFile -Value $OutputText -Encoding UTF8
Add-Content -Path $LogFile -Value "EXIT_CODE: $ExitCode" -Encoding UTF8
exit $ExitCode
