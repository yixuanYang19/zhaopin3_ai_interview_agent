@echo off
chcp 65001 >nul
cd /d "%~dp0web"
echo Starting frontend dev server on http://localhost:5173 ...
call npm run dev
pause
