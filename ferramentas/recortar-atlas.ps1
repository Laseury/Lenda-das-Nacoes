param([string]$id)
if($id -notmatch '^[a-z]{2}$'){throw 'ID inválido'}
$path = Join-Path (Get-Location) ('.atlas-'+$id+'.b64')
$root = (Get-Location).Path
if(-not (Test-Path -LiteralPath $path)){throw 'Atlas não encontrado'}
Add-Type -AssemblyName System.Drawing
$stream=[IO.MemoryStream]::new([Convert]::FromBase64String((Get-Content -LiteralPath $path -Raw)))
$atlas=[Drawing.Bitmap]::new($stream)
Write-Output "$id : $($atlas.Width) x $($atlas.Height)"
for($j=0;$j -lt 20;$j++){
$x=[int][Math]::Floor(($j%4)*$atlas.Width/4);$y=[int][Math]::Floor([Math]::Floor($j/4)*$atlas.Height/5);$w=[int][Math]::Floor($atlas.Width/4);$h=[int][Math]::Floor($atlas.Height/5)
$tile=$atlas.Clone([Drawing.Rectangle]::new($x,$y,$w,$h),[Drawing.Imaging.PixelFormat]::Format24bppRgb)
$tile.Save((Join-Path $root ("arte/a_"+$id+"_sup_"+($j+1)+".jpg")),[Drawing.Imaging.ImageFormat]::Jpeg)
$tile.Dispose()
}
$atlas.Dispose();$stream.Dispose()
Remove-Item -LiteralPath $path
