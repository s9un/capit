Add-Type -AssemblyName System.Drawing
$dir = "C:\sGun\capit\public\assets"
if (-not (Test-Path $dir)) {
  Write-Error "Folder tidak ditemukan: $dir"
  exit 1
}

$jpgEncoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' } |
  Select-Object -First 1
$jpgParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$jpgParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
  [System.Drawing.Imaging.Encoder]::Quality,
  [long]90
)

function Save-CoverResized {
  param(
    [string]$SrcPath,
    [string]$DstPath,
    [int]$TargetW,
    [int]$TargetH,
    [bool]$AsJpg
  )
  $bytes = [System.IO.File]::ReadAllBytes($SrcPath)
  $ms = New-Object System.IO.MemoryStream(,$bytes)
  $src = [System.Drawing.Image]::FromStream($ms)
  $fmt = if ($AsJpg) {
    [System.Drawing.Imaging.PixelFormat]::Format24bppRgb
  } else {
    [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
  }
  $bmp = New-Object System.Drawing.Bitmap($TargetW, $TargetH, $fmt)
  $bmp.SetResolution(96, 96)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  $srcRatio = $src.Width / $src.Height
  $dstRatio = $TargetW / $TargetH
  if ($srcRatio -gt $dstRatio) {
    $cropH = $src.Height
    $cropW = [int][Math]::Round($cropH * $dstRatio)
    $cropX = [int][Math]::Round(($src.Width - $cropW) / 2)
    $cropY = 0
  } else {
    $cropW = $src.Width
    $cropH = [int][Math]::Round($cropW / $dstRatio)
    $cropX = 0
    $cropY = [int][Math]::Round(($src.Height - $cropH) / 2)
  }

  $g.DrawImage(
    $src,
    (New-Object System.Drawing.Rectangle(0, 0, $TargetW, $TargetH)),
    (New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)),
    [System.Drawing.GraphicsUnit]::Pixel
  )
  $g.Dispose()
  $src.Dispose()
  $ms.Dispose()

  if ($AsJpg) {
    $bmp.Save($DstPath, $jpgEncoder, $jpgParams)
  } else {
    $bmp.Save($DstPath, [System.Drawing.Imaging.ImageFormat]::Png)
  }
  $bmp.Dispose()
}

Get-ChildItem -Path $dir -File | ForEach-Object {
  $file = $_
  if ($file.BaseName -match '^icon($|-.+)') {
    if ($file.Extension -match '^\.(jpeg|jpg|png|webp)$') {
      $dst = Join-Path $dir ($file.BaseName + '.png')
      $img = [System.Drawing.Image]::FromFile($file.FullName)
      $needsWork = ($file.Extension -ne '.png') -or ($img.Width -ne 512) -or ($img.Height -ne 512)
      $img.Dispose()
      if ($needsWork) {
        Save-CoverResized -SrcPath $file.FullName -DstPath $dst -TargetW 512 -TargetH 512 -AsJpg $false
        if ($file.FullName -ne $dst) { Remove-Item $file.FullName -Force }
        Write-Output "Icon optimized: $([System.IO.Path]::GetFileName($dst)) (512x512 PNG, $([math]::Round((Get-Item $dst).Length/1KB,1)) KB)"
      }
    }
  } elseif ($file.BaseName -match '^og-image($|-.+)') {
    if ($file.Extension -match '^\.(jpeg|jpg|png|webp)$') {
      $dst = Join-Path $dir ($file.BaseName + '.jpg')
      $img = [System.Drawing.Image]::FromFile($file.FullName)
      $needsWork = ($file.Extension -ne '.jpg') -or ($img.Width -ne 1200) -or ($img.Height -ne 630)
      $img.Dispose()
      if ($needsWork) {
        Save-CoverResized -SrcPath $file.FullName -DstPath $dst -TargetW 1200 -TargetH 630 -AsJpg $true
        if ($file.FullName -ne $dst) { Remove-Item $file.FullName -Force }
        Write-Output "OG Image optimized: $([System.IO.Path]::GetFileName($dst)) (1200x630 JPG Q90, $([math]::Round((Get-Item $dst).Length/1KB,1)) KB)"
      }
    }
  }
}

Write-Output "Done! All icon & og-image files in public/assets/ are optimal."
