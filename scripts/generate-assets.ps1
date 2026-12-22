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

    # Wing left
    Draw-Pixels $bmp @(@(1,4),@(2,4),@(3,5),@(4,5),@(5,6),@(6,7),@(2,5),@(3,6),@(4,6),@(4,7),@(5,7),@(3,7),@(5,8)) $white
    Draw-Pixels $bmp @(@(1,5),@(2,6),@(3,8),@(4,8)) $sky
    # Wing right
    Draw-Pixels $bmp @(@(14,4),@(13,4),@(12,5),@(11,5),@(10,6),@(9,7),@(13,5),@(12,6),@(11,6),@(11,7),@(10,7),@(12,7),@(10,8)) $white
    Draw-Pixels $bmp @(@(14,5),@(13,6),@(12,8),@(11,8)) $sky
    # Center wind updraft arrow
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

    # Swirling storm rings
    Draw-Pixels $bmp @(@(4,2),@(5,2),@(6,2),@(7,2),@(8,2),@(9,2),@(10,2),@(11,2),@(2,4),@(3,3),@(12,3),@(13,4)) $navy
    Draw-Pixels $bmp @(@(2,6),@(3,5),@(4,4),@(11,4),@(12,5),@(13,6),@(3,8),@(12,8),@(4,10),@(11,10)) $sky
    Draw-Pixels $bmp @(@(3,12),@(4,13),@(5,13),@(10,13),@(11,13),@(12,12)) $navy
    # Forked lightning core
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

    # Diagonal master bolt blade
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

    # Huge curling ocean wave
    Fill-Rect $bmp 1 11 14 3 $deep
    Fill-Rect $bmp 2 8 12 3 $mid
    Fill-Rect $bmp 4 6 9 3 $mid
    Fill-Rect $bmp 6 4 7 3 $cyan
    Fill-Rect $bmp 8 3 4 2 $cyan
    # Curling crest lip + seafoam spray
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

    # Riptide diagonal spiral streak
    Draw-Pixels $bmp @(@(2,13),@(3,12),@(4,11),@(5,10),@(6,9),@(7,8),@(8,7),@(9,6),@(10,5),@(11,4),@(12,3),@(13,2)) $white
    Draw-Pixels $bmp @(@(1,12),@(2,11),@(3,10),@(4,9),@(5,8),@(6,7),@(7,6),@(8,5),@(9,4),@(10,3),@(11,2)) $teal
    Draw-Pixels $bmp @(@(4,13),@(5,12),@(6,11),@(7,10),@(8,9),@(9,8),@(10,7),@(11,6),@(12,5),@(13,4)) $deep
    # Arrow head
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
    # Glowing teal seismic fissures
    Draw-Pixels $bmp @(@(7,7),@(8,7),@(7,8),@(8,8),@(6,9),@(7,9),@(9,9),@(5,10),@(8,10),@(10,10),@(4,11),@(7,11),@(11,11),@(3,12),@(8,12),@(12,12),@(7,13),@(8,13)) $crack
    Draw-Pixels $bmp @(@(7,7),@(8,8),@(7,9),@(8,10)) $glow
    # Flying rock chips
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

    # Whirlpool ring behind
    Draw-Pixels $bmp @(@(3,11),@(4,12),@(5,13),@(10,13),@(11,12),@(12,11),@(2,9),@(13,9)) $deep
    Draw-Pixels $bmp @(@(4,10),@(5,11),@(10,11),@(11,10),@(6,12),@(9,12)) $cyan
    # Iconic Poseidon Trident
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

    # Soul flame silhouette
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

    # Hooded shadow silhouette
    Fill-Rect $bmp 5 2 6 5 $void
    Draw-Pixels $bmp @(@(6,1),@(7,1),@(8,1),@(9,1),@(4,3),@(11,3),@(4,4),@(11,4)) $cloak
    Fill-Rect $bmp 4 7 8 7 $void
    Fill-Rect $bmp 5 7 6 6 $cloak
    Draw-Pixels $bmp @(@(6,4),@(9,4)) $eye
    # Blink/portal trail on left side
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

    # Spectral aura
    Draw-Pixels $bmp @(@(3,3),@(12,3),@(2,6),@(13,6),@(2,10),@(13,10)) $aura
    # Skull
    Fill-Rect $bmp 4 3 8 7 $bone
    Fill-Rect $bmp 5 2 6 1 $bone
    Fill-Rect $bmp 5 10 6 4 $bone
    Fill-Rect $bmp 4 9 1 1 $shade
    Fill-Rect $bmp 11 9 1 1 $shade
    Fill-Rect $bmp 5 13 6 1 $shade
    # Glowing eyes & nose
    Fill-Rect $bmp 5 6 2 2 $socket
    Fill-Rect $bmp 9 6 2 2 $socket
    Set-Px $bmp 6 7 $glow
    Set-Px $bmp 9 7 $glow
    Fill-Rect $bmp 7 9 2 1 $socket
    # Teeth gaps
    Draw-Pixels $bmp @(@(6,12),@(8,12),@(10,12)) $socket
    Save-Png $bmp $path
}

function Draw-HadesUnderworldRift([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $obsidian = New-Color "#1E1B4B"
    $violet = New-Color "#9333EA"
    $cyan = New-Color "#22D3EE"
    $core = New-Color "#F0F9FF"

    # Jagged vertical fissure rim
    Draw-Pixels $bmp @(
        @(6,1),@(9,1),@(5,2),@(10,2),@(4,3),@(11,3),
        @(4,4),@(11,4),@(3,5),@(12,5),@(3,6),@(12,6),
        @(3,7),@(12,7),@(3,8),@(12,8),@(4,9),@(11,9),
        @(4,10),@(11,10),@(5,11),@(10,11),@(5,12),@(10,12),
        @(6,13),@(9,13),@(7,14),@(8,14)
    ) $obsidian
    # Glowing violet walls
    Fill-Rect $bmp 5 3 6 9 $violet
    Fill-Rect $bmp 6 2 4 11 $violet
    # Soul cyan core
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

# Entity skins
Draw-GodSkin `
    -path (Join-Path $EntitiesDir "zeus.png") `
    -skinHex "#E8C3A0" -skinShadeHex "#C99E7A" `
    -hairHex "#F1F5F9" -beardHex "#E2E8F0" `
    -eyeHex "#FEF08A" `
    -robeHex "#F8FAFC" -robeShadeHex "#CBD5E1" `
    -trimHex "#FACC15" -accentHex "#38BDF8" `
    -crownHex "#FDE047" -bootHex "#92400E"

Draw-GodSkin `
    -path (Join-Path $EntitiesDir "poseidon.png") `
    -skinHex "#DFB895" -skinShadeHex "#BA906C" `
    -hairHex "#94A3B8" -beardHex "#64748B" `
    -eyeHex "#2DD4BF" `
    -robeHex "#0E7490" -robeShadeHex "#155E75" `
    -trimHex "#2DD4BF" -accentHex "#67E8F9" `
    -crownHex "#5EEAD4" -bootHex "#083344"

Draw-GodSkin `
    -path (Join-Path $EntitiesDir "hades.png") `
    -skinHex "#CBD5E1" -skinShadeHex "#94A3B8" `
    -hairHex "#0F172A" -beardHex "#1E293B" `
    -eyeHex "#22D3EE" `
    -robeHex "#1E1B4B" -robeShadeHex "#0F172A" `
    -trimHex "#7C3AED" -accentHex "#22D3EE" `
    -crownHex "#4C1D95" -bootHex "#090D16"

Draw-GodSkin `
    -path (Join-Path $EntitiesDir "underworld_shade.png") `
    -skinHex "#1E293B" -skinShadeHex "#0F172A" `
    -hairHex "#0F172A" -beardHex "#0F172A" `
    -eyeHex "#67E8F9" `
    -robeHex "#1E1B4B" -robeShadeHex "#111827" `
    -trimHex "#0891B2" -accentHex "#67E8F9" `
    -crownHex "#22D3EE" -bootHex "#0F172A" `
    -skinAlpha 220

Write-Output "All v1.1.0 pixel-art assets generated successfully."
