@echo off
title Peptide Codes website (keep this window open)
cd /d "%~dp0"
set "PATH=C:\Users\cc\nodejs;%PATH%"

echo.
echo  Starting your website...
echo  It opens in your browser in a few seconds.
echo.
echo  Website:  http://localhost:5173
echo  Admin:    http://localhost:5173/admin
echo.
echo  KEEP THIS WINDOW OPEN while you use the site.
echo  Closing this window turns the site off.
echo.

start "" cmd /c "timeout /t 8 /nobreak >nul && start http://localhost:5173"
call npm run dev
pause
