@echo off
setlocal
cd /d "%~dp0"
echo StudySync - temporary demo. This does not use your normal database.
where node >nul 2>&1 || goto missing
where npm >nul 2>&1 || goto missing
if not exist "node_modules\.bin\playwright.cmd" goto install
if not exist "client\node_modules\.bin\vite.cmd" goto install
if not exist "server\node_modules\mongoose\package.json" goto install
goto run
:install
echo Installing locked npm dependencies. Internet is required on the first run.
call npm run install:all
if errorlevel 1 goto failed
:run
call npm run demo
if errorlevel 1 goto failed
exit /b 0
:missing
echo Install Node.js 24 with npm and open this file again.
pause
exit /b 1
:failed
echo Check the error above. For a missing mongod executable, see README.md.
pause
exit /b 1
