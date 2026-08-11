@echo off
title CV-Analiz Baslatici
color 0A
echo =========================================
echo       CV-Analiz Otomatik Baslatici
echo =========================================
echo.

echo [1/3] Backend (API) Baslatiliyor...
start "CV-Analiz API" cmd /k "cd ml && call .\.venv\Scripts\activate.bat && set PYTHONUNBUFFERED=1 && python app.py"

echo [2/3] Frontend (Web) Baslatiliyor...
start "CV-Analiz Web" cmd /k "cd web && npm run dev"

echo [3/3] Tarayici Aciliyor...
timeout /t 4 /nobreak >nul
start http://localhost:5173

echo.
echo Islem tamam! API ve Web arkaplanda calismaya devam ediyor.
echo Kapatmak icin acilan siyah ekranlari (CMD) kapatabilirsiniz.
echo.
pause
