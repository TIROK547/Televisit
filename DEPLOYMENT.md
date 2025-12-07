# TeleVisit24 Deployment Guide with Cloudflare Tunnel

This guide will help you deploy both the frontend and backend for testing using Cloudflare Tunnel.

## Prerequisites

- ✅ PostgreSQL (running)
- ✅ Redis/Valkey (running)
- ✅ cloudflared (installed)
- Node.js and npm
- Python 3.13+ with venv

## Quick Start (Easiest Method)

### Step 1: Start the Backend

Open a terminal and run:

```bash
cd backend-django
./start-backend.sh
```

This will:
- Activate the virtual environment
- Run database migrations
- Collect static files
- Start the backend on `http://localhost:8000`

### Step 2: Start the Frontend

Open another terminal and run:

```bash
cd frontend
./start-frontend.sh
```

This will:
- Install dependencies (if needed)
- Build the Next.js app
- Start the frontend on `http://localhost:5173`

### Step 3: Expose via Cloudflare Tunnel

#### Option A: Quick Tunnel (No Account Needed)

For quick testing, use temporary tunnels:

**Terminal 3 - Frontend Tunnel:**
```bash
cloudflared tunnel --url http://localhost:5173
```

You'll get a URL like: `https://random-words.trycloudflare.com`

**Terminal 4 - Backend Tunnel:**
```bash
cloudflared tunnel --url http://localhost:8000
```

You'll get a URL like: `https://other-random-words.trycloudflare.com`

**Important:** Update your frontend environment file with the backend tunnel URL:

```bash
# In frontend/.env.local (create if it doesn't exist)
NEXT_PUBLIC_API_URL=https://your-backend-tunnel.trycloudflare.com
NEXT_PUBLIC_WS_URL=wss://your-backend-tunnel.trycloudflare.com
```

Then restart the frontend.

#### Option B: Named Tunnel (Requires Cloudflare Account)

For persistent URLs with custom domains:

1. **Login to Cloudflare:**
   ```bash
   cloudflared tunnel login
   ```

2. **Create a tunnel:**
   ```bash
   cloudflared tunnel create televisit24
   ```

   Note the Tunnel ID from the output.

3. **Configure DNS (in Cloudflare Dashboard or CLI):**
   ```bash
   # For frontend
   cloudflared tunnel route dns televisit24 app.yourdomain.com

   # For backend
   cloudflared tunnel route dns televisit24 api.yourdomain.com
   ```

4. **Update `cloudflare-tunnel-config.yml`:**
   - Replace `YOUR_TUNNEL_ID` with your tunnel ID
   - Replace `YOUR_FRONTEND_DOMAIN` with `app.yourdomain.com`
   - Replace `YOUR_BACKEND_DOMAIN` with `api.yourdomain.com`
   - Update the credentials file path

5. **Start the tunnel:**
   ```bash
   cloudflared tunnel --config cloudflare-tunnel-config.yml run televisit24
   ```

## Environment Configuration

### Backend (.env)

Located at `backend-django/.env`:

```env
DEBUG=True
SECRET_KEY=your-secret-key
ALLOWED_HOSTS=127.0.0.1,localhost,your-backend-tunnel.trycloudflare.com

DB_NAME=televisit
DB_USER=tirok547
DB_PASSWORD=ilia1385
DB_HOST=localhost
DB_PORT=5432

# Add CORS for frontend tunnel
CORS_ALLOWED_ORIGINS=https://your-frontend-tunnel.trycloudflare.com
```

### Frontend (.env.local)

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=https://your-backend-tunnel.trycloudflare.com
NEXT_PUBLIC_WS_URL=wss://your-backend-tunnel.trycloudflare.com
```

## Disabling AI Features

The AI services are in the `ai-service/` directory. Since you don't want them for now:

1. **They're already separate** - no changes needed in backend/frontend
2. **Don't start the AI services** - just ignore the `ai-service/` folder
3. The backend works independently without the AI features

## Testing the Deployment

1. Open your frontend tunnel URL in a browser
2. Try to register/login
3. The frontend should communicate with the backend through the tunnels
4. Check WebSocket connections work for chat

## Troubleshooting

### Backend won't start
```bash
# Check if port 8000 is already in use
lsof -i :8000

# Check database connection
cd backend-django/televisitBackend
source ../.venv/bin/activate
python manage.py check
```

### Frontend won't start
```bash
# Clear build cache
cd frontend
rm -rf .next
npm run build
```

### Tunnel connection issues
```bash
# Check if services are running locally first
curl http://localhost:8000
curl http://localhost:5173
```

### CORS errors
Make sure `CORS_ALLOWED_ORIGINS` in backend `.env` includes your frontend tunnel URL.

## Production Considerations

For actual production deployment:

1. Set `DEBUG=False` in backend `.env`
2. Use proper `SECRET_KEY`
3. Configure SSL certificates
4. Set up proper domain names
5. Use environment-specific settings
6. Enable database backups
7. Set up monitoring

## Helper Script

Run the deployment helper:

```bash
./deploy.sh
```

This will show you all the commands and check your prerequisites.
