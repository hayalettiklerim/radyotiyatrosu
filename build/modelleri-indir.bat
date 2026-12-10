@echo off
chcp 65001 >nul
if not exist "%~dp0kaynak" mkdir "%~dp0kaynak"
cd /d "%~dp0kaynak"
echo Ahenk Cep model dosyalari indiriliyor (yaklasik 20 MB, yalnizca bir kez)...
set U=https://huggingface.co/ozgurguler/ahenk-cep-tr/resolve/main/onnx
for %%F in (ahenk-cep.json text.f16.onnx cond.f16.onnx step.f16.onnx decoder.f16.onnx) do (
  echo  - %%F
  curl -L --fail -o %%F "%U%/%%F" || goto hata
)
echo Tamam. Simdi: python build\paketle.py
pause
goto :eof
:hata
echo Indirme basarisiz. Internet baglantisini kontrol edin.
pause
