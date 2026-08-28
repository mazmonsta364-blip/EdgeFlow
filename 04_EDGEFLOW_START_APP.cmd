@echo off
setlocal

set "PROJECT=C:\Users\mrmaz\Documents\Codex\2026-07-02\so\edgeflow"

if not exist "%PROJECT%\package.json" (
  echo ERROR: Could not find package.json in:
  echo %PROJECT%
  pause
  exit /b 1
)

echo Starting EdgeFlow from:
echo %PROJECT%
echo.

start "EdgeFlow Dev Server" powershell.exe -NoExit -Command "Set-Location -LiteralPath '%PROJECT%'; npm.cmd run dev"

echo Waiting a few seconds before opening the Money page...
timeout /t 8 /nobreak >nul

start "" "http://127.0.0.1:3000/money"

echo.
echo If the browser opens before the server is ready, wait 10 seconds and refresh.
echo Leave the EdgeFlow Dev Server PowerShell window open while using the app.
pause
