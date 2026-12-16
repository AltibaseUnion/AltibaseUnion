@echo off
cd /d "%~dp0"
set CONTENT_APP_PORT=4177
set OPEN_SHARE=1
call npm.cmd run content:app
if errorlevel 1 pause
