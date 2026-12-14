@echo off
REM ParaSight AI - one-click start on Windows. Double-click this file (or run it from the project folder).
REM First run installs everything (a few minutes); later runs start in seconds. Then open http://localhost:8000
cd /d "%~dp0"
where python >nul 2>nul || (echo Python not found. Install Python 3.11 from https://www.python.org/downloads/ and tick "Add to PATH". & pause & exit /b 1)
where npm >nul 2>nul || (echo Node.js not found. Install the LTS version from https://nodejs.org/ & pause & exit /b 1)
if not exist backend\.venv (
  echo Creating Python environment...
  python -m venv backend\.venv || goto :err
)
call backend\.venv\Scripts\activate.bat
echo Installing backend packages...
python -m pip install -q -r backend\requirements.txt || goto :err
if exist backend\models\best.pt python -m pip install -q -r backend\requirements-ml.txt
echo Building the web app...
pushd frontend
call npm install --no-audit --no-fund || goto :err
call npm run build || goto :err
popd
echo.
echo ParaSight AI is starting. Open http://localhost:8000 in your browser. Press Ctrl+C to stop.
cd backend
start "" http://localhost:8000
python -m uvicorn app.main:app --port 8000
goto :eof
:err
echo Setup failed - see the messages above.
pause
exit /b 1
