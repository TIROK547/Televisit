#!/bin/bash

# TeleVisit24 Deployment Script with Cloudflare Tunnel
# This script helps you deploy both frontend and backend with Cloudflare Tunnel

set -e

echo "================================================"
echo "  TeleVisit24 Deployment Setup"
echo "================================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored messages
print_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
print_info "Checking prerequisites..."

# Check if cloudflared is installed
if ! command -v cloudflared &> /dev/null; then
    print_error "cloudflared is not installed!"
    echo "Install it from: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/"
    exit 1
fi

# Check PostgreSQL
if ! systemctl is-active --quiet postgresql; then
    print_warn "PostgreSQL is not running. Starting it..."
    sudo systemctl start postgresql
fi

# Check Redis/Valkey
if ! systemctl is-active --quiet redis && ! systemctl is-active --quiet valkey; then
    print_warn "Redis/Valkey is not running. Starting it..."
    sudo systemctl start redis 2>/dev/null || sudo systemctl start valkey 2>/dev/null || print_warn "Could not start Redis/Valkey"
fi

echo ""
print_info "All prerequisites are met!"
echo ""

# Instructions
echo "================================================"
echo "  Quick Start Guide"
echo "================================================"
echo ""
echo "1. Start the Backend (in a new terminal):"
echo "   cd backend-django"
echo "   ./start-backend.sh"
echo ""
echo "2. Start the Frontend (in another terminal):"
echo "   cd frontend"
echo "   ./start-frontend.sh"
echo ""
echo "3. Create a Cloudflare Tunnel:"
echo "   cloudflared tunnel login"
echo "   cloudflared tunnel create televisit24"
echo ""
echo "4. Start the tunnel (quick test with automatic URLs):"
echo "   cloudflared tunnel --url http://localhost:5173"
echo ""
echo "   For production setup with custom domains:"
echo "   - Update cloudflare-tunnel-config.yml with your tunnel ID and domains"
echo "   - Run: cloudflared tunnel route dns televisit24 your-domain.com"
echo "   - Run: cloudflared tunnel --config cloudflare-tunnel-config.yml run televisit24"
echo ""
echo "================================================"
echo "  Alternative: Quick Tunnel (No Login Required)"
echo "================================================"
echo ""
echo "For quick testing without Cloudflare account setup:"
echo ""
echo "Frontend:"
echo "  cloudflared tunnel --url http://localhost:5173"
echo ""
echo "Backend (in separate terminal):"
echo "  cloudflared tunnel --url http://localhost:8000"
echo ""
echo "Note: You'll get temporary URLs like https://random-name.trycloudflare.com"
echo "Update your frontend .env to point to the backend tunnel URL"
echo ""
echo "================================================"
