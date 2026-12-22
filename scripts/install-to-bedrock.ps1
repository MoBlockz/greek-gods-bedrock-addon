param(
    [string]$UserId = ""
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$BpSrc = Join-Path $Root "behavior_pack"
$RpSrc = Join-Path $Root "resource_pack"

$UsersRoot = Join-Path $env:APPDATA "Minecraft Bedrock\Users"
$TargetBase = $null

if ($UserId -ne "") {
    $candidate = Join-Path $UsersRoot "$UserId\games\com.mojang"
    if (Test-Path $candidate) { $TargetBase = $candidate }
} else {
    $candidates = Get-ChildItem $UsersRoot -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -ne "Shared" -and (Test-Path (Join-Path $_.FullName "games\com.mojang\development_behavior_packs")) }
    if ($candidates.Count -gt 0) {
        $TargetBase = Join-Path $candidates[0].FullName "games\com.mojang"
    }
}

if (-not $TargetBase) {
    $uwpBase = Join-Path $env:LOCALAPPDATA "Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang"
    if (Test-Path $uwpBase) {
        $TargetBase = $uwpBase
    }
}

if (-not $TargetBase) {
    throw "Could not find a Minecraft Bedrock com.mojang folder. Pass -UserId <id> or import dist\GreekGodsBigThree.mcaddon directly."
}

$BpDest = Join-Path $TargetBase "development_behavior_packs\GreekGods_BP"
$RpDest = Join-Path $TargetBase "development_resource_packs\GreekGods_RP"

New-Item -ItemType Directory -Force -Path $BpDest, $RpDest | Out-Null
Remove-Item "$BpDest\*" -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item "$RpDest\*" -Recurse -Force -ErrorAction SilentlyContinue

Copy-Item "$BpSrc\*" -Destination $BpDest -Recurse -Force
Copy-Item "$RpSrc\*" -Destination $RpDest -Recurse -Force

Write-Output "Installed Behavior Pack to: $BpDest"
Write-Output "Installed Resource Pack to: $RpDest"
Write-Output "Restart Minecraft Bedrock or reload the world to apply changes."
