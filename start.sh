#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "=== LinkedIn Stats Tracker ==="
echo ""

# Detect pip and python commands (Mac uses pip3/python3)
PIP=$(command -v pip3 || command -v pip)
PYTHON=$(command -v python3 || command -v python)

if [ -z "$PIP" ]; then echo "Error: pip/pip3 not found. Install Python from https://python.org"; exit 1; fi
if [ -z "$PYTHON" ]; then echo "Error: python3 not found. Install Python from https://python.org"; exit 1; fi

# Backend
echo "[1/2] Starting backend..."
cd "$ROOT/backend"
$PIP install -r requirements.txt -q
cd "$ROOT"
$PYTHON -m uvicorn backend.main:app --reload --port 8000 &
BACKEND_PID=$!
echo "      Backend → http://localhost:8000"

# Frontend
echo "[2/2] Starting frontend..."
cd "$ROOT/frontend"
npm install --silent
npm run dev &
FRONTEND_PID=$!
echo "      Frontend → http://localhost:5173"

echo ""
echo "Open http://localhost:5173 in your browser."
echo "Press Ctrl+C to stop."
echo ""

trap "echo ''; echo 'Stopping...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait
