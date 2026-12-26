@echo off
setlocal
title Deploy Abdullah Portfolio to Vercel
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"

echo ==============================================
echo   Deploying latest version to Vercel PROD
echo   Project: abdullah-portfolio-clean
echo   URL: https://abdullah-portfolio-clean.vercel.app
echo ==============================================
echo.

call npx.cmd --yes vercel@latest whoami >nul 2>nul
if errorlevel 1 goto :dologin
goto :dodeploy

:dologin
echo Signing in to Vercel - your browser will open shortly...
echo.
call npx.cmd --yes vercel@latest login
if errorlevel 1 (
  echo.
  echo Login failed. Please try again.
  pause
  exit /b 1
)

:dodeploy
echo.
echo Uploading and building production deployment...
call npx.cmd --yes vercel@latest --prod --yes
if errorlevel 1 (
  echo.
  echo Deployment failed. Check the message above.
  pause
  exit /b 1
)

echo.
echo ==============================================
echo   DONE! Your updated website is LIVE at:
echo   https://abdullah-portfolio-clean.vercel.app
echo ==============================================
start "" "https://abdullah-portfolio-clean.vercel.app"
pause
exit /b 0
