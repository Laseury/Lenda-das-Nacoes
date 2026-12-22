param([string]$id,[switch]$base,[switch]$suporteNovo)
if($id -notmatch '^[a-z]{2}$'){throw 'ID inválido'}
$path = Join-Path (Get-Location) ('.atlas-'+$id+$(if($suporteNovo){'-sup'}else{''})+'.b64')
$root = (Get-Location).Path
if(-not (Test-Path -LiteralPath $path)){throw 'Atlas não encontrado'}
Add-Type -AssemblyName System.Drawing
$stream=[IO.MemoryStream]::new([Convert]::FromBase64String((Get-Content -LiteralPath $path -Raw)))
$atlas=[Drawing.Bitmap]::new($stream)
Write-Output "$id : $($atlas.Width) x $($atlas.Height)"
for($j=0;$j -lt 20;$j++){
$x=[int][Math]::Floor(($j%4)*$atlas.Width/4);$y=[int][Math]::Floor([Math]::Floor($j/4)*$atlas.Height/5);$w=[int][Math]::Floor($atlas.Width/4);$h=[int][Math]::Floor($atlas.Height/5)
$tile=$atlas.Clone([Drawing.Rectangle]::new($x,$y,$w,$h),[Drawing.Imaging.PixelFormat]::Format24bppRgb)
$nome=if($base){if($j -eq 18){"ce_$id"}elseif($j -eq 19){"sg_$id"}else{"a_${id}_$j"}}else{"a_${id}_sup_"+($j+1)}
$tile.Save((Join-Path $root ("arte/$nome.jpg")),[Drawing.Imaging.ImageFormat]::Jpeg)
$tile.Dispose()
}
$atlas.Dispose();$stream.Dispose()
Remove-Item -LiteralPath $path
