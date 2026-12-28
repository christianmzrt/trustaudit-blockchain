@echo off
title TrustAudit Launcher
cd /d "%~dp0"

echo ===================================================
echo   [TrustAudit] Sistem IT Audit Trail Blockchain
echo ===================================================
echo.
echo 1. Menjalankan Backend Server (Port 5000)...
start "TrustAudit Backend" cmd /k "cd /d "%~dp0backend" && npm start"

echo 2. Menunggu backend siap...
timeout /t 3 /nobreak >nul

echo 3. Menjalankan Frontend Web (Port 3000)...
start "TrustAudit Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo ===================================================
echo   Aplikasi TrustAudit telah berjalan!
echo   Buka browser Anda di: http://localhost:3000
echo ===================================================
echo.
echo Jendela ini dapat Anda tutup. Jangan tutup dua jendela hitam (Backend & Frontend).
pause
