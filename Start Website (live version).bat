@echo off
title Peptide Codes - LIVE version (keep this window open)
cd /d "%~dp0"
set "PATH=C:\Users\cc\nodejs;%PATH%"

echo.
echo  Building the live version of your website...
echo  Every page is written to its own HTML file in client\dist-pages
echo.
echo  NOTE: close the other "Start Website" window first if it is open.
echo.

call npm run build
if errorlevel 1 (
  echo.
  echo  Build failed - see the messages above.
  pause
  exit /b 1
)

set "NODE_ENV=production"
set "LOCAL_DB=1"
set "PORT=5000"

echo.
echo  Website:  http://localhost:5000
echo  Admin:    http://localhost:5000/admin
echo.
echo  KEEP THIS WINDOW OPEN while you use the site.
echo.

start "" cmd /c "timeout /t 10 /nobreak >nul && start http://localhost:5000"
call npm start --prefix server
pause
