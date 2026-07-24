@echo off
:: MindGrow — Backend Dev Start Script (Neon DB Edition)
:: Run this once to set up and start the backend.

echo ==========================================
echo   MindGrow Backend — Dev Server Startup
echo ==========================================

:: Check Python is available
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Python not found. Install Python 3.11+ and re-run.
    pause
    exit /b 1
)

:: Move into backend folder
cd /d "%~dp0backend"

:: Create virtual environment if it doesn't exist
if not exist ".venv" (
    echo Creating virtual environment...
    python -m venv .venv
)

:: Activate venv
call .venv\Scripts\activate.bat

:: Upgrade pip and core build tools first to prevent pkg_resources errors
echo Upgrading pip and setuptools...
python -m pip install --upgrade pip setuptools wheel --quiet

:: Install dependencies
echo Installing dependencies (this may take a few minutes)...
pip install -r requirements.txt --quiet

:: Check .env exists
if not exist ".env" (
    echo.
    echo [!] .env file not found!
    echo     Copy .env.example to .env and configure it.
    pause
    exit /b 1
)

echo.
echo Starting FastAPI server at http://localhost:8000
echo Swagger docs: http://localhost:8000/docs
echo.

:: Start uvicorn with hot-reload
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

pause
