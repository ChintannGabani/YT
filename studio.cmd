@echo off
rem The Hindi Story Studio. Type: studio help
setlocal
chcp 65001 >nul
set "NODE=node"
where node >nul 2>nul || set "NODE=%ProgramFiles%\nodejs\node.exe"
"%NODE%" "%~dp0engine\cli.ts" %*
exit /b %ERRORLEVEL%
