@echo off
title SmartDeck
echo Starting SmartDeck...
echo.

cd /d "%~dp0"

start "SmartDeck WS Server" cmd /c "node server.js"
timeout /t 2 >nul

start "" http://localhost:8081
start "SmartDeck Expo" cmd /c "npx expo start --web"

echo.
echo SmartDeck is running!
echo PC:    http://localhost:8081
echo Phone: http://192.168.1.156:8081
echo.
pause
