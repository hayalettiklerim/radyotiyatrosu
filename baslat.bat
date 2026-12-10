@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Radyo Tiyatro baslatiliyor...
python -c "import http.server" >nul 2>nul && (python sunucu.py & goto :eof)
py -3 -c "import http.server" >nul 2>nul && (py -3 sunucu.py & goto :eof)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0sunucu.ps1"
