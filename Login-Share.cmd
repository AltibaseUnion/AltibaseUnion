@echo off
cd /d "%~dp0"
call npm.cmd exec --yes --package=wrangler@4.118.0 -- wrangler login --scopes account:read user:read pages:write
pause
