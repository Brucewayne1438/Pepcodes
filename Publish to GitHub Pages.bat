@echo off
title Publish Peptide Codes to GitHub Pages
cd /d "%~dp0"
echo.
echo  Publishing your latest vendors, codes and pages to
echo  https://brucewayne1438.github.io
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0publish-pages.ps1"
echo.
pause
