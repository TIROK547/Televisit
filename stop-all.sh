#!/bin/bash

# TeleVisit24 - Stop All Services

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "Stopping TeleVisit24 services..."

# Stop backend
if [ -f logs/backend.pid ]; then
    kill $(cat logs/backend.pid) 2>/dev/null && echo "✓ Backend stopped"
    rm logs/backend.pid
fi

# Stop frontend
if [ -f logs/frontend.pid ]; then
    kill $(cat logs/frontend.pid) 2>/dev/null && echo "✓ Frontend stopped"
    rm logs/frontend.pid
fi

# Stop tunnel
if [ -f logs/tunnel.pid ]; then
    kill $(cat logs/tunnel.pid) 2>/dev/null && echo "✓ Tunnel stopped"
    rm logs/tunnel.pid
fi

# Cleanup any remaining processes
pkill -f "daphne.*televisitBackend" 2>/dev/null
pkill -f "next.*5173" 2>/dev/null
pkill -f "cloudflared.*tirok" 2>/dev/null

echo "All services stopped"
