@echo off
rem Starts the back-end and the front-end, then opens the app. Close the two server windows to stop.
rem The back-end serves the API on port 3000, the front-end on port 5173 and forwards /api to the back-end.
cd /d "%~dp0backend"
if not exist node_modules call npm install
start "FlightShare API" cmd /k npm run dev
cd /d "%~dp0frontend"
if not exist node_modules call npm install
start "FlightShare front-end" cmd /k npm run dev -- --host
rem Give the servers a moment to boot before opening the browser.
ping -n 7 127.0.0.1 >nul
start http://localhost:5173
