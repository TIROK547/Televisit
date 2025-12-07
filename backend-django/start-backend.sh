#!/bin/bash

# TeleVisit24 Backend Startup Script
# This script starts the Django backend with Daphne (ASGI server)

set -e

cd "$(dirname "$0")/televisitBackend"

# Activate virtual environment
source ../.venv/bin/activate

# Check if database exists, if not create it
echo "Checking database connection..."
python manage.py migrate --check || {
    echo "Running migrations..."
    python manage.py migrate
}

# Collect static files
echo "Collecting static files..."
python manage.py collectstatic --noinput

# Start the ASGI server with Daphne (for WebSocket support)
echo "Starting backend server on port 8000..."
daphne -b 127.0.0.1 -p 8000 televisitBackend.asgi:application
