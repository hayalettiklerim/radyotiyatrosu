#!/usr/bin/env python3
"""Ahenk Cep'in uygulamaya gömülü, sıkıştırılmış tek kopyasını üretir (ahenk/gomulu/).
Yalnızca modeli ya da onnxruntime'ı güncellemek isteyen geliştirici için; uygulamayı kullanmak için gerekmez.
Gerekenler: Python 3, Node.js + esbuild (npx esbuild), build/kaynak/ içinde:
  ahenk-cep.json, text.f16.onnx, cond.f16.onnx, step.f16.onnx, decoder.f16.onnx  (build/modelleri-indir.sh indirir)
  ort-wasm-simd-threaded.wasm  (npm: onnxruntime-web@1.30.0, dist/ klasörü)
Çıktı: ahenk/gomulu/isci-kodu.js, wasm-veri.js, model-veri.js (gzip + base64)"""
import base64, gzip, json, os, subprocess, sys
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
G = os.path.join(KOK, 'ahenk', 'gomulu'); os.makedirs(G, exist_ok=True)
esb = sys.argv[1] if len(sys.argv) > 1 else 'npx esbuild'
kod = subprocess.check_output(f'{esb} {KOK}/ahenk/js/gomulu-isci.js --bundle --format=iife --minify --log-level=error --define:import.meta.url=undefined', shell=True).decode()
open(os.path.join(G, 'isci-kodu.js'), 'w').write('/* Ahenk Cep gömülü işçi (build/paketle.py ile üretildi) */\nwindow.AHENK_ISCI_KODU = ' + json.dumps(kod) + ';\n')
KAYNAK = os.path.join(KOK, 'build', 'kaynak')
sik = lambda b: base64.b64encode(gzip.compress(b, 9, mtime=0)).decode()
w = sik(open(os.path.join(KAYNAK, 'ort-wasm-simd-threaded.wasm'), 'rb').read())
open(os.path.join(G, 'wasm-veri.js'), 'w').write('/* onnxruntime-web 1.30.0 WebAssembly (MIT) — gzip + base64 */\nwindow.AHENK_WASM_B64 = "' + w + '";\n')
m = json.load(open(os.path.join(KAYNAK, 'ahenk-cep.json'), encoding='utf-8'))
d = {g: sik(open(os.path.join(KAYNAK, m['files'][g]['f16']['file']), 'rb').read()) for g in ['text', 'cond', 'step', 'decoder']}
open(os.path.join(G, 'model-veri.js'), 'w').write('/* Ahenk Cep model (CC BY 4.0) — https://github.com/ozguradmin/ahenk-turkish-tts — gzip + base64 */\nwindow.AHENK_MODEL_VERI = ' + json.dumps({'manifest': m, 'dosyalar': d}) + ';\n')
for f in os.listdir(G): print(f, round(os.path.getsize(os.path.join(G, f)) / 1e6, 1), 'MB')
