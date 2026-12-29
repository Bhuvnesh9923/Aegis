@echo off
cd /d "%~dp0"
python -m venv .venv || goto :error
.venv\Scripts\python -m pip install -r backend\requirements.txt || goto :error
if not exist .env copy .env.example .env
echo.
echo Setup finished. Now run run.bat
pause
exit /b 0
:error
echo Setup failed. Copy the text above and send it for help.
pause
exit /b 1
