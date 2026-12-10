# Radyo Tiyatro yerel sunucusu (Windows, Python gerekmez). İnternet gerekmez.
$ErrorActionPreference = 'Stop'
$kok = Split-Path -Parent $MyInvocation.MyCommand.Path
$turler = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.mjs'='text/javascript; charset=utf-8';
  '.css'='text/css; charset=utf-8'; '.json'='application/json'; '.wasm'='application/wasm'; '.onnx'='application/octet-stream';
  '.woff2'='font/woff2'; '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.mp3'='audio/mpeg'; '.ogg'='audio/ogg';
  '.wav'='audio/wav'; '.txt'='text/plain; charset=utf-8'; '.md'='text/plain; charset=utf-8'; '.py'='text/plain; charset=utf-8' }
$dinleyici = $null
foreach ($port in 8123..8140) {
  try { $d = New-Object System.Net.HttpListener; $d.Prefixes.Add("http://localhost:$port/"); $d.Start(); $dinleyici = $d; break } catch { }
}
if (-not $dinleyici) { Write-Host 'Bos baglanti noktasi bulunamadi.'; exit 1 }
$adres = "http://localhost:$port/"
Write-Host "Radyo Tiyatro acik: $adres"
Write-Host 'Kapatmak icin bu pencereyi kapatin.'
Start-Process $adres
while ($dinleyici.IsListening) {
  $b = $dinleyici.GetContext(); $yanit = $b.Response
  try {
    $yol = [Uri]::UnescapeDataString($b.Request.Url.AbsolutePath).TrimStart('/')
    if ($yol -eq '' -or $yol.EndsWith('/')) { $yol = $yol + 'index.html' }
    $dosya = [IO.Path]::GetFullPath((Join-Path $kok $yol))
    $yanit.AddHeader('Cross-Origin-Opener-Policy', 'same-origin')
    $yanit.AddHeader('Cross-Origin-Embedder-Policy', 'require-corp')
    $yanit.AddHeader('Cross-Origin-Resource-Policy', 'same-origin')
    $yanit.AddHeader('Cache-Control', 'no-cache')
    if ($dosya.StartsWith($kok) -and (Test-Path $dosya -PathType Leaf)) {
      $uz = [IO.Path]::GetExtension($dosya).ToLower()
      $yanit.ContentType = $(if ($turler.ContainsKey($uz)) { $turler[$uz] } else { 'application/octet-stream' })
      $veri = [IO.File]::ReadAllBytes($dosya)
      $yanit.ContentLength64 = $veri.Length
      if ($b.Request.HttpMethod -ne 'HEAD') { $yanit.OutputStream.Write($veri, 0, $veri.Length) }
    } else { $yanit.StatusCode = 404 }
  } catch { try { $yanit.StatusCode = 500 } catch { } }
  finally { try { $yanit.Close() } catch { } }
}
