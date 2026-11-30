@echo off
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
call "AI-초기화-후-실행.cmd" --change-key
exit /b %errorlevel%
