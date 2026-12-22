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
    Fill-Rect $bmp 8 0 8 8 $hair          # top
    Fill-Rect $bmp 16 0 8 8 $skinShade    # bottom
    Fill-Rect $bmp 0 8 8 8 $hair          # right
    Fill-Rect $bmp 16 8 8 8 $hair         # left
    Fill-Rect $bmp 24 8 8 8 $hair         # back
    Fill-Rect $bmp 8 8 8 8 $skin          # front
    # Hairline + sideburns
    Fill-Rect $bmp 8 8 8 2 $hair
    Fill-Rect $bmp 8 10 1 2 $hair
    Fill-Rect $bmp 15 10 1 2 $hair
    # Glowing eyes
    Fill-Rect $bmp 9 11 2 1 $eye
    Fill-Rect $bmp 13 11 2 1 $eye
    # Beard / lower face shading
    Fill-Rect $bmp 8 13 8 3 $beard
    Fill-Rect $bmp 10 12 4 1 $skinShade
    Fill-Rect $bmp 11 13 2 1 $skinShade

    # HAT OVERLAY (crown / laurel / hood at UV 32,0)
    Fill-Rect $bmp 32 10 8 1 $crown
    Fill-Rect $bmp 40 10 8 1 $crown
    Fill-Rect $bmp 48 10 8 1 $crown
    Fill-Rect $bmp 56 10 8 1 $crown
    # Crown spikes on front
    Set-Px $bmp 40 9 $crown
    Set-Px $bmp 42 9 $crown
    Set-Px $bmp 43 8 $accent
    Set-Px $bmp 44 8 $accent
    Set-Px $bmp 45 9 $crown
    Set-Px $bmp 47 9 $crown
    # Crown spikes on sides/back
    Set-Px $bmp 35 9 $crown
    Set-Px $bmp 37 9 $crown
    Set-Px $bmp 51 9 $crown
    Set-Px $bmp 53 9 $crown
    Set-Px $bmp 59 9 $crown
    Set-Px $bmp 60 9 $crown

    # BODY (8x12x4 at UV 16,16)
    Fill-Rect $bmp 20 16 8 4 $robe
    Fill-Rect $bmp 28 16 8 4 $robeShade
    Fill-Rect $bmp 16 20 24 12 $robe
    # Chest armor shading + core gem
    Fill-Rect $bmp 20 20 8 1 $trim
    Fill-Rect $bmp 20 27 8 2 $trim
    Fill-Rect $bmp 23 27 2 2 $accent
    Fill-Rect $bmp 20 31 8 1 $trim
    Fill-Rect $bmp 32 20 8 1 $trim
    Fill-Rect $bmp 32 27 8 2 $trim
    Fill-Rect $bmp 20 29 8 2 $robeShade
    Fill-Rect $bmp 32 29 8 2 $robeShade

    # JACKET OVERLAY (diagonal sash / drape at UV 16,32)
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
    # Bracer & glowing hand tip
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

    # Deep Olympus night sky gradient
    $rect = New-Object System.Drawing.Rectangle(0, 0, 128, 128)
    $grad = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        (New-Color "#0F172A"),
        (New-Color "#1E3A5F"),
        90
    )
    $g.FillRectangle($grad, $rect)
    $grad.Dispose()

    # Gold frame border
    $gold = New-Color "#FACC15"
    $goldDark = New-Color "#B45309"
    $bGold = New-Object System.Drawing.SolidBrush($gold)
    $bDark = New-Object System.Drawing.SolidBrush($goldDark)
    $g.FillRectangle($bDark, 0, 0, 128, 6)
    $g.FillRectangle($bDark, 0, 122, 128, 6)
    $g.FillRectangle($bDark, 0, 0, 6, 128)
    $g.FillRectangle($bDark, 122, 0, 6, 128)
    $g.FillRectangle($bGold, 4, 4, 120, 4)
    $g.FillRectangle($bGold, 4, 120, 120, 4)
    $g.FillRectangle($bGold, 4, 4, 4, 120)
    $g.FillRectangle($bGold, 120, 4, 4, 120)

    # Left wave accent (Poseidon)
    $bSea = New-Object System.Drawing.SolidBrush((New-Color "#06B6D4"))
    $bSeaLight = New-Object System.Drawing.SolidBrush((New-Color "#67E8F9"))
    $g.FillRectangle($bSea, 12, 86, 40, 26)
    $g.FillRectangle($bSeaLight, 12, 82, 24, 6)
    $g.FillRectangle($bSeaLight, 32, 78, 18, 6)

    # Right soul-fire accent (Hades)
    $bSoul = New-Object System.Drawing.SolidBrush((New-Color "#7C3AED"))
    $bSoulGlow = New-Object System.Drawing.SolidBrush((New-Color "#22D3EE"))
    $g.FillRectangle($bSoul, 76, 86, 40, 26)
    $g.FillRectangle($bSoulGlow, 82, 74, 12, 18)
    $g.FillRectangle($bSoulGlow, 98, 68, 12, 24)
    $g.FillRectangle($bSoulGlow, 88, 60, 8, 14)

    # Central glowing ring
    $pRing = New-Object System.Drawing.Pen((New-Color "#FDE047" 180), 4)
    $g.DrawEllipse($pRing, 24, 18, 80, 80)
    $pRing.Dispose()

    # Central Zeus lightning bolt polygon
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

    # Outer golden ring
    $ringPts = @(
        @(5,2),@(6,2),@(7,2),@(8,2),@(9,2),@(10,2),
        @(3,3),@(4,3),@(11,3),@(12,3),
        @(2,4),@(13,4),@(2,5),@(13,5),
        @(2,6),@(13,6),@(2,7),@(13,7),
        @(2,8),@(13,8),@(2,9),@(13,9),
        @(2,10),@(13,10),@(2,11),@(13,11),
        @(3,12),@(4,12),@(11,12),@(12,12),
        @(5,13),@(6,13),@(7,13),@(8,13),@(9,13),@(10,13)
    )
    foreach ($pt in $ringPts) {
        Set-Px $bmp $pt[0] $pt[1] $gold
    }
    Set-Px $bmp 4 12 $goldDark
    Set-Px $bmp 11 12 $goldDark
    Set-Px $bmp 5 13 $goldDark
    Set-Px $bmp 10 13 $goldDark

    # Inner fate orb
    Fill-Rect $bmp 5 5 6 6 $orbOuter
    Fill-Rect $bmp 6 4 4 8 $orbOuter
    Fill-Rect $bmp 4 6 8 4 $orbOuter
    Fill-Rect $bmp 6 6 4 4 $orbMid
    Fill-Rect $bmp 6 6 2 2 $orbCore
    Set-Px $bmp 7 7 $glint

    # Cardinal divine glints
    Set-Px $bmp 7 0 $glint
    Set-Px $bmp 8 1 $gold
    Set-Px $bmp 7 15 $glint
    Set-Px $bmp 0 7 $glint
    Set-Px $bmp 15 7 $glint

    Save-Png $bmp $path
}

function Draw-ConduitIcon([string]$path) {
    $bmp = New-TransparentBitmap 16 16
    $shaft = New-Color "#92400E"
    $gold = New-Color "#FACC15"
    $goldHi = New-Color "#FEF08A"
    $sea = New-Color "#2DD4BF"
    $soul = New-Color "#22D3EE"
    $zeus = New-Color "#FDE047"

    # Diagonal mythic staff shaft
    for ($i = 2; $i -le 11; $i++) {
        $y = 15 - $i
        Set-Px $bmp $i $y $shaft
        Set-Px $bmp ($i + 1) $y $gold
    }
    # Pommel
    Set-Px $bmp 1 14 $gold
    Set-Px $bmp 2 14 $gold
    Set-Px $bmp 2 13 $goldHi

    # Crown prongs around crystal
    Set-Px $bmp 10 2 $gold
    Set-Px $bmp 11 2 $gold
    Set-Px $bmp 13 4 $gold
    Set-Px $bmp 13 5 $gold
    Set-Px $bmp 9 3 $goldHi
    Set-Px $bmp 12 6 $goldHi

    # Triple-aspect Big Three crystal head
    Set-Px $bmp 11 3 $zeus
    Set-Px $bmp 12 3 $zeus
    Set-Px $bmp 10 4 $sea
    Set-Px $bmp 11 4 $goldHi
    Set-Px $bmp 12 4 $soul
    Set-Px $bmp 11 5 $soul
    Set-Px $bmp 12 5 $sea

    # Sparkles
    Set-Px $bmp 14 1 $goldHi
    Set-Px $bmp 14 2 $zeus
    Set-Px $bmp 8 1 $sea

    Save-Png $bmp $path
}

# Generate pack icons
Draw-PackIcon $BpIcon
Draw-PackIcon $RpIcon

# Generate item icons
Draw-OracleIcon (Join-Path $ItemsDir "olympus_oracle.png")
Draw-ConduitIcon (Join-Path $ItemsDir "divine_conduit.png")

# Generate Zeus skin (white-gold toga, sky blue sash, white hair/beard, golden laurel, glowing yellow-cyan eyes)
Draw-GodSkin `
    -path (Join-Path $EntitiesDir "zeus.png") `
    -skinHex "#E8C3A0" -skinShadeHex "#C99E7A" `
    -hairHex "#F1F5F9" -beardHex "#E2E8F0" `
    -eyeHex "#FEF08A" `
    -robeHex "#F8FAFC" -robeShadeHex "#CBD5E1" `
    -trimHex "#FACC15" -accentHex "#38BDF8" `
    -crownHex "#FDE047" -bootHex "#92400E"

# Generate Poseidon skin (deep ocean teal armor, seafoam cape trim, silver-blue beard, glowing cyan eyes)
Draw-GodSkin `
    -path (Join-Path $EntitiesDir "poseidon.png") `
    -skinHex "#DFB895" -skinShadeHex "#BA906C" `
    -hairHex "#94A3B8" -beardHex "#64748B" `
    -eyeHex "#2DD4BF" `
    -robeHex "#0E7490" -robeShadeHex "#155E75" `
    -trimHex "#2DD4BF" -accentHex "#67E8F9" `
    -crownHex "#5EEAD4" -bootHex "#083344"

# Generate Hades skin (obsidian royal robes, royal violet sash, pale ash skin, glowing soul-cyan eyes)
Draw-GodSkin `
    -path (Join-Path $EntitiesDir "hades.png") `
    -skinHex "#CBD5E1" -skinShadeHex "#94A3B8" `
    -hairHex "#0F172A" -beardHex "#1E293B" `
    -eyeHex "#22D3EE" `
    -robeHex "#1E1B4B" -robeShadeHex "#0F172A" `
    -trimHex "#7C3AED" -accentHex "#22D3EE" `
    -crownHex "#4C1D95" -bootHex "#090D16"

# Generate Underworld Shade skin (spectral translucent dark slate & cyan wisps)
Draw-GodSkin `
    -path (Join-Path $EntitiesDir "underworld_shade.png") `
    -skinHex "#1E293B" -skinShadeHex "#0F172A" `
    -hairHex "#0F172A" -beardHex "#0F172A" `
    -eyeHex "#67E8F9" `
    -robeHex "#1E1B4B" -robeShadeHex "#111827" `
    -trimHex "#0891B2" -accentHex "#67E8F9" `
    -crownHex "#22D3EE" -bootHex "#0F172A" `
    -skinAlpha 220

Write-Output "All pixel-art assets generated successfully."
