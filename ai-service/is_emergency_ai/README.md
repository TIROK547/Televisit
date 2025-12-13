# Emergency Detection AI

Transformer-based AI service for detecting medical emergencies from symptom descriptions.

## Overview

- **Port:** 8002
- **Technology:** Transformers, FastAPI
- **Purpose:** Classify symptom descriptions as emergency or non-emergency

## Features

- 🚨 **Emergency Detection** - Binary classification (emergency vs non-emergency)
- 📝 **Natural Language Input** - Accepts free-text symptom descriptions
- 🎯 **High Accuracy** - Transformer-based model for accurate predictions
- ⚡ **Fast Response** - Real-time predictions (<500ms)

## Model Architecture

- **Type:** Transformer-based classifier
- **Framework:** Hugging Face Transformers
- **Input:** Natural language symptom descriptions
- **Output:** Emergency probability with confidence score

## API Endpoints

### Health Check
```bash
GET http://localhost:8002/
```

### Predict Emergency
```bash
POST http://localhost:8002/predict
Content-Type: application/json

{
  "symptoms": "severe chest pain, shortness of breath, sweating"
}
```

**Response:**
```json
{
  "input": "severe chest pain, shortness of breath, sweating",
  "is_emergency": true,
  "accuracy": 0.94,
  "confidence": 0.94
}
```

## Setup

### Prerequisites
- Python 3.13+
- Transformers
- PyTorch
- FastAPI

### Installation

1. **Create virtual environment**
   ```bash
   cd ai-service/is_emergency_ai
   python -m venv .venv
   source .venv/bin/activate  # Linux/Mac
   # .venv\Scripts\activate  # Windows
   ```

2. **Install dependencies**
   ```bash
   pip install transformers torch fastapi uvicorn pydantic
   ```

### Running the Service

```bash
# Development
uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload

# Production
uvicorn app.main:app --host 0.0.0.0 --port 8002
```

## Integration

This service integrates with the Django backend via:
- **Settings:** `AI_EMERGENCY_SERVICE_URL` (default: `http://localhost:8002`)
- **Serializer:** `appointments/serializers.py` - `check_emergency_with_ai()` method

### Usage in Django

```python
from django.conf import settings
import requests

def check_if_emergency(symptoms_text):
    response = requests.post(
        f"{settings.AI_EMERGENCY_SERVICE_URL}/predict",
        json={'symptoms': symptoms_text},
        timeout=10
    )
    if response.status_code == 200:
        result = response.json()
        return result['is_emergency'], result['accuracy']
    return False, 0.0
```

## Emergency Criteria

The model is trained to detect emergencies based on:

### High Priority Symptoms
- Severe chest pain
- Difficulty breathing
- Loss of consciousness
- Severe bleeding
- Head trauma
- Stroke symptoms (FAST)
- Severe allergic reactions
- Seizures
- Severe burns

### Non-Emergency Symptoms
- Mild headache
- Common cold symptoms
- Minor cuts/bruises
- Mild fever
- Fatigue
- General checkups

## Performance

- **Response Time:** <500ms per prediction
- **Model Size:** ~400MB (includes transformer weights)
- **GPU Support:** Optional (recommended for production)

## Files

- `app/main.py` - FastAPI application
- `app/predict.py` - Prediction logic
- `app/__init__.py` - Module initialization

## CORS Configuration

The service has CORS enabled for all origins in development. Update for production:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://yourdomain.com"],  # Restrict in production
    allow_credentials=True,
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)
```

## Notes

- Service must be running for emergency booking feature to work
- Model predictions are for triage assistance only, not medical diagnosis
- In case of service failure, backend defaults to non-emergency (safe fallback)
- Emergency bookings automatically lock 2 appointment slots
