@echo off
cd /d "%~dp0"
echo Gerando o instalador do JUST DO IT...
if not exist node_modules call npm install
call npm run dist
echo.
echo Pronto! Veja a pasta release.
explorer release
pause
