# TeleVisit24 Deployment Checklist

## Pre-Deployment Checklist

### 1. Environment Configuration ✓
- [x] Backend `.env` file properly configured at `backend-django/televisitBackend/.env`
- [x] Frontend `.env.local` file configured with production URLs
- [x] Removed duplicate/unused `.env` files
- [x] `.env.example` files created for both frontend and backend

### 2. Database Setup ✓
- [x] PostgreSQL service running
- [x] Database `televisit` created
- [x] All migrations applied
- [x] Database credentials configured in `.env`

### 3. Redis/Cache ✓
- [x] Redis/Valkey service running
- [x] Redis URL configured in backend `.env`

### 4. Cloudflare Tunnel Configuration ✓
- [x] Tunnel "tirok" created (ID: 86ec30a2-5954-4a97-a227-182f1be3156e)
- [x] DNS routes configured:
  - Frontend: televisit24.tirok.ir
  - Backend: televisit24api.tirok.ir
- [x] Tunnel config file created and verified

### 5. CORS & Security ✓
- [x] ALLOWED_HOSTS includes production domains
- [x] CORS_ALLOWED_ORIGINS configured for frontend domain
- [x] SECRET_KEY set (change for production!)

## Deployment Day Checklist

### Before Deployment

- [ ] **Backup Database**
  ```bash
  pg_dump -U tirok547 televisit > backup_$(date +%Y%m%d_%H%M%S).sql
  ```

- [ ] **Test Local Services**
  ```bash
  # Backend
  curl http://localhost:8000/admin

  # Frontend
  curl http://localhost:5173
  ```

- [ ] **Verify Environment Files**
  ```bash
  # Check backend .env
  cat backend-django/televisitBackend/.env

  # Check frontend .env.local
  cat frontend/.env.local
  ```

### Deployment Steps

1. **Stop all running services**
   ```bash
   ./stop-all.sh
   ```

2. **Pull latest code (if using git)**
   ```bash
   git pull origin main
   ```

3. **Update dependencies**
   ```bash
   # Backend
   cd backend-django
   source .venv/bin/activate
   pip install -r televisitBackend/requerments.txt

   # Frontend
   cd ../frontend
   npm install
   ```

4. **Run migrations**
   ```bash
   cd ../backend-django/televisitBackend
   source ../.venv/bin/activate
   python manage.py migrate
   ```

5. **Collect static files**
   ```bash
   python manage.py collectstatic --noinput
   ```

6. **Create superuser (if needed)**
   ```bash
   python manage.py createsuperuser
   ```

7. **Start all services**
   ```bash
   cd ../..
   ./start-all.sh
   ```

8. **Verify deployment**
   - [ ] Frontend accessible at https://televisit24.tirok.ir
   - [ ] Backend API accessible at https://televisit24api.tirok.ir
   - [ ] Admin panel accessible at https://televisit24api.tirok.ir/admin
   - [ ] WebSocket connections working

### Post-Deployment

- [ ] **Test critical features**
  - [ ] User registration
  - [ ] User login
  - [ ] Chat functionality
  - [ ] File uploads
  - [ ] Video calls (if implemented)

- [ ] **Monitor logs**
  ```bash
  tail -f logs/backend.log
  tail -f logs/frontend.log
  tail -f logs/tunnel.log
  ```

- [ ] **Check error rates**
  - Monitor Django logs for errors
  - Check browser console for frontend errors

## Production Hardening (Before Going Live)

### Security

- [ ] Change `SECRET_KEY` to a strong random value
- [ ] Set `DEBUG=False` in production
- [ ] Enable HTTPS-only cookies (SESSION_COOKIE_SECURE, CSRF_COOKIE_SECURE)
- [ ] Configure proper allowed hosts
- [ ] Set up rate limiting
- [ ] Enable security headers (already configured in settings.py when DEBUG=False)

### Performance

- [ ] Enable caching (Redis)
- [ ] Configure CDN for static files
- [ ] Optimize database queries
- [ ] Set up database connection pooling

### Monitoring

- [ ] Set up error tracking (Sentry is already in requirements)
- [ ] Configure log aggregation
- [ ] Set up uptime monitoring
- [ ] Enable performance monitoring

### Backup & Recovery

- [ ] Set up automated database backups
- [ ] Test backup restoration
- [ ] Document recovery procedures
- [ ] Set up media files backup

## File Structure (Cleaned Up)

```
TeleVisit24/
├── backend-django/
│   ├── .env.unused              # OLD - ignored
│   ├── .venv/                   # Python virtual environment
│   ├── start-backend.sh         # Backend startup script
│   └── televisitBackend/
│       ├── .env                 # ACTIVE backend configuration
│       ├── .env.example         # Template for .env
│       ├── manage.py
│       └── ...
├── frontend/
│   ├── .env.local              # ACTIVE frontend configuration
│   ├── .env.example            # Template for .env.local
│   ├── start-frontend.sh       # Frontend startup script
│   └── ...
├── logs/                       # Application logs
│   ├── backend.log
│   ├── frontend.log
│   └── tunnel.log
├── cloudflare-tunnel-config.yml  # Tunnel configuration
├── start-all.sh               # Start all services
├── stop-all.sh                # Stop all services
├── deploy.sh                  # Deployment helper
└── DEPLOYMENT_CHECKLIST.md    # This file
```

## Troubleshooting

### Backend won't start
```bash
# Check logs
cat logs/backend.log

# Test manually
cd backend-django/televisitBackend
source ../.venv/bin/activate
python manage.py runserver 8000
```

### Frontend won't start
```bash
# Check logs
cat logs/frontend.log

# Test manually
cd frontend
npm run dev
```

### Tunnel errors
```bash
# Check tunnel status
cloudflared tunnel list

# Check tunnel logs
cat logs/tunnel.log

# Restart tunnel
pkill cloudflared
cloudflared tunnel --config cloudflare-tunnel-config.yml run tirok
```

### Database connection errors
```bash
# Check PostgreSQL status
systemctl status postgresql

# Test connection
psql -U tirok547 -d televisit -c "SELECT 1;"
```

## Quick Commands

```bash
# Start everything
./start-all.sh

# Stop everything
./stop-all.sh

# View logs
tail -f logs/backend.log
tail -f logs/frontend.log
tail -f logs/tunnel.log

# Restart backend only
pkill daphne
cd backend-django && ./start-backend.sh

# Restart frontend only
pkill -f "next.*5173"
cd frontend && ./start-frontend.sh

# Restart tunnel only
pkill cloudflared
cloudflared tunnel --config cloudflare-tunnel-config.yml run tirok
```

## Support Contacts

- Backend issues: Check Django logs
- Frontend issues: Check browser console + frontend logs
- Tunnel issues: Check Cloudflare dashboard + tunnel logs
- Database issues: Check PostgreSQL logs
