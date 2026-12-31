# Dour Dutch (@dour_nl): daily publishing run on Maryam's Windows computer, outside the Antigravity sandbox.
# Schedules only videos Maryam approved in the command room: youtube_auto_upload.py asks upload_gate.mjs before every upload.
# Nothing approved, no internet or no gate = nothing is uploaded and the slots stay empty.
#   powershell -ExecutionPolicy Bypass -File youtube\run_youtube_buffer_sync.ps1 -DryRun   (shows the plan, writes nothing to YouTube)
param([switch]$DryRun, [int]$Max = 5)

$ErrorActionPreference = "Continue"
$env:PYTHONIOENCODING = "utf-8"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$Queue = "youtube/master-youtube-queue.json"
$LogDir = Join-Path $PSScriptRoot "logs"
$LogFile = Join-Path $LogDir "buffer-sync.log"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
function Log($Text) { Write-Host $Text; Add-Content -Path $LogFile -Value $Text -Encoding UTF8 }

Set-Location $RepoRoot
# Without a git author the queue could not be recorded after an upload. A neutral name, for this run only.
if (-not (git config user.name) -or -not (git config user.email)) {
    $env:GIT_AUTHOR_NAME = $env:GIT_COMMITTER_NAME = "Dour Dutch publisher"
    $env:GIT_AUTHOR_EMAIL = $env:GIT_COMMITTER_EMAIL = "publisher@dour-nl.invalid"
}
Log "==================== $((Get-Date).ToString('yyyy-MM-dd HH:mm:ss zzz')) DryRun=$DryRun Max=$Max"

# An old queue could upload the same video twice, so a failed pull stops the run.
if ((git rev-parse --abbrev-ref HEAD) -ne "main") { Log "STOP: this folder is not on branch main."; exit 2 }
Log ((git pull --rebase --autostash origin main 2>&1 | Out-String).Trim())
if ((Test-Path ".git/rebase-merge") -or (Test-Path ".git/rebase-apply")) { git rebase --abort; Log "STOP: git pull had a conflict."; exit 2 }
git fetch --quiet origin main
if ([int](git rev-list --count HEAD..origin/main) -gt 0 -or (git diff --name-only --diff-filter=U)) { Log "STOP: the folder is not up to date with GitHub."; exit 2 }

# 2 a day, so that 7 days stay full. More only when Maryam asks for it.
$RunArgs = @("youtube/youtube_auto_upload.py", "--fill-buffer", "8", "--slots-per-day", "2", "--max-uploads", "$Max")
if ($DryRun) { $RunArgs += "--dry-run" }
$Out = & python $RunArgs 2>&1
$Code = $LASTEXITCODE
Log (($Out | Out-String).Trim())

# Record what was scheduled right away, so that the next run, Antigravity and Claude see it.
if (-not $DryRun) {
    if (git status --porcelain -- $Queue) {
        Log ((git commit --quiet -m "youtube: daily publishing run, queue updated" -- $Queue 2>&1 | Out-String).Trim())
        if ($LASTEXITCODE -ne 0) { Log "ERROR: the queue could not be committed. Record it on main before any other upload."; $Code = 3 }
    }
    # Also sends a queue commit that an earlier run could not push.
    if ([int](git rev-list --count origin/main..HEAD -- $Queue) -gt 0) {
        git pull --rebase --autostash origin main 2>&1 | Out-Null
        Log ((git push origin HEAD:main 2>&1 | Out-String).Trim())
        if ($LASTEXITCODE -ne 0) { Log "ERROR: the queue was saved here but not pushed. Push it to main before any other upload."; $Code = 3 }
    }
}
Log "EXIT_CODE: $Code"
exit $Code
