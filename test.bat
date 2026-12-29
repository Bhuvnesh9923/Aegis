@echo off
cd /d "%~dp0"
.venv\Scripts\python -m pytest backend\tests -v
pause
