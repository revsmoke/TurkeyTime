#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3000}"
cd "$(dirname "$0")/.."

echo "Building TURKEY TIME client..."
bun scripts/build.ts

echo "Starting TURKEY TIME server on http://localhost:${PORT}..."
PORT="$PORT" bun src/server/index.ts &
SERVER_PID=$!

cleanup() {
  echo ""
  echo "Stopping TURKEY TIME server (PID ${SERVER_PID})..."
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 1
echo "Starting ngrok HTTPS tunnel -> http://localhost:${PORT}..."
echo "Open http://localhost:${PORT} locally, or share the https://*.ngrok-free.app link with family!"
ngrok http "$PORT"
