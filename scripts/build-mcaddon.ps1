$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$Root = Split-Path -Parent $PSScriptRoot
$BpDir = Join-Path $Root "behavior_pack"
$RpDir = Join-Path $Root "resource_pack"
$DistDir = Join-Path $Root "dist"
$OutFile = Join-Path $DistDir "GreekGodsBigThree.mcaddon"

Write-Output "=== Step 1: Generating pixel-art assets ==="
& (Join-Path $PSScriptRoot "generate-assets.ps1")

Write-Output "=== Step 2: Validating JSON files and BOM absence ==="
$jsonFiles = Get-ChildItem -Path $BpDir, $RpDir -Recurse -Filter "*.json"
$errors = New-Object System.Collections.Generic.List[string]

foreach ($jf in $jsonFiles) {
    $bytes = [System.IO.File]::ReadAllBytes($jf.FullName)
    if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
        $errors.Add("UTF-8 BOM detected in $($jf.FullName)")
    }
    try {
        $text = [System.Text.Encoding]::UTF8.GetString($bytes)
        $null = $text | ConvertFrom-Json
    } catch {
        $errors.Add("Invalid JSON in $($jf.FullName): $($_.Exception.Message)")
    }
}
Write-Output "Validated $($jsonFiles.Count) JSON files."

Write-Output "=== Step 3: Cross-checking manifests, items, entities, and textures ==="
$bpManifest = Get-Content (Join-Path $BpDir "manifest.json") -Raw | ConvertFrom-Json
$rpManifest = Get-Content (Join-Path $RpDir "manifest.json") -Raw | ConvertFrom-Json

$rpHeaderUuid = $rpManifest.header.uuid
$rpDep = $bpManifest.dependencies | Where-Object { $_.uuid -eq $rpHeaderUuid }
if (-not $rpDep) {
    $errors.Add("BP manifest does not depend on RP header UUID $rpHeaderUuid")
}

$itemTextureJson = Get-Content (Join-Path $RpDir "textures\item_texture.json") -Raw | ConvertFrom-Json
$itemFiles = Get-ChildItem -Path (Join-Path $BpDir "items") -Filter "*.json"
foreach ($itemFile in $itemFiles) {
    $itemObj = Get-Content $itemFile.FullName -Raw | ConvertFrom-Json
    $iconKey = $itemObj."minecraft:item".components."minecraft:icon"
    if (-not $itemTextureJson.texture_data.PSObject.Properties[$iconKey]) {
        $errors.Add("Item icon key '$iconKey' missing from item_texture.json")
    } else {
        $texRel = $itemTextureJson.texture_data.$iconKey.textures
        $texPath = Join-Path $RpDir ($texRel.Replace('/', '\') + ".png")
        if (-not (Test-Path $texPath)) {
            $errors.Add("Missing item texture PNG: $texPath")
        }
    }
    if ($itemObj."minecraft:item".components.PSObject.Properties["minecraft:custom_components"]) {
        $errors.Add("Deprecated minecraft:custom_components found in $($itemFile.FullName)")
    }
}

$geoJson = Get-Content (Join-Path $RpDir "models\entity\greek_god.geo.json") -Raw | ConvertFrom-Json
$geoId = $geoJson."minecraft:geometry"[0].description.identifier
$rcJson = Get-Content (Join-Path $RpDir "render_controllers\greek_god.render_controllers.json") -Raw | ConvertFrom-Json
$rcKeys = @($rcJson.render_controllers.PSObject.Properties.Name)

$bpEntities = Get-ChildItem -Path (Join-Path $BpDir "entities") -Filter "*.json"
foreach ($entFile in $bpEntities) {
    $bpEnt = Get-Content $entFile.FullName -Raw | ConvertFrom-Json
    $entId = $bpEnt."minecraft:entity".description.identifier
    if ($bpEnt."minecraft:entity".components.PSObject.Properties["minecraft:hitbox"]) {
        $errors.Add("Use minecraft:collision_box instead of minecraft:hitbox in $($entFile.FullName)")
    }
    $baseName = [System.IO.Path]::GetFileNameWithoutExtension($entFile.Name)
    $rpEntPath = Join-Path $RpDir "entity\$baseName.entity.json"
    if (-not (Test-Path $rpEntPath)) {
        $errors.Add("Missing RP client entity file for $entId at $rpEntPath")
        continue
    }
    $rpEnt = Get-Content $rpEntPath -Raw | ConvertFrom-Json
    if ($rpEnt.format_version -ne "1.10.0") {
        $errors.Add("RP client entity format_version should be 1.10.0 in $rpEntPath")
    }
    $rpEntId = $rpEnt."minecraft:client_entity".description.identifier
    if ($rpEntId -ne $entId) {
        $errors.Add("Entity ID mismatch: BP=$entId RP=$rpEntId")
    }
    $entGeo = $rpEnt."minecraft:client_entity".description.geometry.default
    if ($entGeo -ne $geoId) {
        $errors.Add("Geometry mismatch in ${rpEntPath}: $entGeo != $geoId")
    }
    $entTex = $rpEnt."minecraft:client_entity".description.textures.default
    $entTexPath = Join-Path $RpDir ($entTex.Replace('/', '\') + ".png")
    if (-not (Test-Path $entTexPath)) {
        $errors.Add("Missing entity texture PNG: $entTexPath")
    }
    foreach ($rcRef in $rpEnt."minecraft:client_entity".description.render_controllers) {
        if ($rcKeys -notcontains $rcRef) {
            $errors.Add("Missing render controller '$rcRef' referenced by $rpEntPath")
        }
    }
}

Write-Output "=== Step 4: Verifying PNG dimensions ==="
$expectedPngs = @{
    (Join-Path $BpDir "pack_icon.png") = @(128, 128)
    (Join-Path $RpDir "pack_icon.png") = @(128, 128)
    (Join-Path $RpDir "textures\items\olympus_oracle.png") = @(16, 16)
    (Join-Path $RpDir "textures\items\divine_conduit.png") = @(16, 16)
    (Join-Path $RpDir "textures\entity\zeus.png") = @(64, 64)
    (Join-Path $RpDir "textures\entity\poseidon.png") = @(64, 64)
    (Join-Path $RpDir "textures\entity\hades.png") = @(64, 64)
    (Join-Path $RpDir "textures\entity\underworld_shade.png") = @(64, 64)
}
foreach ($kv in $expectedPngs.GetEnumerator()) {
    if (-not (Test-Path $kv.Key)) {
        $errors.Add("Missing PNG: $($kv.Key)")
        continue
    }
    $img = [System.Drawing.Image]::FromFile($kv.Key)
    if ($img.Width -ne $kv.Value[0] -or $img.Height -ne $kv.Value[1]) {
        $errors.Add("Wrong PNG dimensions for $($kv.Key): $($img.Width)x$($img.Height)")
    }
    $img.Dispose()
}

Write-Output "=== Step 5: Static JS validation ==="
$jsFiles = Get-ChildItem -Path (Join-Path $BpDir "scripts") -Filter "*.js"
$bannedPatterns = @(
    @{ Pattern = "runCommandAsync"; Label = "removed V1 API runCommandAsync" },
    @{ Pattern = "world\.playSound"; Label = "removed V1 API world.playSound" },
    @{ Pattern = "\.isValid\s*\("; Label = "removed V1 method .isValid()" },
    @{ Pattern = "worldInitialize"; Label = "removed V1 event worldInitialize" },
    @{ Pattern = "CustomCommandPermissionLevel"; Label = "renamed enum CustomCommandPermissionLevel" },
    @{ Pattern = "minecraft:custom_components"; Label = "deprecated minecraft:custom_components" }
)
$exportMap = @{}
foreach ($jsf in $jsFiles) {
    $bytes = [System.IO.File]::ReadAllBytes($jsf.FullName)
    if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
        $errors.Add("UTF-8 BOM detected in $($jsf.FullName)")
    }
    $content = [System.Text.Encoding]::UTF8.GetString($bytes)

    foreach ($rule in $bannedPatterns) {
        if ($content -match $rule.Pattern) {
            $errors.Add("Banned pattern ($($rule.Label)) found in $($jsf.Name)")
        }
    }

    # Check raw section sign in JS source
    if ($content.Contains([char]0x00A7)) {
        $errors.Add("Raw section sign character found in $($jsf.Name); use \u00a7")
    }

    # Balance check for braces and parens (ignoring string literals and comments)
    $scrubbed = [regex]::Replace($content, '//[^\r\n]*|/\*[\s\S]*?\*/|"(?:\\.|[^"\\])*"|''(?:\\.|[^''\\])*''|`(?:\\.|[^`\\])*`', '')
    $braceDelta = ([regex]::Matches($scrubbed, '\{').Count) - ([regex]::Matches($scrubbed, '\}').Count)
    $parenDelta = ([regex]::Matches($scrubbed, '\(').Count) - ([regex]::Matches($scrubbed, '\)').Count)
    if ($braceDelta -ne 0) {
        $errors.Add("Unbalanced braces (delta=$braceDelta) in $($jsf.Name)")
    }
    if ($parenDelta -ne 0) {
        $errors.Add("Unbalanced parens (delta=$parenDelta) in $($jsf.Name)")
    }

    # Collect named exports
    $exports = New-Object System.Collections.Generic.HashSet[string]
    foreach ($m in [regex]::Matches($content, 'export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_]+)')) {
        [void]$exports.Add($m.Groups[1].Value)
    }
    $exportMap[$jsf.Name] = $exports
}

# Verify relative imports resolve to real files and exported symbols
foreach ($jsf in $jsFiles) {
    $content = [System.IO.File]::ReadAllText($jsf.FullName, [System.Text.Encoding]::UTF8)
    foreach ($m in [regex]::Matches($content, 'import\s*\{([^}]*)\}\s*from\s*"\.\/([^"]+)"')) {
        $rawNames = $m.Groups[1].Value
        $targetFile = $m.Groups[2].Value
        if (-not $exportMap.ContainsKey($targetFile)) {
            $errors.Add("Import target '$targetFile' in $($jsf.Name) does not exist")
            continue
        }
        $names = $rawNames -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' }
        foreach ($sym in $names) {
            $origSym = ($sym -split '\s+as\s+')[0].Trim()
            if (-not $exportMap[$targetFile].Contains($origSym)) {
                $errors.Add("Symbol '$origSym' imported by $($jsf.Name) is not exported by $targetFile")
            }
        }
    }
}
Write-Output "Validated $($jsFiles.Count) JS script files."

if ($errors.Count -gt 0) {
    Write-Output "=== VALIDATION FAILED ==="
    foreach ($e in $errors) {
        Write-Output "ERROR: $e"
    }
    exit 1
}

Write-Output "=== Step 6: Packaging .mcaddon and standalone .mcpack files with forward-slash ZIP paths ==="
New-Item -ItemType Directory -Force -Path $DistDir | Out-Null

function Add-FolderToZip($zipArchive, [string]$folderPath, [string]$prefix) {
    $files = Get-ChildItem -Path $folderPath -Recurse -File
    foreach ($file in $files) {
        $rel = $file.FullName.Substring($folderPath.Length).TrimStart('\', '/').Replace('\', '/')
        $entryName = if ($prefix -ne "") { "$prefix/$rel" } else { $rel }
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zipArchive,
            $file.FullName,
            $entryName,
            [System.IO.Compression.CompressionLevel]::Optimal
        )
    }
}

function Build-Archive([string]$archivePath, [array]$sources) {
    if (Test-Path $archivePath) {
        Remove-Item $archivePath -Force
    }
    $zip = [System.IO.Compression.ZipFile]::Open($archivePath, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($src in $sources) {
            Add-FolderToZip $zip $src.Path $src.Prefix
        }
    } finally {
        $zip.Dispose()
    }
    $info = Get-Item $archivePath
    Write-Output "Built: $($info.FullName) ($($info.Length) bytes)"
}

$OutBpMcpack = Join-Path $DistDir "GreekGodsBigThree_BP.mcpack"
$OutRpMcpack = Join-Path $DistDir "GreekGodsBigThree_RP.mcpack"

Build-Archive $OutFile @(
    @{ Path = $BpDir; Prefix = "GreekGods_BP" },
    @{ Path = $RpDir; Prefix = "GreekGods_RP" }
)
Build-Archive $OutBpMcpack @(
    @{ Path = $BpDir; Prefix = "" }
)
Build-Archive $OutRpMcpack @(
    @{ Path = $RpDir; Prefix = "" }
)
