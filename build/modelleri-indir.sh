#!/bin/sh
# GELİŞTİRİCİ İÇİN: Ahenk Cep model dosyalarını build/kaynak/ klasörüne indirir (paketle.py için). Uygulamayı kullanmak için gerekmez; model zaten ahenk/gomulu/ içinde.
mkdir -p "$(dirname "$0")/kaynak" && cd "$(dirname "$0")/kaynak" || exit 1
U=https://huggingface.co/ozgurguler/ahenk-cep-tr/resolve/main/onnx
for F in ahenk-cep.json text.f16.onnx cond.f16.onnx step.f16.onnx decoder.f16.onnx; do
  echo " - $F"
  curl -L --fail -o "$F" "$U/$F" || wget -O "$F" "$U/$F" || { echo "İndirme başarısız."; exit 1; }
done
echo "Tamam. Şimdi: python3 build/paketle.py"
