# Rasterize the existing licensed OSM river polygon in the terrain UV frame.
Add-Type -AssemblyName System.Drawing
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$river = Get-Content (Join-Path $root 'assets/world/krakow/wawel-river-area.json') -Raw | ConvertFrom-Json
$terrain = Get-Content (Join-Path $root 'assets/world/krakow/wawel-terrain.json') -Raw | ConvertFrom-Json
$angle = (19.9321 - 19) * [Math]::Sin(50.05265 * [Math]::PI / 180) * [Math]::PI / 180
$c = [Math]::Cos($angle)
$s = [Math]::Sin($angle)
$width = 1024
$height = 804
function PixelPoints($ring) {
    $points = [System.Collections.Generic.List[Drawing.PointF]]::new()
    foreach ($p in $ring) {
        $e = $terrain.origin[0] - $c * $p[1] + $s * $p[0]
        $n = $terrain.origin[1] - $s * $p[1] - $c * $p[0]
        $points.Add([Drawing.PointF]::new(($e - 566550) / 700 * $width, (1 - ($n - 243000) / 550) * $height))
    }
    return ,$points.ToArray()
}
$bitmap = [Drawing.Bitmap]::new($width, $height)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$graphics.Clear([Drawing.Color]::Black)
$graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$outer = PixelPoints $river.outer
$graphics.FillPolygon([Drawing.Brushes]::White, $outer)
# A narrow conservative margin avoids exposing a rasterization gap outside the true mesh.
$edge = [Drawing.Pen]::new([Drawing.Color]::Black, 2)
$graphics.DrawPolygon($edge, $outer)
foreach ($hole in $river.holes) {
    $points = PixelPoints $hole
    $graphics.FillPolygon([Drawing.Brushes]::Black, $points)
    $graphics.DrawPolygon($edge, $points)
}
$bitmap.Save((Join-Path $root 'assets/world/krakow/wawel-river-mask-v0987.png'), [Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$edge.Dispose()
$bitmap.Dispose()
