# TeleVisit24 AI Services

AI microservices for intelligent appointment booking and emergency detection.

## Overview

This directory contains two independent AI services that power the AI-assisted booking features:

| Service | Port | Purpose | Technology |
|---------|------|---------|------------|
| **disease_ai** | 8001 | Disease prediction from symptoms | PyTorch, FastAPI |
| **is_emergency_ai** | 8002 | Emergency situation detection | Transformers, FastAPI |

## Architecture

```
┌──────────────┐
│   Frontend   │
│  (Next.js)   │
└──────┬───────┘
       │
       ↓
┌──────────────────────────────────────┐
│     Django Backend (Port 8000)       │
│  ┌────────────────────────────────┐  │
│  │  Appointments Serializer        │  │
│  │  - AI-assisted booking logic    │  │
│  │  - Field mapping                │  │
│  └──────┬──────────────────┬───────┘  │
└─────────┼──────────────────┼──────────┘
          │                  │
          ↓                  ↓
    ┌─────────────┐    ┌─────────────────┐
    │ Disease AI  │    │  Emergency AI   │
    │  Port 8001  │    │    Port 8002    │
    │             │    │                 │
    │ • Symptom   │    │ • Natural       │
    │   search    │    │   language      │
    │ • Disease   │    │   input         │
    │   prediction│    │ • Binary        │
    │ • Specialty │    │   classification│
    │   mapping   │    │                 │
    └─────────────┘    └─────────────────┘
```

## Services

### 1. Disease Prediction AI (disease_ai)

**Purpose:** Predict diseases and recommend medical specialties based on symptoms

**Endpoints:**
- `GET /` - Health check
- `POST /search-symptoms` - Autocomplete symptom search
- `POST /predict` - Predict top 3 diseases with specialty recommendations

**Key Features:**
- 130+ symptoms database
- 41 disease classifications
- 19 medical specialty mappings
- Critical disease flagging
- Confidence scores

[Full Documentation →](disease_ai/README.md)

### 2. Emergency Detection AI (is_emergency_ai)

**Purpose:** Detect medical emergencies from free-text symptom descriptions

**Endpoints:**
- `GET /` - Health check
- `POST /predict` - Classify as emergency or non-emergency

**Key Features:**
- Natural language processing
- Binary classification (emergency/non-emergency)
- Confidence scoring
- FAST stroke detection
- Severe symptom recognition

[Full Documentation →](is_emergency_ai/README.md)

## Quick Start

### Prerequisites

- Python 3.13+
- PyTorch
- Transformers
- FastAPI
- uvicorn

### Start All Services

```bash
# Terminal 1: Disease AI
cd ai-service/disease_ai
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8001

# Terminal 2: Emergency AI
cd ai-service/is_emergency_ai
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8002
```

### Verify Services

```bash
# Check Disease AI
curl http://localhost:8001/

# Check Emergency AI
curl http://localhost:8002/
```

## Integration with Django Backend

### Configuration

Add to `backend-django/televisitBackend/.env`:

```env
AI_DISEASE_SERVICE_URL=http://localhost:8001
AI_EMERGENCY_SERVICE_URL=http://localhost:8002
```

### Backend Integration Points

1. **AI Field Mapping** - `appointments/ai_field_mapping.py`
   - Maps disease predictions to database categories
   - Converts AI indices to medical specialty slugs

2. **Appointment Serializers** - `appointments/serializers.py`
   - `check_emergency_with_ai()` - Calls emergency detection service
   - Emergency booking logic with AI classification

3. **Settings** - `televisitBackend/settings.py`
   - `AI_DISEASE_SERVICE_URL` configuration
   - `AI_EMERGENCY_SERVICE_URL` configuration

## Data

### Dataset Location

Large datasets are stored in `ai-service/data/` (gitignored):

- `data/Disease and symptoms dataset.csv` (182MB)

**Note:** Dataset files are excluded from git. Use git-lfs or external storage for sharing.

### Model Files

Each service contains its own model files:

**disease_ai:**
- `disease_model_best.pth` - PyTorch model weights
- `label_encoder.pkl` - Disease label encoder
- `symptoms_list.json` - Symptom database
- `disease_field_mapping.json` - Disease-to-field mapping
- `critical_diseases.json` - Critical conditions list

**is_emergency_ai:**
- Transformer model files (auto-downloaded on first run)

## Development

### Virtual Environments

Each service has its own virtual environment:

```
ai-service/
├── disease_ai/.venv/          (6.9 GB - PyTorch, scikit-learn)
└── is_emergency_ai/.venv/     (7.2 GB - Transformers, PyTorch)
```

**Note:** Virtual environments are gitignored. Run setup scripts to recreate.

### Testing Services

**Disease AI:**
```bash
# Search symptoms
curl -X POST http://localhost:8001/search-symptoms \
  -H "Content-Type: application/json" \
  -d '{"query": "head", "limit": 5}'

# Predict disease
curl -X POST http://localhost:8001/predict \
  -H "Content-Type: application/json" \
  -d '{"symptoms": ["headache", "fever", "fatigue"]}'
```

**Emergency AI:**
```bash
# Detect emergency
curl -X POST http://localhost:8002/predict \
  -H "Content-Type: application/json" \
  -d '{"symptoms": "severe chest pain and shortness of breath"}'
```

## Production Deployment

### Resource Requirements

- **CPU:** 2+ cores recommended
- **RAM:**
  - Disease AI: 2GB minimum
  - Emergency AI: 4GB minimum (transformer models)
- **Storage:** ~15GB for virtual environments + models
- **GPU:** Optional (significantly faster inference)

### Docker Deployment (Optional)

Create Dockerfiles for each service:

```dockerfile
FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
```

### Process Management

Use systemd or supervisord to manage services:

```ini
[program:disease_ai]
directory=/path/to/ai-service/disease_ai
command=/path/to/.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001
autostart=true
autorestart=true

[program:emergency_ai]
directory=/path/to/ai-service/is_emergency_ai
command=/path/to/.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8002
autostart=true
autorestart=true
```

## Troubleshooting

### Service Not Starting

1. Check virtual environment is activated
2. Verify all dependencies installed: `pip list`
3. Check port availability: `lsof -i :8001` or `lsof -i :8002`
4. Review service logs

### Model Loading Errors

1. Verify model files exist in service directory
2. Check file permissions
3. Ensure sufficient memory available
4. For transformers: verify internet connection for first download

### Integration Issues

1. Verify services are running: `curl http://localhost:800X/`
2. Check Django settings have correct URLs
3. Verify CORS configuration allows Django origin
4. Check firewall rules if services on different machines

### Low Accuracy

1. Disease AI: Ensure symptoms are from the supported list
2. Emergency AI: Use descriptive symptom text (not just keywords)
3. Both: Check model files are not corrupted

## Notes

- AI predictions are for assistance only, not medical diagnosis
- Services can run independently of each other
- Backend gracefully degrades if AI services unavailable
- Models are pre-trained and ready to use
- No GPU required but recommended for production

## Documentation

- [Disease AI Documentation](disease_ai/README.md)
- [Emergency AI Documentation](is_emergency_ai/README.md)
- [AI Integration Summary](../docs/ai-integration.md)
- [AI Testing Report](../docs/ai-testing.md)
