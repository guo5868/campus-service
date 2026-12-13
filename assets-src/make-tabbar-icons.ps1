# 生成 uni-app tabBar 图标：首页 / 失物 / 活动 / 我的，各含未选中与选中两态
# 用法：pwsh -File assets-src\make-tabbar-icons.ps1
# 输出：uni\static\tabbar\*.png（81x81，透明背景）

Add-Type -AssemblyName System.Drawing

$size    = 81
$outDir  = Join-Path $PSScriptRoot '..\uni\static\tabbar'
$outDir  = (Resolve-Path $outDir).Path
$normal  = [System.Drawing.ColorTranslator]::FromHtml('#8a8f98')
$active  = [System.Drawing.ColorTranslator]::FromHtml('#2f7d6b')

function New-Icon {
    param([string]$Name, [scriptblock]$Draw)
    New-Item -ItemType Directory -Force -Path $outDir | Out-Null
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g   = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.PixelOffsetMode   = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $penN = New-Object System.Drawing.Pen($normal, 6)
    $penA = New-Object System.Drawing.Pen($active, 6)
    foreach ($p in @($penN, $penA)) {
        $p.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
        $p.EndCap   = [System.Drawing.Drawing2D.LineCap]::Round
        $p.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    }

    & $Draw $g $penN $penA

    $bmp.Save((Join-Path $outDir "$Name.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose(); $penN.Dispose(); $penA.Dispose()
    Write-Output "生成 $Name.png"
}

# 首页：屋顶 + 屋身 + 门
New-Icon 'home' {
    param($g, $n, $a)
    $roof = [System.Drawing.Point[]]@(
        [System.Drawing.Point]::new(13, 39),
        [System.Drawing.Point]::new(40, 15),
        [System.Drawing.Point]::new(68, 39))
    $g.DrawLines($n, $roof)
    $g.DrawLine($n, 20, 42, 20, 68)
    $g.DrawLine($n, 61, 42, 61, 68)
    $g.DrawLine($n, 20, 68, 61, 68)
    $g.DrawLine($n, 34, 68, 34, 52)
    $g.DrawLine($n, 48, 68, 48, 52)
}
New-Icon 'home-active' {
    param($g, $n, $a)
    $roof2 = [System.Drawing.Point[]]@(
        [System.Drawing.Point]::new(13, 39),
        [System.Drawing.Point]::new(40, 15),
        [System.Drawing.Point]::new(68, 39))
    $g.DrawLines($a, $roof2)
    $g.DrawLine($a, 20, 42, 20, 68)
    $g.DrawLine($a, 61, 42, 61, 68)
    $g.DrawLine($a, 20, 68, 61, 68)
    $g.DrawLine($a, 34, 68, 34, 52)
    $g.DrawLine($a, 48, 68, 48, 52)
}

# 失物：放大镜
New-Icon 'lost' {
    param($g, $n, $a)
    $g.DrawEllipse($n, 14, 14, 38, 38)
    $g.DrawLine($n, 49, 49, 67, 67)
}
New-Icon 'lost-active' {
    param($g, $n, $a)
    $g.DrawEllipse($a, 14, 14, 38, 38)
    $g.DrawLine($a, 49, 49, 67, 67)
}

# 活动：日历
New-Icon 'activity' {
    param($g, $n, $a)
    $g.DrawRectangle($n, 14, 21, 53, 47)
    $g.DrawLine($n, 14, 35, 67, 35)
    $g.DrawLine($n, 27, 13, 27, 23)
    $g.DrawLine($n, 54, 13, 54, 23)
    $g.DrawLine($n, 26, 47, 33, 54)
    $g.DrawLine($n, 33, 54, 44, 43)
}
New-Icon 'activity-active' {
    param($g, $n, $a)
    $g.DrawRectangle($a, 14, 21, 53, 47)
    $g.DrawLine($a, 14, 35, 67, 35)
    $g.DrawLine($a, 27, 13, 27, 23)
    $g.DrawLine($a, 54, 13, 54, 23)
    $g.DrawLine($a, 26, 47, 33, 54)
    $g.DrawLine($a, 33, 54, 44, 43)
}

# 我的：头 + 肩
New-Icon 'mine' {
    param($g, $n, $a)
    $g.DrawEllipse($n, 27, 12, 27, 27)
    $g.DrawArc($n, 16, 46, 49, 44, 180, 180)
}
New-Icon 'mine-active' {
    param($g, $n, $a)
    $g.DrawEllipse($a, 27, 12, 27, 27)
    $g.DrawArc($a, 16, 46, 49, 44, 180, 180)
}

Write-Output "输出目录：$outDir"
Get-ChildItem $outDir -Filter *.png | ForEach-Object {
    $img = [System.Drawing.Image]::FromFile($_.FullName)
    $wh = "$($img.Width)x$($img.Height)"
    $img.Dispose()
    "{0,-20} {1,6} B  {2}" -f $_.Name, $_.Length, $wh
}