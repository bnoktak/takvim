# "takvim ziple.bat" bunu calistirir: uygulama klasorunun tamamini (notlar ve yedekler dahil) bir ustteki
# ZIP klasorune <klasor>-YYYY-AA-GG_SS-DD.zip olarak yazar. Eskileri silmez, ayni adda varsa -2, -3 ekler.
# Turkce harf yok (PowerShell 5 bu dosyayi bozabilir); ZIP klasorunun "I" harfi [char]0x130 ile yazilir.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$kok = Split-Path -Parent $MyInvocation.MyCommand.Path
$ad = Split-Path -Leaf $kok
$hedef = Join-Path (Split-Path -Parent $kok) ('Z' + [char]0x130 + 'P')
New-Item -ItemType Directory -Force -Path $hedef | Out-Null

$zaman = Get-Date -Format 'yyyy-MM-dd_HH-mm'
$zip = Join-Path $hedef "$ad-$zaman.zip"
$i = 2
while (Test-Path -LiteralPath $zip) { $zip = Join-Path $hedef "$ad-$zaman-$i.zip"; $i++ }

# Yeniden olusturulabilen / gecici seyler zipe girmez (notlar ve yedekler girer)
$atla = '\\(node_modules|__pycache__|dist|build)\\|\.(log|tmp|zip)$|\\(Thumbs\.db|desktop\.ini)$'
$dosyalar = @(Get-ChildItem -LiteralPath $kok -Recurse -File -Force |
  Where-Object { $_.FullName.Substring($kok.Length) -notmatch $atla })

$arsiv = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  foreach ($d in $dosyalar) {
    $ic = $ad + ($d.FullName.Substring($kok.Length) -replace '\\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($arsiv, $d.FullName, $ic, 'Optimal') | Out-Null
  }
} finally { $arsiv.Dispose() }

Write-Host ''
Write-Host 'Zip hazir:'
Write-Host $zip
Write-Host ('{0} dosya, {1:N1} MB' -f $dosyalar.Count, ((Get-Item -LiteralPath $zip).Length / 1MB))
