# TeleVisit24 - Telemedicine Platform

A modern telemedicine platform built with Django (backend) and Next.js (frontend), deployed using Cloudflare Tunnel.

## Project Structure

```
TeleVisit24/
├── backend-django/          # Django REST API
│   ├── .venv/              # Python virtual environment
│   ├── televisitBackend/   # Django project
│   │   ├── .env           # Backend configuration (ACTIVE)
│   │   ├── .env.example   # Template
│   │   ├── users/         # User management app
│   │   ├── doctors/       # Doctor profiles app
│   │   ├── appointments/  # Appointments app
│   │   └── chat/          # Real-time chat app
│   └── start-backend.sh   # Backend startup script
│
├── frontend/               # Next.js frontend
│   ├── .env.local         # Frontend configuration (ACTIVE)
│   ├── .env.example       # Template
│   ├── src/
│   │   ├── pages/         # Next.js pages
│   │   ├── components/    # React components
│   │   └── services/      # API services
│   └── start-frontend.sh  # Frontend startup script
│
├── ai-service/            # AI services (optional, not deployed)
│
├── logs/                  # Application logs
│   ├── backend.log
│   ├── frontend.log
│   └── tunnel.log
│
├── cloudflare-tunnel-config.yml  # Tunnel configuration
├── start-all.sh          # Start all services
├── stop-all.sh           # Stop all services
├── deploy.sh             # Deployment helper
├── DEPLOYMENT_CHECKLIST.md  # Deployment checklist
└── DEPLOYMENT.md         # Detailed deployment guide
```

## Quick Start

### Prerequisites

- PostgreSQL (running)
- Redis/Valkey (running)
- Node.js 18+
- Python 3.13+
- Cloudflared (installed)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd TeleVisit24
   ```

2. **Set up backend**
   ```bash
   cd backend-django
   python -m venv .venv
   source .venv/bin/activate
   pip install -r televisitBackend/requerments.txt

   # Copy and configure environment
   cd televisitBackend
   cp .env.example .env
   # Edit .env with your configuration

   # Run migrations
   python manage.py migrate

   # Create superuser
   python manage.py createsuperuser
   ```

3. **Set up frontend**
   ```bash
   cd ../../frontend
   npm install

   # Copy and configure environment
   cp .env.example .env.local
   # Edit .env.local with your backend URL
   ```

4. **Start all services**
   ```bash
   cd ..
   ./start-all.sh
   ```

## Deployment

### Current Production URLs

- **Frontend:** https://televisit24.tirok.ir
- **Backend API:** https://televisit24api.tirok.ir
- **Admin Panel:** https://televisit24api.tirok.ir/admin

### One-Command Deployment

```bash
# Start everything (backend, frontend, tunnel)
./start-all.sh

# Stop everything
./stop-all.sh
```

### Manual Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions.

### Pre-Deployment Checklist

See [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) for complete checklist.

## Configuration

### Backend Environment Variables

Located at: `backend-django/televisitBackend/.env`

```env
# Django
DEBUG=True
SECRET_KEY=your-secret-key
ALLOWED_HOSTS=127.0.0.1,localhost,your-domain.com

# Database
DB_NAME=televisit
DB_USER=your-user
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432

# CORS
CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com

# Redis
REDIS_URL=redis://localhost:6379/0
```

### Frontend Environment Variables

Located at: `frontend/.env.local`

```env
NEXT_PUBLIC_API_BASE_URL=https://your-backend-domain.com/api/v1
NEXT_PUBLIC_WS_BASE_URL=wss://your-backend-domain.com
```

## Technology Stack

### Backend
- **Framework:** Django 4.2.7
- **API:** Django REST Framework 3.14.0
- **Authentication:** JWT (djangorestframework-simplejwt)
- **WebSocket:** Django Channels 4.0.0
- **Database:** PostgreSQL
- **Cache:** Redis/Valkey
- **ASGI Server:** Daphne

### Frontend
- **Framework:** Next.js 14.2.0
- **UI Library:** React 18.3.1
- **Styling:** Tailwind CSS
- **State Management:** TanStack Query
- **HTTP Client:** Axios
- **i18n:** react-i18next

### Infrastructure
- **Tunnel:** Cloudflare Tunnel
- **Database:** PostgreSQL
- **Cache:** Valkey (Redis fork)

## Development

### Running Services Individually

**Backend:**
```bash
cd backend-django
./start-backend.sh
```

**Frontend:**
```bash
cd frontend
npm run dev
```

**Cloudflare Tunnel:**
```bash
cloudflared tunnel --config cloudflare-tunnel-config.yml run tirok
```

### Viewing Logs

```bash
# Backend logs
tail -f logs/backend.log

# Frontend logs
tail -f logs/frontend.log

# Tunnel logs
tail -f logs/tunnel.log
```

### Database Migrations

```bash
cd backend-django/televisitBackend
source ../.venv/bin/activate

# Create migration
python manage.py makemigrations

# Apply migrations
python manage.py migrate

# Show migration status
python manage.py showmigrations
```

## API Documentation

Once the backend is running, API documentation is available at:

- **Swagger UI:** https://televisit24api.tirok.ir/api/schema/swagger-ui/
- **ReDoc:** https://televisit24api.tirok.ir/api/schema/redoc/

## Features

- ✅ User registration and authentication
- ✅ Doctor profiles and management
- ✅ Appointment scheduling
- ✅ Real-time chat (WebSocket)
- ✅ File uploads (images, documents)
- ✅ Admin panel
- ✅ Multi-language support (i18n)
- ❌ AI features (disabled for current deployment)

## Production Hardening

Before going live in production:

1. **Security**
   - [ ] Set `DEBUG=False`
   - [ ] Change `SECRET_KEY` to a strong random value
   - [ ] Enable HTTPS-only cookies
   - [ ] Set up rate limiting
   - [ ] Configure CSP headers

2. **Performance**
   - [ ] Enable Redis caching
   - [ ] Configure CDN for static files
   - [ ] Optimize database queries
   - [ ] Set up connection pooling

3. **Monitoring**
   - [ ] Set up error tracking (Sentry)
   - [ ] Configure log aggregation
   - [ ] Enable uptime monitoring
   - [ ] Set up performance monitoring

4. **Backup**
   - [ ] Automated database backups
   - [ ] Media files backup
   - [ ] Test restoration procedures

## Troubleshooting

### Common Issues

**Error 1033 (Cloudflare Tunnel)**
- Check tunnel is running: `cloudflared tunnel list`
- Verify DNS configuration points to correct tunnel
- Restart tunnel: `pkill cloudflared && cloudflared tunnel --config cloudflare-tunnel-config.yml run tirok`

**DisallowedHost Error**
- Add domain to `ALLOWED_HOSTS` in backend `.env`
- Restart backend

**Database Connection Error**
- Check PostgreSQL is running: `systemctl status postgresql`
- Verify credentials in `.env`
- Test connection: `psql -U tirok547 -d televisit`

**Redis Connection Error**
- Check Redis/Valkey is running: `systemctl status valkey`
- Start if needed: `sudo systemctl start valkey`

### Getting Help

1. Check logs in `logs/` directory
2. Review [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
3. See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions

## License

[Add your license here]

## Contributors

[Add contributors here]
