#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "=== LinkedIn Stats Tracker ==="
echo ""

# Backend
echo "[1/2] Starting backend..."
cd "$ROOT/backend"
pip install -r requirements.txt -q
uvicorn backend.main:app --reload --port 8000 &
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
