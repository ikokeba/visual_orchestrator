# PPTX を PowerPoint で開き、各スライドを PNG に書き出して確かめる（PowerPoint のある Windows 用）。
#   powershell -ExecutionPolicy Bypass -File pptx_check.ps1 slides.pptx [-Out 書き出し先] [-Html HTMLの撮影のフォルダ（check）]
# 見るもの：文字が枠の下にはみ出す箱。-Html があれば、HTML の撮影との差（0〜100）。差の大きいページは目で見比べる。
param([Parameter(Mandatory = $true)][string]$Pptx, [string]$Out, [string]$Html)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Pptx = (Resolve-Path $Pptx).Path
if (-not $Out) { $Out = Join-Path (Split-Path $Pptx) 'pptx_check' }
New-Item -ItemType Directory -Force $Out | Out-Null
$Out = (Resolve-Path $Out).Path
Add-Type -AssemblyName System.Drawing

function Get-Thumb([string]$path) {
    $src = [System.Drawing.Image]::FromFile($path)
    $bmp = New-Object System.Drawing.Bitmap 64, 36
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBilinear
    $g.DrawImage($src, 0, 0, 64, 36)
    $g.Dispose(); $src.Dispose()
    return $bmp
}
function Measure-Diff([string]$a, [string]$b) {
    $x = Get-Thumb $a; $y = Get-Thumb $b; $sum = 0.0
    for ($i = 0; $i -lt 64; $i++) {
        for ($j = 0; $j -lt 36; $j++) {
            $p = $x.GetPixel($i, $j); $q = $y.GetPixel($i, $j)
            $sum += [math]::Abs($p.R - $q.R) + [math]::Abs($p.G - $q.G) + [math]::Abs($p.B - $q.B)
        }
    }
    $x.Dispose(); $y.Dispose()
    return [math]::Round($sum / (64 * 36 * 3 * 255) * 100, 1)
}

$wasRunning = [bool](Get-Process POWERPNT -ErrorAction SilentlyContinue)
$app = New-Object -ComObject PowerPoint.Application
$over = 0
try {
    $pres = $app.Presentations.Open($Pptx, -1, 0, 0)   # 読み取り専用・窓なし
    foreach ($slide in $pres.Slides) {
        $n = $slide.SlideIndex
        $png = Join-Path $Out ('slide-{0:00}.png' -f $n)
        $slide.Export($png, 'PNG', 1280, 720)
        $msg = "$n 枚目"
        if ($Html) {
            $ref = Join-Path $Html ('slide-{0:00}.png' -f $n)
            if (Test-Path $ref) { $msg += "  HTML との差 $(Measure-Diff $png (Resolve-Path $ref).Path)" }
        }
        Write-Output $msg
        foreach ($shape in $slide.Shapes) {
            if (-not $shape.HasTextFrame) { continue }
            if (-not $shape.TextFrame.HasText) { continue }
            $need = $shape.TextFrame.TextRange.BoundHeight
            if ($need -gt $shape.Height + 6) {
                $t = $shape.TextFrame.TextRange.Text -replace '\s+', ' '
                if ($t.Length -gt 30) { $t = $t.Substring(0, 30) + '…' }
                Write-Output ("  注意: 文字がはみ出す（{0:0} pt）：{1}" -f ($need - $shape.Height), $t)
                $over++
            }
        }
    }
    $count = $pres.Slides.Count
    $pres.Close()
}
finally {
    if (-not $wasRunning) { $app.Quit() }   # 元から開いていた PowerPoint は閉じない
    [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($app)
}
Write-Output "スライド $count 枚 ・ はみ出し $over 件 ・ 書き出し：$Out"
