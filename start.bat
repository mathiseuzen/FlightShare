@echo off
rem Starts the back-end and opens the MVP test page. Close the server window to stop.
cd /d "%~dp0backend"
if not exist node_modules call npm install
start "FlightShare API" cmd /k npm run dev
rem Give the server a moment to boot before opening the browser.
timeout /t 4 /nobreak >nul
start http://localhost:3000/mvp
