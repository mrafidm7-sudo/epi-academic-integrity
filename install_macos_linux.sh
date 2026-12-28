#!/usr/bin/env bash
set -euo pipefail

echo "=================================================================="
echo "  EPI — Electronic Plagiarism & Integrity"
echo "  Developed by Dr. Mohammed Rafid"
echo "=================================================================="

command -v python3 >/dev/null 2>&1 || { echo "[ERROR] Python 3.11+ is required."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "[ERROR] Node.js 20+ & npm are required."; exit 1; }

if [ ! -d ".venv" ]; then
  echo "[1/4] Creating Python virtual environment..."
  python3 -m venv .venv
fi

echo "[2/4] Installing Python dependencies..."
source .venv/bin/activate
pip install --upgrade pip -q
pip install -r requirements.txt -q

echo "[3/4] Building React frontend..."
(cd frontend && npm install --no-audit --no-fund && npm run build)

echo "[4/4] Starting EPI Platform at http://localhost:8000 ..."
if command -v open >/dev/null 2>&1; then
  (sleep 2 && open http://localhost:8000) &
elif command -v xdg-open >/dev/null 2>&1; then
  (sleep 2 && xdg-open http://localhost:8000) &
fi

exec uvicorn backend.main:app --host 0.0.0.0 --port "${PORT:-8000}"
