@echo off
rem Opens the Sutradhar website: http://localhost:4400
setlocal
chcp 65001 >nul
title Sutradhar
set "NODE=node"
where node >nul 2>nul || set "NODE=%ProgramFiles%\nodejs\node.exe"
"%NODE%" --version >nul 2>nul || (echo. & echo   Node.js is missing. Install it from https://nodejs.org and try again. & echo. & pause & exit /b 1)
"%NODE%" "%~dp0website\open.mjs" %*
if errorlevel 1 pause
