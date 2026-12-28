@echo off
chcp 65001 >nul
echo ==================================================================
echo   EPI - Electronic Plagiarism ^& Integrity
echo   Developed by Dr. Mohammed Rafid
echo ==================================================================
echo.

where python >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Python 3.11+ is required. Download from https://www.python.org/downloads/
  pause
  exit /b 1
)

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js 20+ is required. Download from https://nodejs.org/
  pause
  exit /b 1
)

if not exist ".venv" (
  echo [1/4] Creating Python virtual environment...
  python -m venv .venv
)

echo [2/4] Installing Python dependencies...
call .venv\Scripts\activate.bat
pip install --upgrade pip -q
pip install -r requirements.txt -q

echo [3/4] Building React frontend...
cd frontend
call npm install --no-audit --no-fund
call npm run build
cd ..

echo [4/4] Launching EPI Platform on http://localhost:8000 ...
start "" http://localhost:8000
uvicorn backend.main:app --host 127.0.0.1 --port 8000
pause
