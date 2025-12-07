#!/bin/bash

# TeleVisit24 - Start All Services
# This script starts backend, frontend, and cloudflare tunnel in the background

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo "================================================"
echo "  TeleVisit24 - Starting All Services"
echo "================================================"
echo ""

# Function to check if port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 0
    else
        return 1
    fi
}

# Check prerequisites
echo -e "${YELLOW}[1/6]${NC} Checking prerequisites..."

# Check PostgreSQL
if ! systemctl is-active --quiet postgresql; then
    echo -e "${RED}ERROR:${NC} PostgreSQL is not running"
    echo "Start it with: sudo systemctl start postgresql"
    exit 1
fi

# Check Redis/Valkey
if ! systemctl is-active --quiet redis && ! systemctl is-active --quiet valkey; then
    echo -e "${YELLOW}WARNING:${NC} Redis/Valkey is not running"
    echo "Attempting to start..."
    sudo systemctl start redis 2>/dev/null || sudo systemctl start valkey 2>/dev/null || {
        echo -e "${RED}ERROR:${NC} Could not start Redis/Valkey"
        exit 1
    }
fi

echo -e "${GREEN}✓${NC} Prerequisites OK"
echo ""

# Start Backend
echo -e "${YELLOW}[2/6]${NC} Starting Backend..."
if check_port 8000; then
    echo -e "${YELLOW}WARNING:${NC} Port 8000 already in use, skipping backend start"
else
    cd backend-django
    nohup ./start-backend.sh > ../logs/backend.log 2>&1 &
    echo $! > ../logs/backend.pid
    cd ..
    sleep 3
    if check_port 8000; then
        echo -e "${GREEN}✓${NC} Backend started on port 8000"
    else
        echo -e "${RED}ERROR:${NC} Backend failed to start. Check logs/backend.log"
        exit 1
    fi
fi
echo ""

# Start Frontend
echo -e "${YELLOW}[3/6]${NC} Starting Frontend..."
if check_port 5173; then
    echo -e "${YELLOW}WARNING:${NC} Port 5173 already in use, skipping frontend start"
else
    cd frontend
    nohup ./start-frontend.sh > ../logs/frontend.log 2>&1 &
    echo $! > ../logs/frontend.pid
    cd ..
    sleep 5
    if check_port 5173; then
        echo -e "${GREEN}✓${NC} Frontend started on port 5173"
    else
        echo -e "${RED}ERROR:${NC} Frontend failed to start. Check logs/frontend.log"
        exit 1
    fi
fi
echo ""

# Start Cloudflare Tunnel
echo -e "${YELLOW}[4/6]${NC} Starting Cloudflare Tunnel..."
if pgrep -f "cloudflared.*tirok" > /dev/null; then
    echo -e "${YELLOW}WARNING:${NC} Cloudflare tunnel already running"
else
    nohup cloudflared tunnel --config cloudflare-tunnel-config.yml run tirok > logs/tunnel.log 2>&1 &
    echo $! > logs/tunnel.pid
    sleep 3
    if pgrep -f "cloudflared.*tirok" > /dev/null; then
        echo -e "${GREEN}✓${NC} Cloudflare tunnel started"
    else
        echo -e "${RED}ERROR:${NC} Tunnel failed to start. Check logs/tunnel.log"
        exit 1
    fi
fi
echo ""

echo "================================================"
echo -e "${GREEN}  All Services Started Successfully!${NC}"
echo "================================================"
echo ""
echo "Service URLs:"
echo "  Frontend:    https://televisit24.tirok.ir"
echo "  Backend API: https://televisit24api.tirok.ir"
echo "  Admin Panel: https://televisit24api.tirok.ir/admin"
echo ""
echo "Logs:"
echo "  Backend:  tail -f logs/backend.log"
echo "  Frontend: tail -f logs/frontend.log"
echo "  Tunnel:   tail -f logs/tunnel.log"
echo ""
echo "To stop all services: ./stop-all.sh"
echo "================================================"
