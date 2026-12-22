$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = Split-Path -Parent $PSScriptRoot
$BpIcon = Join-Path $Root "behavior_pack\pack_icon.png"
$RpIcon = Join-Path $Root "resource_pack\pack_icon.png"
$ItemsDir = Join-Path $Root "resource_pack\textures\items"
$EntitiesDir = Join-Path $Root "resource_pack\textures\entity"

New-Item -ItemType Directory -Force -Path $ItemsDir, $EntitiesDir | Out-Null

function New-Color([string]$hex, [int]$alpha = 255) {
    $h = $hex.TrimStart('#')
    $r = [Convert]::ToInt32($h.Substring(0, 2), 16)
    $g = [Convert]::ToInt32($h.Substring(2, 2), 16)
    $b = [Convert]::ToInt32($h.Substring(4, 2), 16)
    return [System.Drawing.Color]::FromArgb($alpha, $r, $g, $b)
}

function Fill-Rect([System.Drawing.Bitmap]$bmp, [int]$x, [int]$y, [int]$w, [int]$h, [System.Drawing.Color]$color) {
    for ($iy = $y; $iy -lt ($y + $h); $iy++) {
        if ($iy -lt 0 -or $iy -ge $bmp.Height) { continue }
        for ($ix = $x; $ix -lt ($x + $w); $ix++) {
            if ($ix -lt 0 -or $ix -ge $bmp.Width) { continue }
            $bmp.SetPixel($ix, $iy, $color)
        }
    }
}

function Set-Px([System.Drawing.Bitmap]$bmp, [int]$x, [int]$y, [System.Drawing.Color]$color) {
    if ($x -ge 0 -and $x -lt $bmp.Width -and $y -ge 0 -and $y -lt $bmp.Height) {
        $bmp.SetPixel($x, $y, $color)
    }
}

function Draw-Pixels([System.Drawing.Bitmap]$bmp, [array]$points, [System.Drawing.Color]$color) {
    foreach ($pt in $points) {
        Set-Px $bmp $pt[0] $pt[1] $color
    }
}

function New-Palette([string[]]$entries) {
    $dict = New-Object 'System.Collections.Generic.Dictionary[string, System.Drawing.Color]'
    foreach ($entry in $entries) {
        $ch = $entry.Substring(0, 1)
        $hex = $entry.Substring(2).Trim()
        $dict[$ch] = New-Color $hex
    }
    return $dict
}

function Draw-Grid([System.Drawing.Bitmap]$bmp, [int]$ox, [int]$oy, [string[]]$rows, $palette) {
    for ($r = 0; $r -lt $rows.Length; $r++) {
        $line = $rows[$r]
        for ($c = 0; $c -lt $line.Length; $c++) {
            $ch = $line.Substring($c, 1)
            if ($ch -eq '.' -or $ch -eq ' ') { continue }
            if ($palette.ContainsKey($ch)) {
                Set-Px $bmp ($ox + $c) ($oy + $r) $palette[$ch]
            }
        }
    }
}

function New-TransparentBitmap([int]$w, [int]$h) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $clear = [System.Drawing.Color]::FromArgb(0, 0, 0, 0)
    Fill-Rect $bmp 0 0 $w $h $clear
    return $bmp
}

function Save-Png([System.Drawing.Bitmap]$bmp, [string]$path) {
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Output "Generated: $path"
}

function Draw-GodSkin(
    [string]$path,
    [string]$skinHex,
    [string]$skinShadeHex,
    [string]$hairHex,
    [string]$beardHex,
    [string]$eyeHex,
    [string]$robeHex,
    [string]$robeShadeHex,
    [string]$trimHex,
    [string]$accentHex,
    [string]$crownHex,
    [string]$bootHex,
    [int]$skinAlpha = 255
) {
    $bmp = New-TransparentBitmap 64 64
    $skin = New-Color $skinHex $skinAlpha
    $skinShade = New-Color $skinShadeHex $skinAlpha
    $hair = New-Color $hairHex $skinAlpha
    $beard = New-Color $beardHex $skinAlpha
    $eye = New-Color $eyeHex 255
    $robe = New-Color $robeHex $skinAlpha
    $robeShade = New-Color $robeShadeHex $skinAlpha
    $trim = New-Color $trimHex 255
    $accent = New-Color $accentHex 255
    $crown = New-Color $crownHex 255
    $boot = New-Color $bootHex $skinAlpha

    # HEAD (8x8x8 at UV 0,0)
    Fill-Rect $bmp 8 0 8 8 $hair
    Fill-Rect $bmp 16 0 8 8 $skinShade
    Fill-Rect $bmp 0 8 8 8 $hair
    Fill-Rect $bmp 16 8 8 8 $hair
    Fill-Rect $bmp 24 8 8 8 $hair
    Fill-Rect $bmp 8 8 8 8 $skin
    Fill-Rect $bmp 8 8 8 2 $hair
    Fill-Rect $bmp 8 10 1 2 $hair
    Fill-Rect $bmp 15 10 1 2 $hair
    Fill-Rect $bmp 9 11 2 1 $eye
    Fill-Rect $bmp 13 11 2 1 $eye
    Fill-Rect $bmp 8 13 8 3 $beard
    Fill-Rect $bmp 10 12 4 1 $skinShade
    Fill-Rect $bmp 11 13 2 1 $skinShade

    # HAT OVERLAY (UV 32,0)
    Fill-Rect $bmp 32 10 8 1 $crown
    Fill-Rect $bmp 40 10 8 1 $crown
    Fill-Rect $bmp 48 10 8 1 $crown
    Fill-Rect $bmp 56 10 8 1 $crown
    Set-Px $bmp 40 9 $crown
    Set-Px $bmp 42 9 $crown
    Set-Px $bmp 43 8 $accent
    Set-Px $bmp 44 8 $accent
    Set-Px $bmp 45 9 $crown
    Set-Px $bmp 47 9 $crown
    Set-Px $bmp 35 9 $crown
    Set-Px $bmp 37 9 $crown
    Set-Px $bmp 51 9 $crown
    Set-Px $bmp 53 9 $crown
    Set-Px $bmp 59 9 $crown
    Set-Px $bmp 60 9 $crown

    # BODY (UV 16,16)
    Fill-Rect $bmp 20 16 8 4 $robe
    Fill-Rect $bmp 28 16 8 4 $robeShade
    Fill-Rect $bmp 16 20 24 12 $robe
    Fill-Rect $bmp 20 20 8 1 $trim
    Fill-Rect $bmp 20 27 8 2 $trim
    Fill-Rect $bmp 23 27 2 2 $accent
    Fill-Rect $bmp 20 31 8 1 $trim
    Fill-Rect $bmp 32 20 8 1 $trim
    Fill-Rect $bmp 32 27 8 2 $trim
    Fill-Rect $bmp 20 29 8 2 $robeShade
    Fill-Rect $bmp 32 29 8 2 $robeShade

    # JACKET OVERLAY (UV 16,32)
    for ($i = 0; $i -lt 8; $i++) {
        Set-Px $bmp (20 + $i) (36 + $i) $trim
        Set-Px $bmp (20 + $i) (37 + $i) $accent
        Set-Px $bmp (39 - $i) (36 + $i) $trim
    }
    Fill-Rect $bmp 20 47 8 1 $trim
    Fill-Rect $bmp 32 47 8 1 $trim

    # RIGHT ARM (UV 40,16)
    Fill-Rect $bmp 44 16 4 4 $robe
    Fill-Rect $bmp 48 16 4 4 $skinShade
    Fill-Rect $bmp 40 20 16 5 $robe
    Fill-Rect $bmp 40 25 16 1 $trim
    Fill-Rect $bmp 40 26 16 6 $skin
    Fill-Rect $bmp 40 28 16 2 $trim
    Fill-Rect $bmp 40 31 16 1 $accent

    # RIGHT SLEEVE OVERLAY (UV 40,32)
    Fill-Rect $bmp 40 36 16 1 $trim
    Fill-Rect $bmp 40 40 16 1 $accent

    # LEFT ARM (UV 32,48)
    Fill-Rect $bmp 36 48 4 4 $robe
    Fill-Rect $bmp 40 48 4 4 $skinShade
    Fill-Rect $bmp 32 52 16 5 $robe
    Fill-Rect $bmp 32 57 16 1 $trim
    Fill-Rect $bmp 32 58 16 6 $skin
    Fill-Rect $bmp 32 60 16 2 $trim
    Fill-Rect $bmp 32 63 16 1 $accent

    # LEFT SLEEVE OVERLAY (UV 48,48)
    Fill-Rect $bmp 48 52 16 1 $trim
    Fill-Rect $bmp 48 56 16 1 $accent

    # RIGHT LEG (UV 0,16)
    Fill-Rect $bmp 4 16 4 4 $robeShade
    Fill-Rect $bmp 8 16 4 4 $boot
    Fill-Rect $bmp 0 20 16 7 $robeShade
    Fill-Rect $bmp 0 27 16 1 $trim
    Fill-Rect $bmp 0 28 16 4 $boot

    # RIGHT PANTS OVERLAY (UV 0,32)
    Fill-Rect $bmp 0 36 16 1 $trim

    # LEFT LEG (UV 16,48)
    Fill-Rect $bmp 20 48 4 4 $robeShade
    Fill-Rect $bmp 24 48 4 4 $boot
    Fill-Rect $bmp 16 52 16 7 $robeShade
    Fill-Rect $bmp 16 59 16 1 $trim
    Fill-Rect $bmp 16 60 16 4 $boot

    # LEFT PANTS OVERLAY (UV 0,48)
    Fill-Rect $bmp 0 52 16 1 $trim

    Save-Png $bmp $path
}

# ==============================================================================
# ZEUS (Reference: IMG_0751.jpeg)
# Bronzed muscular torso, shaggy silver-white hair & beard, glowing cyan-white
# eyes, diagonal white-and-gold checkered sash, golden belt w/ cyan buckle gem,
# ornate gold pauldron & bracers w/ cyan gems on left arm, gold cuff on right,
# white Olympian leggings w/ sky-blue stripes & gold bands, dark brown sandals.
# ==============================================================================
function Draw-ZeusSkin([string]$path) {
    $bmp = New-TransparentBitmap 64 64
    $p = New-Palette @(
        "W:#F8FAFC", # hair bright / white leggings
        "w:#E2E8F0", # hair light / white shade
        "H:#CBD5E1", # hair mid
        "h:#B4BDD0", # hair shadow
        "S:#F3B285", # skin highlight
        "s:#E59866", # skin mid
        "d:#CC7B4C", # skin shade
        "m:#B5623A", # skin deep / lips
        "E:#E0FFFF", # glowing cyan-white eye
        "e:#A5F3FC", # eye glow edge
        "G:#FDE047", # gold highlight
        "g:#F59E0B", # gold mid
        "o:#D97706", # gold shade
        "O:#B45309", # gold dark
        "C:#67E8F9", # cyan gem bright
        "c:#22D3EE", # cyan gem core
        "B:#38BDF8", # sky-blue stripe
        "b:#0284C7", # blue stripe shade
        "L:#78350F", # leather highlight
        "l:#451A03", # leather mid
        "k:#291206"  # leather sole dark
    )

    # HEAD top & bottom
    Draw-Grid $bmp 8 0 @(
        "hHwwWwwh",
        "HwwWWwwH",
        "wWWwwWWw",
        "WWWWWWWW",
        "wWWwwWww",
        "HwwWWwwH",
        "HwWWwWwH",
        "hHwwwwHh"
    ) $p
    Fill-Rect $bmp 16 0 8 8 $p['d']

    # HEAD right (viewer left), front, left (viewer right), back
    Draw-Grid $bmp 0 8 @(
        "hHwwWWww",
        "HwwWWWWw",
        "HwwWWwWw",
        "HwwWwwds",
        "hHwWwdds",
        "hHwwWwss",
        "hHHwwwwH",
        ".hHwwHH."
    ) $p
    Draw-Grid $bmp 8 8 @(
        "WwWwwWWw",
        "WwsSSswW",
        "WdsSSsdW",
        "wEeSSeEw",
        "wdsSSsdw",
        "WwwmmwwW",
        "wWwwwwWw",
        "HwwWWwwH"
    ) $p
    Draw-Grid $bmp 16 8 @(
        "wwWWwwHh",
        "wWWWWwwH",
        "wWwWWwwH",
        "sdwWwwHw",
        "sddwWwHh",
        "sswWwwHh",
        "HwwwwHHh",
        ".HHwwHh."
    ) $p
    Draw-Grid $bmp 24 8 @(
        "hHwwwwHh",
        "HwwWWwwH",
        "WwWWWWwW",
        "WWWWWWWW",
        "wWWwwWWw",
        "HwWWWWwH",
        "hHwwwwHh",
        "hhHHHHhh"
    ) $p

    # HAT overlay (shaggy 3D white hair locks + chunky beard)
    Draw-Grid $bmp 40 0 @(
        ".W.wW.w.",
        "wWW..WWw",
        ".w....w.",
        "........",
        "........",
        "........",
        ".W....W.",
        "wWw..wWw"
    ) $p
    Draw-Grid $bmp 32 8 @(
        ".HwwWw..",
        "HwwWww..",
        "Hww..w..",
        ".Hw..w..",
        ".Hw.....",
        ".hHw.w..",
        "..HwH...",
        "........"
    ) $p
    Draw-Grid $bmp 40 8 @(
        "Ww.WW.wW",
        "W..ww..W",
        "w......w",
        "........",
        "........",
        "wwW..Www",
        "wWWwwWWw",
        ".HwwwwH."
    ) $p
    Draw-Grid $bmp 48 8 @(
        "..wWwwH.",
        "..wwWwwH",
        "..w..wwH",
        "..w..wH.",
        ".....wH.",
        "..w.wHh.",
        "...HwH..",
        "........"
    ) $p
    Draw-Grid $bmp 56 8 @(
        "HwwWWwwH",
        "wW.ww.Ww",
        "w......w",
        "........",
        "H..ww..H",
        "h.wWWw.h",
        "..HwwH..",
        "...HH..."
    ) $p

    # BODY top (shoulders) & bottom
    Draw-Grid $bmp 20 16 @(
        "dssSSsGg",
        "dSSSSsGg",
        "dSSssSGg",
        "dsSSSSgo"
    ) $p
    Fill-Rect $bmp 28 16 8 4 $p['o']

    # BODY right side (16..19, 20..31)
    Draw-Grid $bmp 16 20 @(
        "dsSd",
        "dSSd",
        "dsSd",
        "dssd",
        "dsSd",
        "dssd",
        "dgoO",
        "Ggog",
        "gGGg",
        "oggo",
        "OggO",
        "oOOo"
    ) $p
    # BODY front (20..27, 20..31) - bare chest + white/gold belt w/ cyan gem
    Draw-Grid $bmp 20 20 @(
        "dsSSsSGg",
        "dSSSSsgW",
        "dsSSsWgG",
        "dSssWgoS",
        "dSsWgSSd",
        "dsWgSSsd",
        "dWgSSssd",
        "WgSsSSsd",
        "gGgCcGgG",
        "GGgCCgGG",
        "ogGccGgo",
        "OoggggoO"
    ) $p
    # BODY left side (28..31, 20..31)
    Draw-Grid $bmp 28 20 @(
        "gGgo",
        "oGgO",
        "dsSd",
        "dSSd",
        "dsSd",
        "dssd",
        "dssd",
        "dssd",
        "Ggog",
        "gGGg",
        "oggo",
        "OggO"
    ) $p
    # BODY back (32..39, 20..31) - bare muscular back + diagonal sash + golden belt
    Draw-Grid $bmp 32 20 @(
        "gGsSSssd",
        "WgSSSSsd",
        "GgWsSSsd",
        "ogWgSSsd",
        "ssWgSssd",
        "dssWgssd",
        "dSSsWgSd",
        "dsSSsWgS",
        "gGGggGGg",
        "GGgGGgGG",
        "oggooggO",
        "OoggggoO"
    ) $p

    # JACKET overlay (white beard tip, cascading back hair, 3D checkered sash & belt buckle)
    Draw-Grid $bmp 20 36 @(
        "..wWWwGg",
        "...wW.Wg",
        "....wWgG",
        ".....WgW",
        "....Wg..",
        "...Wg...",
        "..Wg....",
        ".Wg.....",
        "gGgCcGgG",
        "Gg.CC.gG",
        "og.cc.go",
        "Oo.gg.oO"
    ) $p
    Draw-Grid $bmp 32 36 @(
        "gGwwwwGg",
        "W.WWWW.g",
        "GgwWWw..",
        ".Wgww...",
        "..WgH...",
        "...Wg...",
        "....Wg..",
        ".....Wg.",
        "gGGggGGg",
        "Gg.gg.gG",
        "og.gg.go",
        "Oo.oo.oO"
    ) $p

    # RIGHT ARM (character RIGHT / viewer LEFT on front) [40,16] - bare w/ gold cuff
    Fill-Rect $bmp 44 16 4 4 $p['S']
    Fill-Rect $bmp 48 16 4 4 $p['d']
    for ($col = 40; $col -lt 56; $col += 4) {
        Draw-Grid $bmp $col 20 @(
            "dSSd",
            "sSSs",
            "dSSd",
            "sSsd",
            "dsSd",
            "dssd",
            "gGGg",
            "oGgo",
            "OggO",
            "sSSs",
            "dSSd",
            "dsSd"
        ) $p
    }
    # RIGHT SLEEVE overlay (gold wrist cuff rim)
    for ($col = 40; $col -lt 56; $col += 4) {
        Draw-Grid $bmp $col 36 @(
            "....",
            "....",
            "....",
            "....",
            "....",
            "....",
            "gGGg",
            "o..o",
            "OggO",
            "....",
            "....",
            "...."
        ) $p
    }

    # LEFT ARM (character LEFT / viewer RIGHT on front) [32,48] - gold pauldron + cyan gem + gold bracer + cyan gem
    Fill-Rect $bmp 36 48 4 4 $p['G']
    Fill-Rect $bmp 40 48 4 4 $p['d']
    # Inner face (32..35)
    Draw-Grid $bmp 32 52 @(
        "gGGg",
        "oGgo",
        "OggO",
        "dSSd",
        "sSSs",
        "dsSd",
        "gGGg",
        "oGgo",
        "OggO",
        "sSSs",
        "dSSd",
        "dsSd"
    ) $p
    # Front (36..39), Outer (40..43), Back (44..47)
    foreach ($col in @(36, 40, 44)) {
        Draw-Grid $bmp $col 52 @(
            "gGGg",
            "gCcG",
            "oGgo",
            "OggO",
            "sSSs",
            "dsSd",
            "gGGg",
            "gCcG",
            "OggO",
            "sSSs",
            "dSSd",
            "dsSd"
        ) $p
    }
    # LEFT SLEEVE overlay (3D pauldron & bracer edges)
    foreach ($col in @(48, 52, 56, 60)) {
        Draw-Grid $bmp $col 52 @(
            "gGGg",
            "g..g",
            "o..o",
            "OggO",
            "....",
            "....",
            "gGGg",
            "g..g",
            "OggO",
            "....",
            "....",
            "...."
        ) $p
    }

    # RIGHT LEG [0,16] - white leggings w/ sky-blue stripes, gold trim, dark brown sandals
    Fill-Rect $bmp 4 16 4 4 $p['W']
    Fill-Rect $bmp 8 16 4 4 $p['k']
    foreach ($col in @(0, 4, 8, 12)) {
        Draw-Grid $bmp $col 20 @(
            "WBWW",
            "WbBW",
            "WBBW",
            "gGGg",
            "WBWW",
            "WWBW",
            "gGGg",
            "WBBW",
            "lLLl",
            "lsSl",
            "lLLl",
            "kkkk"
        ) $p
    }
    # RIGHT PANTS overlay (gold knee bands & sandal straps)
    foreach ($col in @(0, 4, 8, 12)) {
        Draw-Grid $bmp $col 36 @(
            "....",
            "....",
            "....",
            "g..g",
            "....",
            "....",
            "g..g",
            "....",
            "lLLl",
            "....",
            "l..l",
            "...."
        ) $p
    }

    # LEFT LEG [16,48]
    Fill-Rect $bmp 20 48 4 4 $p['W']
    Fill-Rect $bmp 24 48 4 4 $p['k']
    foreach ($col in @(16, 20, 24, 28)) {
        Draw-Grid $bmp $col 52 @(
            "WWBW",
            "WBbW",
            "WBBW",
            "gGGg",
            "WWBW",
            "WBWW",
            "gGGg",
            "WBBW",
            "lLLl",
            "lsSl",
            "lLLl",
            "kkkk"
        ) $p
    }
    # LEFT PANTS overlay (0,48)
    foreach ($col in @(0, 4, 8, 12)) {
        Draw-Grid $bmp $col 52 @(
            "....",
            "....",
            "....",
            "g..g",
            "....",
            "....",
            "g..g",
            "....",
            "lLLl",
            "....",
            "l..l",
            "...."
        ) $p
    }

    Save-Png $bmp $path
}

# ==============================================================================
# POSEIDON (Reference: IMG_0752.jpeg)
# Bronzed muscular torso, windswept silver-grey hair & long flowing beard,
# glowing pure-white eyes, sea-green/jade sleeves w/ bare bronzed shoulders &
# hands, swirling diagonal turquoise/ocean-blue/deep-navy/seafoam water vortex legs.
# ==============================================================================
function Draw-PoseidonSkin([string]$path) {
    $bmp = New-TransparentBitmap 64 64
    $p = New-Palette @(
        "W:#FFFFFF", # glowing white eyes & seafoam sparkle
        "F:#ECFEFF", # seafoam bright
        "H:#E2E8F0", # silver hair bright
        "h:#CBD5E1", # silver hair light
        "G:#94A3B8", # silver hair mid
        "g:#64748B", # silver hair shadow
        "S:#E5A970", # tanned skin highlight
        "s:#CE8B52", # tanned skin mid
        "d:#A86938", # tanned skin shade
        "m:#8C4D27", # mouth/deep skin
        "J:#34D399", # jade sleeve bright
        "j:#10B981", # jade sleeve mid
        "t:#0D9488", # teal sleeve shade
        "T:#0F766E", # dark teal sleeve edge
        "k:#115E59", # deepest sleeve border
        "A:#5EEAD4", # aqua highlight
        "a:#22D3EE", # bright turquoise
        "C:#06B6D4", # cyan water
        "B:#0284C7", # ocean blue
        "b:#0369A1", # deep ocean blue
        "N:#0C4A6E", # abyss navy
        "n:#082F49"  # deepest trench navy
    )

    # HEAD top & bottom
    Draw-Grid $bmp 8 0 @(
        "gGGhhGGg",
        "GHhHHhHG",
        "GhHGGhHG",
        "HHhGGhHH",
        "GHhHHhHG",
        "gGhhhGGg",
        "gGHHHGgg",
        "ggGGGGgg"
    ) $p
    Fill-Rect $bmp 16 0 8 8 $p['d']

    # HEAD right, front, left, back
    Draw-Grid $bmp 0 8 @(
        "gGGhhHHh",
        "GhhHHhhG",
        "GhhGGhhs",
        "GhGGhhds",
        "gGGhGdds",
        "gGGhhGss",
        "ggGGhhhG",
        ".ggGGGG."
    ) $p
    Draw-Grid $bmp 8 8 @(
        "gGHhhHGg",
        "GhsSSshG",
        "GdsSSsdG",
        "hWWSSWWh",
        "gdsSSsdg",
        "hGGmmGGh",
        "GhGhhGhG",
        "gGhhhGGg"
    ) $p
    Draw-Grid $bmp 16 8 @(
        "hHHhhGGg",
        "GhhHHhhG",
        "shhGGhhG",
        "sdhhGGhG",
        "sddGhGGg",
        "ssGhhGGg",
        "GhhhGGgg",
        ".GGGGgg."
    ) $p
    Draw-Grid $bmp 24 8 @(
        "gGhhHHGg",
        "GHhHHhHG",
        "GhGGGGhG",
        "GhhHHhhG",
        "GGhGGhGG",
        "gGhHHhGg",
        "gGGGGGGg",
        "ggGGGGgg"
    ) $p

    # HAT overlay (tousled white forelock curl + shaggy beard edge)
    Draw-Grid $bmp 40 8 @(
        "Hhh.....",
        "H.......",
        "........",
        "........",
        "........",
        "Gh....hG",
        "GHh..hHG",
        ".gGhhGg."
    ) $p
    Draw-Grid $bmp 32 8 @(
        ".gGGhh..",
        ".Gh.h...",
        "........",
        "........",
        "........",
        ".g.G.G..",
        "..gGG...",
        "........"
    ) $p
    Draw-Grid $bmp 48 8 @(
        "..hhGGg.",
        "...h.hG.",
        "........",
        "........",
        "........",
        "..G.G.g.",
        "...GGg..",
        "........"
    ) $p
    Draw-Grid $bmp 56 8 @(
        "gGhHHhGg",
        "G......G",
        "........",
        "........",
        "g..GG..g",
        "g.hHHh.g",
        "..gGGg..",
        "...gg..."
    ) $p

    # BODY top & bottom
    Draw-Grid $bmp 20 16 @(
        "dssSSssd",
        "dSSSSSSd",
        "dsSSSSsd",
        "dSSssSSd"
    ) $p
    Fill-Rect $bmp 28 16 8 4 $p['N']

    # BODY right & left sides
    foreach ($col in @(16, 28)) {
        Draw-Grid $bmp $col 20 @(
            "dsSd",
            "dSSd",
            "dsSd",
            "dssd",
            "dsSd",
            "dssd",
            "dssd",
            "dssd",
            "ACaC",
            "FaCB",
            "CBbN",
            "BbNn"
        ) $p
    }
    # BODY front - bare tanned chest + swirling turquoise seafoam waist
    Draw-Grid $bmp 20 20 @(
        "dsSSsSsd",
        "dSSSSSSd",
        "dsSSSSsd",
        "dSsSSsSd",
        "dSssssSd",
        "dsSSSSsd",
        "dssSSssd",
        "dsSSSSsd",
        "FaAaCCaF",
        "aAAaCCBF",
        "CCBFABbN",
        "CBbNnABb"
    ) $p
    # BODY back - bare tanned back + seafoam waist
    Draw-Grid $bmp 32 20 @(
        "dssSSssd",
        "dSSSSSSd",
        "dsSSSSsd",
        "dSsSSsSd",
        "dSsSSsSd",
        "dsSSSSsd",
        "dssSSssd",
        "dSSSSSSd",
        "FACCaAAF",
        "aCCBFaAA",
        "BbNFAbBC",
        "nNbBCBbN"
    ) $p

    # JACKET overlay (long flowing silver-grey beard front + long silver hair mane back + foaming waist edge)
    Draw-Grid $bmp 20 36 @(
        "..GhhG..",
        "..hHHh..",
        "..GhhG..",
        "...hhG..",
        "...GH...",
        "...Gh...",
        "....h...",
        "........",
        "FA.a.CaF",
        "a.a..C.F",
        "C..F..bN",
        "...N..Bb"
    ) $p
    Draw-Grid $bmp 32 36 @(
        ".gGhhGg.",
        ".GhHHhG.",
        "..GhhG..",
        "..gHHg..",
        "...hh...",
        "...GG...",
        "...gG...",
        "........",
        "FA.C.AAF",
        ".C..Fa.A",
        "Bb.F..BC",
        "n..B..bN"
    ) $p

    # BOTH ARMS: bare bronzed shoulders (top 3), jade-emerald scaled sleeves (mid 6), bare bronzed hands (bottom 3)
    Fill-Rect $bmp 44 16 4 4 $p['S']
    Fill-Rect $bmp 48 16 4 4 $p['d']
    foreach ($col in @(40, 44, 48, 52)) {
        Draw-Grid $bmp $col 20 @(
            "dSSd",
            "sSSs",
            "dSSd",
            "kTTk",
            "tJJt",
            "tjjt",
            "TjtT",
            "tjJt",
            "kTTk",
            "sSSs",
            "dSSd",
            "dsSd"
        ) $p
    }
    foreach ($col in @(40, 44, 48, 52)) {
        Draw-Grid $bmp $col 36 @(
            "....",
            "....",
            "....",
            "kTTk",
            "T..T",
            "t..t",
            "T..T",
            "t..t",
            "kTTk",
            "....",
            "....",
            "...."
        ) $p
    }

    Fill-Rect $bmp 36 48 4 4 $p['S']
    Fill-Rect $bmp 40 48 4 4 $p['d']
    foreach ($col in @(32, 36, 40, 44)) {
        Draw-Grid $bmp $col 52 @(
            "dSSd",
            "sSSs",
            "dSSd",
            "kTTk",
            "tJJt",
            "tjjt",
            "TjtT",
            "tjJt",
            "kTTk",
            "sSSs",
            "dSSd",
            "dsSd"
        ) $p
    }
    foreach ($col in @(48, 52, 56, 60)) {
        Draw-Grid $bmp $col 52 @(
            "....",
            "....",
            "....",
            "kTTk",
            "T..T",
            "t..t",
            "T..T",
            "t..t",
            "kTTk",
            "....",
            "....",
            "...."
        ) $p
    }

    # SWIRLING DIAGONAL OCEAN-VORTEX LEGS
    $waveCols = @('F','A','a','C','B','b','N','n','B','C','a','F')
    Fill-Rect $bmp 4 16 4 4 $p['a']
    Fill-Rect $bmp 8 16 4 4 $p['n']
    Fill-Rect $bmp 20 48 4 4 $p['a']
    Fill-Rect $bmp 24 48 4 4 $p['n']

    for ($y = 0; $y -lt 12; $y++) {
        for ($x = 0; $x -lt 16; $x++) {
            $idxR = ($x + $y) % $waveCols.Length
            $idxL = ($x + $y + 4) % $waveCols.Length
            Set-Px $bmp $x (20 + $y) $p[$waveCols[$idxR]]
            Set-Px $bmp (16 + $x) (52 + $y) $p[$waveCols[$idxL]]

            # Sparkles & foam crests on pants overlays
            if ($idxR -eq 0 -or ($idxR -eq 1 -and (($x + $y) % 3 -eq 0))) {
                Set-Px $bmp $x (36 + $y) $p['W']
            } elseif ($idxR -eq 2 -and ($y % 2 -eq 0)) {
                Set-Px $bmp $x (36 + $y) $p['A']
            }
            if ($idxL -eq 0 -or ($idxL -eq 1 -and (($x + $y) % 3 -eq 0))) {
                Set-Px $bmp $x (52 + $y) $p['W']
            } elseif ($idxL -eq 2 -and ($y % 2 -eq 0)) {
                Set-Px $bmp $x (52 + $y) $p['A']
            }
        }
    }

    Save-Png $bmp $path
}

# ==============================================================================
# HADES (Reference: IMG_0753.jpeg)
# Pale silver-white/bone 3-prong crown, jet-black shadow hair, ashen grey
# spectral skull face w/ 4 dark hollow void eyes, dark oxblood/burgundy mantle
# w/ gold clasp & hanging sash on right chest, tattered pale ash V-shroud down
# the back, asymmetric sleeves, gold right armband, obsidian gauntlets w/ silver
# studs, charcoal underworld robes w/ maroon slit & gold right-hip L-accent.
# ==============================================================================
function Draw-HadesSkin([string]$path) {
    $bmp = New-TransparentBitmap 64 64
    $p = New-Palette @(
        "W:#F1F5F9", # bone crown bright / wrist stud
        "w:#CBD5E1", # bone crown mid
        "r:#E7D5D5", # subtle ivory-rose crown tint
        "K:#09090B", # hollow void eyes / deepest black
        "H:#0F0F12", # jet-black hair
        "h:#18181B", # charcoal hair dark
        "C:#27272A", # dark charcoal tunic / robes
        "c:#3F3F46", # slate tunic highlight
        "A:#A1A1AA", # ash-grey face highlight / back shroud
        "a:#71717A", # ash-grey mid
        "d:#52525B", # ash-grey shade
        "P:#D4D4D8", # pale shroud highlight
        "M:#4C1D24", # oxblood mantle highlight
        "m:#3B181E", # oxblood mantle mid
        "n:#2A1116", # oxblood mantle dark
        "x:#1F0D11", # deepest oxblood
        "G:#EAB308", # gold highlight
        "g:#CA8A04", # gold mid
        "o:#A16207", # gold shade
        "U:#27273F", # obsidian-indigo gauntlet highlight
        "u:#1E1B2E"  # obsidian-indigo gauntlet dark
    )

    # HEAD top & bottom
    Draw-Grid $bmp 8 0 @(
        "HHHHHHHH",
        "HhHHHHhH",
        "HHHHHHHH",
        "hHHhhHHh",
        "HhhHHhhH",
        "HhHHHHhH",
        "hHhhhhHh",
        "HHHHHHHH"
    ) $p
    Fill-Rect $bmp 16 0 8 8 $p['d']

    # HEAD right, front, left, back
    Draw-Grid $bmp 0 8 @(
        "HHHHHHHH",
        "HhHHHHhH",
        "HHhhHhhc",
        "hHHhHhcd",
        "hHHhhcdd",
        "cchhhcda",
        ".chhcda.",
        "..chha.."
    ) $p
    # Spectral skull-like ashen face w/ 4 hollow void eyes!
    Draw-Grid $bmp 8 8 @(
        "HHhCChHH",
        "HcdAAdcH",
        "hKKAAKKh",
        "hcdAAdch",
        "hKKAAKKh",
        "hwdAAdwH",
        "HcdAAdcH",
        "H.daAd.H"
    ) $p
    Draw-Grid $bmp 16 8 @(
        "HHHHHHHH",
        "HhHHHHhH",
        "chhHhhHH",
        "dchHhHHh",
        "ddchhHHh",
        "adchhhcc",
        ".adchhc.",
        "..ahhc.."
    ) $p
    Draw-Grid $bmp 24 8 @(
        "HHHHHHHH",
        "HhHHHHhH",
        "hHHhhHHh",
        "HhHccHhH",
        "hHcCCchH",
        "hCcCCcCh",
        "hCchhcCh",
        ".hCccCh."
    ) $p

    # HAT overlay (pale silver-white 3-prong spiked crown + cascading dark hair tufts)
    Draw-Grid $bmp 40 8 @(
        "W.WwwW.W",
        "WwWrrWwW",
        "........",
        "........",
        "........",
        "........",
        "........",
        "........"
    ) $p
    Draw-Grid $bmp 32 8 @(
        "W.Ww.W.W",
        "WwWwWwWW",
        "H.......",
        "h.......",
        "........",
        "........",
        "........",
        "........"
    ) $p
    Draw-Grid $bmp 48 8 @(
        "W.W.wW.W",
        "WWwWwWwW",
        ".......H",
        ".......h",
        "........",
        "........",
        "........",
        "........"
    ) $p
    Draw-Grid $bmp 56 8 @(
        "W.WwwW.W",
        "WwWwWWwW",
        "HHHHHHHH",
        "HhHccHhH",
        "hHcCCchH",
        "hCchhcCh",
        ".hc..ch.",
        "..c..c.."
    ) $p

    # BODY top & bottom
    Draw-Grid $bmp 20 16 @(
        "mmMnnMnm",
        "mMMmmMMm",
        "nmmMMmmn",
        "xnmmmmnx"
    ) $p
    Fill-Rect $bmp 28 16 8 4 $p['h']

    # BODY right & left sides
    foreach ($col in @(16, 28)) {
        Draw-Grid $bmp $col 20 @(
            "nMMn",
            "mMmn",
            "xmnx",
            "cCCc",
            "CcCC",
            "cCCc",
            "CCCC",
            "hCCh",
            "aAAa",
            "CCCC",
            "hCCh",
            "hhhh"
        ) $p
    }
    # BODY front - dark oxblood mantle + charcoal tunic + silver buckle
    Draw-Grid $bmp 20 20 @(
        "nMmMMmMn",
        "mmMnnMmn",
        "xnmMMmnm",
        ".nCCCCmm",
        "cCCCCCCc",
        "CcCCCCcC",
        "CCCCCCCC",
        "hCChhCCh",
        "CCcAAcCC",
        "cCCaaCCc",
        "CCCCcCCC",
        "hCChhCCh"
    ) $p
    # BODY back - oxblood shoulders, charcoal back, tattered pale ash V-shroud
    Draw-Grid $bmp 32 20 @(
        "nMmhhmMn",
        "mmhhhhmm",
        "xchhhhcx",
        "cchhhhcC",
        "CcchhcCC",
        "CCcPPcCC",
        "CAPPPPAC",
        "cAPPPPAc",
        "CCaPPaCC",
        "CCcdadCC",
        "hCCddCCh",
        "hCChhCCh"
    ) $p

    # JACKET overlay (asymmetric burgundy mantle + gold clasp/chain on char right chest + tattered back shroud)
    Draw-Grid $bmp 20 36 @(
        "nG.MMmMn",
        "mGg.mMMm",
        "x.g..Mmn",
        "..g...mn",
        "..g.....",
        "..o.....",
        "........",
        "........",
        "...AA...",
        "...aa...",
        "........",
        "........"
    ) $p
    Draw-Grid $bmp 32 36 @(
        "nM.hh.Mn",
        "m..hh..m",
        "...hh...",
        "..c..c..",
        "..P..P..",
        ".APPPPA.",
        ".AP..PA.",
        "..aPPa..",
        "...aa...",
        "........",
        "........",
        "........"
    ) $p

    # RIGHT ARM (character RIGHT / viewer LEFT on front) [40,16]
    # Short oxblood sleeve (4 rows), ash-grey forearm w/ gold armband, obsidian gauntlet w/ silver stud
    Fill-Rect $bmp 44 16 4 4 $p['m']
    Fill-Rect $bmp 48 16 4 4 $p['u']
    foreach ($col in @(40, 44, 48, 52)) {
        Draw-Grid $bmp $col 20 @(
            "nMMn",
            "mMmn",
            "mMmn",
            "xnnx",
            "dAAd",
            "aAAa",
            "gGGg",
            "oGgo",
            "dAAd",
            "uUUu",
            "uWuu",
            "uuuu"
        ) $p
    }
    foreach ($col in @(40, 44, 48, 52)) {
        Draw-Grid $bmp $col 36 @(
            "n..n",
            "m..n",
            "xnnx",
            "....",
            "....",
            "....",
            "gGGg",
            "o..o",
            "....",
            "u..u",
            ".W..",
            "...."
        ) $p
    }

    # LEFT ARM (character LEFT / viewer RIGHT on front) [32,48]
    # Longer oxblood cloak sleeve (7 rows), ash-grey lower forearm, obsidian gauntlet w/ silver stud
    Fill-Rect $bmp 36 48 4 4 $p['m']
    Fill-Rect $bmp 40 48 4 4 $p['u']
    foreach ($col in @(32, 36, 40, 44)) {
        Draw-Grid $bmp $col 52 @(
            "nMMn",
            "mMmn",
            "mMMn",
            "mMmn",
            "nMMn",
            "mMmn",
            "xnnx",
            "dAAd",
            "aAAa",
            "uUUu",
            "uWuu",
            "uuuu"
        ) $p
    }
    foreach ($col in @(48, 52, 56, 60)) {
        Draw-Grid $bmp $col 52 @(
            "n..n",
            "m..n",
            "m..n",
            "....",
            "n..n",
            "....",
            "xnnx",
            "....",
            "....",
            "u..u",
            ".W..",
            "...."
        ) $p
    }

    # RIGHT LEG [0,16] - charcoal robe w/ deep oxblood inner slit & gold L-trim on outer hip
    Fill-Rect $bmp 4 16 4 4 $p['C']
    Fill-Rect $bmp 8 16 4 4 $p['K']
    # Outer (0..3) - gold L accent
    Draw-Grid $bmp 0 20 @(
        "hCCh",
        "CCgC",
        "CCgC",
        "CCgC",
        "CgGG",
        "hCCh",
        "CCCC",
        "hCCh",
        "CCCC",
        "hhhh",
        "hKKh",
        "KKKK"
    ) $p
    # Front (4..7) - maroon inner slit on right side (x=7)
    Draw-Grid $bmp 4 20 @(
        "CCCn",
        "cCCm",
        "CCCn",
        "CCCm",
        "CCCn",
        "hCCn",
        "CCCn",
        "hCCh",
        "CCCC",
        "hhhh",
        "hKKh",
        "KKKK"
    ) $p
    # Inner (8..11) & Back (12..15)
    foreach ($col in @(8, 12)) {
        Draw-Grid $bmp $col 20 @(
            "hCCh",
            "cCCc",
            "CCCC",
            "hCCh",
            "CCCC",
            "hCCh",
            "CCCC",
            "hCCh",
            "CCCC",
            "hhhh",
            "hKKh",
            "KKKK"
        ) $p
    }
    # RIGHT PANTS overlay (gold L-accent highlight on outer hip)
    Draw-Grid $bmp 0 36 @(
        "....",
        "..g.",
        "..g.",
        "..g.",
        ".gGG",
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
        "...."
    ) $p

    # LEFT LEG [16,48] - charcoal robe w/ deep oxblood inner slit on left side (x=20)
    Fill-Rect $bmp 20 48 4 4 $p['C']
    Fill-Rect $bmp 24 48 4 4 $p['K']
    # Inner (16..19), Outer (24..27), Back (28..31)
    foreach ($col in @(16, 24, 28)) {
        Draw-Grid $bmp $col 52 @(
            "hCCh",
            "cCCc",
            "CCCC",
            "hCCh",
            "CCCC",
            "hCCh",
            "CCCC",
            "hCCh",
            "CCCC",
            "hhhh",
            "hKKh",
            "KKKK"
        ) $p
    }
    # Front (20..23)
    Draw-Grid $bmp 20 52 @(
        "nCCC",
        "mCCc",
        "nCCC",
        "mCCC",
        "nCCC",
        "nCCh",
        "nCCC",
        "hCCh",
        "CCCC",
        "hhhh",
        "hKKh",
        "KKKK"
    ) $p
    # Subtle robe hem trim on LEFT PANTS overlay (0,48)
    Draw-Grid $bmp 4 52 @(
        "n...",
        "....",
        "n...",
        "....",
        "n...",
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
        "...."
    ) $p

    Save-Png $bmp $path
}

function Draw-PackIcon([string]$path) {
    $bmp = New-Object System.Drawing.Bitmap(128, 128, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half

    $rect = New-Object System.Drawing.Rectangle(0, 0, 128, 128)
    $grad = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        (New-Color "#0F172A"),
        (New-Color "#1E3A5F"),
        90
    )
    $g.FillRectangle($grad, $rect)
    $grad.Dispose()

    $bGold = New-Object System.Drawing.SolidBrush((New-Color "#FACC15"))
    $bDark = New-Object System.Drawing.SolidBrush((New-Color "#B45309"))
    $g.FillRectangle($bDark, 0, 0, 128, 6)
    $g.FillRectangle($bDark, 0, 122, 128, 6)
    $g.FillRectangle($bDark, 0, 0, 6, 128)
    $g.FillRectangle($bDark, 122, 0, 6, 128)
    $g.FillRectangle($bGold, 4, 4, 120, 4)
    $g.FillRectangle($bGold, 4, 120, 120, 4)
    $g.FillRectangle($bGold, 4, 4, 4, 120)
    $g.FillRectangle($bGold, 120, 4, 4, 120)

    $bSea = New-Object System.Drawing.SolidBrush((New-Color "#06B6D4"))
    $bSeaLight = New-Object System.Drawing.SolidBrush((New-Color "#67E8F9"))
    $g.FillRectangle($bSea, 12, 86, 40, 26)
    $g.FillRectangle($bSeaLight, 12, 82, 24, 6)
    $g.FillRectangle($bSeaLight, 32, 78, 18, 6)

    $bSoul = New-Object System.Drawing.SolidBrush((New-Color "#7C3AED"))
    $bSoulGlow = New-Object System.Drawing.SolidBrush((New-Color "#22D3EE"))
    $g.FillRectangle($bSoul, 76, 86, 40, 26)
    $g.FillRectangle($bSoulGlow, 82, 74, 12, 18)
    $g.FillRectangle($bSoulGlow, 98, 68, 12, 24)
    $g.FillRectangle($bSoulGlow, 88, 60, 8, 14)

    $pRing = New-Object System.Drawing.Pen((New-Color "#FDE047" 180), 4)
    $g.DrawEllipse($pRing, 24, 18, 80, 80)
    $pRing.Dispose()

    $boltPts = @(
        [System.Drawing.Point]::new(74, 14),
        [System.Drawing.Point]::new(44, 64),
        [System.Drawing.Point]::new(64, 64),
        [System.Drawing.Point]::new(52, 112),
        [System.Drawing.Point]::new(88, 54),
        [System.Drawing.Point]::new(68, 54)
    )
    $g.FillPolygon($bGold, $boltPts)
    $pWhite = New-Object System.Drawing.Pen((New-Color "#FEF9C3"), 2)
    $g.DrawPolygon($pWhite, $boltPts)

    $pWhite.Dispose()
    $bGold.Dispose()
    $bDark.Dispose()
    $bSea.Dispose()
    $bSeaLight.Dispose()
    $bSoul.Dispose()
    $bSoulGlow.Dispose()
    $g.Dispose()

    Save-Png $bmp $path
}

function Draw-OracleIcon([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $gold = New-Color "#FACC15"
    $goldDark = New-Color "#B45309"
    $orbOuter = New-Color "#38BDF8"
    $orbMid = New-Color "#818CF8"
    $orbCore = New-Color "#F0F9FF"
    $glint = New-Color "#FEF08A"

    Draw-Pixels $bmp @(
        @(5,2),@(6,2),@(7,2),@(8,2),@(9,2),@(10,2),
        @(3,3),@(4,3),@(11,3),@(12,3),
        @(2,4),@(13,4),@(2,5),@(13,5),
        @(2,6),@(13,6),@(2,7),@(13,7),
        @(2,8),@(13,8),@(2,9),@(13,9),
        @(2,10),@(13,10),@(2,11),@(13,11),
        @(3,12),@(4,12),@(11,12),@(12,12),
        @(5,13),@(6,13),@(7,13),@(8,13),@(9,13),@(10,13)
    ) $gold
    Draw-Pixels $bmp @(@(4,12),@(11,12),@(5,13),@(10,13)) $goldDark

    Fill-Rect $bmp 5 5 6 6 $orbOuter
    Fill-Rect $bmp 6 4 4 8 $orbOuter
    Fill-Rect $bmp 4 6 8 4 $orbOuter
    Fill-Rect $bmp 6 6 4 4 $orbMid
    Fill-Rect $bmp 6 6 2 2 $orbCore
    Set-Px $bmp 7 7 $glint
    Draw-Pixels $bmp @(@(7,0),@(7,15),@(0,7),@(15,7)) $glint
    Set-Px $bmp 8 1 $gold
    Save-Png $bmp $path
}

# --- ZEUS MOVE ICONS ---
function Draw-ZeusSmallStorm([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $cloudDark = New-Color "#475569"
    $cloudMid = New-Color "#64748B"
    $cloudHi = New-Color "#CBD5E1"
    $rain = New-Color "#38BDF8"
    $spark = New-Color "#FDE047"
    $sparkHi = New-Color "#FEF9C3"

    Fill-Rect $bmp 3 4 10 4 $cloudMid
    Fill-Rect $bmp 5 2 6 3 $cloudHi
    Fill-Rect $bmp 2 5 12 3 $cloudDark
    Fill-Rect $bmp 4 3 4 2 $cloudHi
    Draw-Pixels $bmp @(@(4,9),@(3,11),@(11,9),@(10,11),@(6,12)) $rain
    Draw-Pixels $bmp @(@(8,8),@(7,9),@(8,10),@(9,10),@(8,11),@(7,12),@(6,13)) $spark
    Draw-Pixels $bmp @(@(8,8),@(7,9),@(8,10)) $sparkHi
    Save-Png $bmp $path
}

function Draw-ZeusSkyLeap([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $white = New-Color "#F8FAFC"
    $sky = New-Color "#7DD3FC"
    $gold = New-Color "#FACC15"
    $blue = New-Color "#0EA5E9"

    Draw-Pixels $bmp @(@(1,4),@(2,4),@(3,5),@(4,5),@(5,6),@(6,7),@(2,5),@(3,6),@(4,6),@(4,7),@(5,7),@(3,7),@(5,8)) $white
    Draw-Pixels $bmp @(@(1,5),@(2,6),@(3,8),@(4,8)) $sky
    Draw-Pixels $bmp @(@(14,4),@(13,4),@(12,5),@(11,5),@(10,6),@(9,7),@(13,5),@(12,6),@(11,6),@(11,7),@(10,7),@(12,7),@(10,8)) $white
    Draw-Pixels $bmp @(@(14,5),@(13,6),@(12,8),@(11,8)) $sky
    Fill-Rect $bmp 7 3 2 10 $gold
    Draw-Pixels $bmp @(@(6,4),@(9,4),@(5,5),@(10,5)) $gold
    Draw-Pixels $bmp @(@(6,11),@(9,11),@(5,12),@(10,12),@(7,13),@(8,13)) $blue
    Save-Png $bmp $path
}

function Draw-ZeusTempestWrath([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $navy = New-Color "#1E3A8A"
    $sky = New-Color "#38BDF8"
    $gold = New-Color "#FACC15"
    $white = New-Color "#FEF9C3"

    Draw-Pixels $bmp @(@(4,2),@(5,2),@(6,2),@(7,2),@(8,2),@(9,2),@(10,2),@(11,2),@(2,4),@(3,3),@(12,3),@(13,4)) $navy
    Draw-Pixels $bmp @(@(2,6),@(3,5),@(4,4),@(11,4),@(12,5),@(13,6),@(3,8),@(12,8),@(4,10),@(11,10)) $sky
    Draw-Pixels $bmp @(@(3,12),@(4,13),@(5,13),@(10,13),@(11,13),@(12,12)) $navy
    Draw-Pixels $bmp @(@(8,3),@(7,4),@(6,5),@(7,6),@(8,6),@(9,6),@(8,7),@(7,8),@(6,9),@(7,10),@(8,10),@(7,11),@(6,12),@(5,13)) $gold
    Draw-Pixels $bmp @(@(9,8),@(10,9),@(10,10),@(11,11)) $gold
    Draw-Pixels $bmp @(@(8,3),@(7,4),@(7,6),@(8,7),@(7,8)) $white
    Save-Png $bmp $path
}

function Draw-ZeusMasterBolt([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $gold = New-Color "#FACC15"
    $amber = New-Color "#D97706"
    $white = New-Color "#FEFCE8"
    $spark = New-Color "#38BDF8"

    Draw-Pixels $bmp @(
        @(12,1),@(13,1),@(11,2),@(12,2),@(13,2),
        @(9,3),@(10,3),@(11,3),@(12,3),
        @(8,4),@(9,4),@(10,4),@(11,4),
        @(6,5),@(7,5),@(8,5),@(9,5),@(10,5),
        @(5,6),@(6,6),@(7,6),@(8,6),@(9,6),@(10,6),
        @(6,7),@(7,7),@(8,7),@(9,7),
        @(5,8),@(6,8),@(7,8),@(8,8),
        @(4,9),@(5,9),@(6,9),@(7,9),
        @(3,10),@(4,10),@(5,10),@(6,10),
        @(2,11),@(3,11),@(4,11),
        @(1,12),@(2,12),@(3,12),
        @(1,13),@(2,13)
    ) $gold
    Draw-Pixels $bmp @(@(13,2),@(12,3),@(11,4),@(10,6),@(9,7),@(8,8),@(7,9),@(6,10),@(4,11),@(3,12)) $amber
    Draw-Pixels $bmp @(@(12,2),@(11,3),@(9,4),@(8,5),@(7,6),@(6,8),@(5,9),@(4,10),@(2,12)) $white
    Draw-Pixels $bmp @(@(14,4),@(4,4),@(11,11),@(13,9)) $spark
    Save-Png $bmp $path
}

# --- POSEIDON MOVE ICONS ---
function Draw-PoseidonTidalSurge([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $deep = New-Color "#0C4A6E"
    $mid = New-Color "#0284C7"
    $cyan = New-Color "#22D3EE"
    $foam = New-Color "#ECFEFF"

    Fill-Rect $bmp 1 11 14 3 $deep
    Fill-Rect $bmp 2 8 12 3 $mid
    Fill-Rect $bmp 4 6 9 3 $mid
    Fill-Rect $bmp 6 4 7 3 $cyan
    Fill-Rect $bmp 8 3 4 2 $cyan
    Draw-Pixels $bmp @(@(9,2),@(10,2),@(11,2),@(12,3),@(13,4),@(12,4),@(11,3),@(7,4),@(6,5),@(5,6),@(4,7),@(3,8)) $foam
    Draw-Pixels $bmp @(@(1,9),@(2,9),@(13,7),@(14,8),@(14,9),@(11,8),@(12,9),@(3,11),@(6,10),@(9,11),@(13,10)) $foam
    Draw-Pixels $bmp @(@(14,3),@(15,5),@(13,1),@(5,3)) $cyan
    Save-Png $bmp $path
}

function Draw-PoseidonAbyssalDash([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $deep = New-Color "#0E7490"
    $teal = New-Color "#2DD4BF"
    $white = New-Color "#ECFEFF"

    Draw-Pixels $bmp @(@(2,13),@(3,12),@(4,11),@(5,10),@(6,9),@(7,8),@(8,7),@(9,6),@(10,5),@(11,4),@(12,3),@(13,2)) $white
    Draw-Pixels $bmp @(@(1,12),@(2,11),@(3,10),@(4,9),@(5,8),@(6,7),@(7,6),@(8,5),@(9,4),@(10,3),@(11,2)) $teal
    Draw-Pixels $bmp @(@(4,13),@(5,12),@(6,11),@(7,10),@(8,9),@(9,8),@(10,7),@(11,6),@(12,5),@(13,4)) $deep
    Draw-Pixels $bmp @(@(10,2),@(11,2),@(12,2),@(13,2),@(13,3),@(13,4),@(13,5),@(12,3)) $teal
    Draw-Pixels $bmp @(@(11,3),@(12,2),@(13,2)) $white
    Save-Png $bmp $path
}

function Draw-PoseidonEarthshaker([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $stoneDark = New-Color "#334155"
    $stone = New-Color "#64748B"
    $crack = New-Color "#2DD4BF"
    $glow = New-Color "#A5F3FC"

    Fill-Rect $bmp 2 8 12 6 $stoneDark
    Fill-Rect $bmp 3 7 10 2 $stone
    Fill-Rect $bmp 2 9 3 4 $stone
    Fill-Rect $bmp 11 9 3 4 $stone
    Draw-Pixels $bmp @(@(7,7),@(8,7),@(7,8),@(8,8),@(6,9),@(7,9),@(9,9),@(5,10),@(8,10),@(10,10),@(4,11),@(7,11),@(11,11),@(3,12),@(8,12),@(12,12),@(7,13),@(8,13)) $crack
    Draw-Pixels $bmp @(@(7,7),@(8,8),@(7,9),@(8,10)) $glow
    Draw-Pixels $bmp @(@(4,4),@(5,4),@(11,3),@(12,4),@(7,2),@(8,3)) $stone
    Draw-Pixels $bmp @(@(6,5),@(10,5)) $crack
    Save-Png $bmp $path
}

function Draw-PoseidonMaelstrom([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $gold = New-Color "#FACC15"
    $teal = New-Color "#14B8A6"
    $cyan = New-Color "#67E8F9"
    $deep = New-Color "#0E7490"

    Draw-Pixels $bmp @(@(3,11),@(4,12),@(5,13),@(10,13),@(11,12),@(12,11),@(2,9),@(13,9)) $deep
    Draw-Pixels $bmp @(@(4,10),@(5,11),@(10,11),@(11,10),@(6,12),@(9,12)) $cyan
    Fill-Rect $bmp 7 4 2 10 $teal
    Draw-Pixels $bmp @(@(7,1),@(8,2),@(7,2),@(7,3),@(8,3)) $cyan
    Draw-Pixels $bmp @(@(4,3),@(4,4),@(4,5),@(4,6),@(5,6),@(6,6),@(11,3),@(11,4),@(11,5),@(11,6),@(10,6),@(9,6)) $teal
    Draw-Pixels $bmp @(@(4,2),@(11,2),@(7,6),@(8,6)) $gold
    Save-Png $bmp $path
}

# --- HADES MOVE ICONS ---
function Draw-HadesSoulWisp([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $violet = New-Color "#6D28D9"
    $cyan = New-Color "#22D3EE"
    $core = New-Color "#ECFEFF"
    $dark = New-Color "#312E81"

    Fill-Rect $bmp 5 7 6 6 $dark
    Fill-Rect $bmp 4 8 8 4 $violet
    Fill-Rect $bmp 5 6 6 6 $cyan
    Fill-Rect $bmp 6 4 4 4 $cyan
    Draw-Pixels $bmp @(@(7,2),@(8,3),@(7,3),@(6,3),@(9,5),@(5,5)) $cyan
    Fill-Rect $bmp 6 8 4 4 $core
    Draw-Pixels $bmp @(@(7,7),@(8,7),@(6,12),@(9,12)) $cyan
    Draw-Pixels $bmp @(@(3,6),@(12,7),@(4,3),@(11,2)) $violet
    Save-Png $bmp $path
}

function Draw-HadesShadowStep([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $void = New-Color "#0F172A"
    $cloak = New-Color "#4C1D95"
    $trim = New-Color "#A855F7"
    $eye = New-Color "#22D3EE"

    Fill-Rect $bmp 5 2 6 5 $void
    Draw-Pixels $bmp @(@(6,1),@(7,1),@(8,1),@(9,1),@(4,3),@(11,3),@(4,4),@(11,4)) $cloak
    Fill-Rect $bmp 4 7 8 7 $void
    Fill-Rect $bmp 5 7 6 6 $cloak
    Draw-Pixels $bmp @(@(6,4),@(9,4)) $eye
    Draw-Pixels $bmp @(@(1,5),@(2,6),@(1,8),@(2,9),@(3,11),@(2,12),@(1,13)) $trim
    Draw-Pixels $bmp @(@(12,6),@(13,7),@(14,9),@(13,11)) $trim
    Save-Png $bmp $path
}

function Draw-HadesUndeadLegion([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $bone = New-Color "#E2E8F0"
    $shade = New-Color "#94A3B8"
    $socket = New-Color "#0F172A"
    $glow = New-Color "#22D3EE"
    $aura = New-Color "#7C3AED"

    Draw-Pixels $bmp @(@(3,3),@(12,3),@(2,6),@(13,6),@(2,10),@(13,10)) $aura
    Fill-Rect $bmp 4 3 8 7 $bone
    Fill-Rect $bmp 5 2 6 1 $bone
    Fill-Rect $bmp 5 10 6 4 $bone
    Fill-Rect $bmp 4 9 1 1 $shade
    Fill-Rect $bmp 11 9 1 1 $shade
    Fill-Rect $bmp 5 13 6 1 $shade
    Fill-Rect $bmp 5 6 2 2 $socket
    Fill-Rect $bmp 9 6 2 2 $socket
    Set-Px $bmp 6 7 $glow
    Set-Px $bmp 9 7 $glow
    Fill-Rect $bmp 7 9 2 1 $socket
    Draw-Pixels $bmp @(@(6,12),@(8,12),@(10,12)) $socket
    Save-Png $bmp $path
}

function Draw-HadesUnderworldRift([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $obsidian = New-Color "#1E1B4B"
    $violet = New-Color "#9333EA"
    $cyan = New-Color "#22D3EE"
    $core = New-Color "#F0F9FF"

    Draw-Pixels $bmp @(
        @(6,1),@(9,1),@(5,2),@(10,2),@(4,3),@(11,3),
        @(4,4),@(11,4),@(3,5),@(12,5),@(3,6),@(12,6),
        @(3,7),@(12,7),@(3,8),@(12,8),@(4,9),@(11,9),
        @(4,10),@(11,10),@(5,11),@(10,11),@(5,12),@(10,12),
        @(6,13),@(9,13),@(7,14),@(8,14)
    ) $obsidian
    Fill-Rect $bmp 5 3 6 9 $violet
    Fill-Rect $bmp 6 2 4 11 $violet
    Fill-Rect $bmp 6 4 4 7 $cyan
    Fill-Rect $bmp 7 2 2 11 $cyan
    Fill-Rect $bmp 7 5 2 5 $core
    Draw-Pixels $bmp @(@(2,3),@(13,4),@(1,8),@(14,9),@(2,12),@(13,12)) $violet
    Save-Png $bmp $path
}

# Pack icons
Draw-PackIcon $BpIcon
Draw-PackIcon $RpIcon

# Oracle + 12 distinct move item icons
Draw-OracleIcon (Join-Path $ItemsDir "olympus_oracle.png")
Draw-ZeusSmallStorm (Join-Path $ItemsDir "move_zeus_small_storm.png")
Draw-ZeusSkyLeap (Join-Path $ItemsDir "move_zeus_sky_leap.png")
Draw-ZeusTempestWrath (Join-Path $ItemsDir "move_zeus_tempest_wrath.png")
Draw-ZeusMasterBolt (Join-Path $ItemsDir "move_zeus_master_bolt.png")
Draw-PoseidonTidalSurge (Join-Path $ItemsDir "move_poseidon_tidal_surge.png")
Draw-PoseidonAbyssalDash (Join-Path $ItemsDir "move_poseidon_abyssal_dash.png")
Draw-PoseidonEarthshaker (Join-Path $ItemsDir "move_poseidon_earthshaker.png")
Draw-PoseidonMaelstrom (Join-Path $ItemsDir "move_poseidon_maelstrom.png")
Draw-HadesSoulWisp (Join-Path $ItemsDir "move_hades_soul_wisp.png")
Draw-HadesShadowStep (Join-Path $ItemsDir "move_hades_shadow_step.png")
Draw-HadesUndeadLegion (Join-Path $ItemsDir "move_hades_undead_legion.png")
Draw-HadesUnderworldRift (Join-Path $ItemsDir "move_hades_underworld_rift.png")

# Reference-matched Big Three god skins
Draw-ZeusSkin (Join-Path $EntitiesDir "zeus.png")
Draw-PoseidonSkin (Join-Path $EntitiesDir "poseidon.png")
Draw-HadesSkin (Join-Path $EntitiesDir "hades.png")

# Underworld Shade skin
Draw-GodSkin `
    -path (Join-Path $EntitiesDir "underworld_shade.png") `
    -skinHex "#1E293B" -skinShadeHex "#0F172A" `
    -hairHex "#0F172A" -beardHex "#0F172A" `
    -eyeHex "#67E8F9" `
    -robeHex "#1E1B4B" -robeShadeHex "#111827" `
    -trimHex "#0891B2" -accentHex "#67E8F9" `
    -crownHex "#22D3EE" -bootHex "#0F172A" `
    -skinAlpha 220

Write-Output "All v1.3.0 pixel-art assets generated successfully."
