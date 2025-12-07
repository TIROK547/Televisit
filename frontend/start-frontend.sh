#!/bin/bash

# TeleVisit24 Frontend Startup Script
# This script starts the Next.js frontend in production mode

set -e

cd "$(dirname "$0")"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Build the Next.js app
echo "Building Next.js application..."
npm run build

# Start the production server
echo "Starting frontend server on port 5173..."
npm run start
