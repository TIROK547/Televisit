# Disease Prediction AI

AI-powered disease prediction service based on symptoms. This service replaces the legacy triage_ai system.

## Overview

- **Port:** 8001
- **Technology:** PyTorch, FastAPI
- **Purpose:** Predict diseases from user-selected symptoms and recommend medical specialties

## Features

- 🔍 **Symptom Search** - Autocomplete symptom search from 130+ symptoms
- 🏥 **Disease Prediction** - Predict top 3 diseases with confidence scores
- 📋 **Specialty Mapping** - Map diseases to 19 medical specialties
- ⚠️ **Critical Disease Detection** - Flag critical/emergency conditions
- 🎯 **High Accuracy** - Neural network trained on comprehensive dataset

## Model Architecture

- **Type:** Deep Neural Network (PyTorch)
- **Layers:** 4-layer fully connected network with batch normalization and dropout
- **Input:** 130+ symptom features (binary vector)
- **Output:** Disease probabilities across 41 disease classes
- **Training:** Custom dataset with 270,000+ data points

## API Endpoints

### Health Check
```bash
GET http://localhost:8001/
```

### Search Symptoms
```bash
POST http://localhost:8001/search-symptoms
Content-Type: application/json

{
  "query": "head",
  "limit": 5
}
```

**Response:**
```json
{
  "symptoms": [
    "headache",
    "head injury",
    "heavy headedness"
  ]
}
```

### Predict Disease
```bash
POST http://localhost:8001/predict
Content-Type: application/json

{
  "symptoms": ["headache", "fever", "fatigue"]
}
```

**Response:**
```json
{
  "top_predictions": [
    {
      "disease": "Common Cold",
      "confidence": 0.856,
      "field_slug": "general-medicine",
      "field_name": "General Medicine",
      "field_confidence": 85,
      "is_critical": false
    },
    ...
  ],
  "symptoms_analyzed": ["headache", "fever", "fatigue"]
}
```

## Setup

### Prerequisites
- Python 3.13+
- PyTorch
- FastAPI

### Installation

1. **Create virtual environment**
   ```bash
   cd ai-service/disease_ai
   python -m venv .venv
   source .venv/bin/activate  # Linux/Mac
   # .venv\Scripts\activate  # Windows
   ```

2. **Install dependencies**
   ```bash
   pip install torch fastapi uvicorn pydantic numpy
   ```

3. **Verify model files exist**
   ```bash
   ls -la
   # Should see:
   # - disease_model_best.pth
   # - label_encoder.pkl
   # - symptoms_list.json
   # - disease_field_mapping.json
   # - critical_diseases.json
   # - model_info.json
   ```

### Running the Service

```bash
# Development
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload

# Production
uvicorn app.main:app --host 0.0.0.0 --port 8001
```

## Integration

This service integrates with the Django backend via:
- **Settings:** `AI_DISEASE_SERVICE_URL` (default: `http://localhost:8001`)
- **Mapping:** `appointments/ai_field_mapping.py` maps AI predictions to database categories

## Medical Specialties Supported

The model can predict and recommend 19 medical specialties:

1. Allergy & Immunology
2. Cardiology
3. Dermatology
4. Endocrinology
5. ENT (Otolaryngology)
6. Gastroenterology
7. Gynecology
8. Hematology
9. Infectious Diseases
10. Nephrology
11. Neurology
12. Oncology
13. Ophthalmology
14. Orthopedics
15. Pediatrics
16. Psychiatry
17. Pulmonology
18. Rheumatology
19. Urology

## Performance

- **Inference Time:** <100ms per prediction
- **Model Size:** ~2MB
- **GPU Support:** Optional (falls back to CPU)

## Files

- `app/main.py` - FastAPI application
- `disease_model_best.pth` - Trained PyTorch model weights
- `label_encoder.pkl` - Disease label encoder
- `symptoms_list.json` - List of all symptoms
- `disease_field_mapping.json` - Disease to specialty mapping
- `critical_diseases.json` - List of critical conditions
- `model_info.json` - Model architecture metadata
- `training.log` - Training history

## Notes

- Service must be running for AI-assisted booking feature to work
- Model predictions are for assistance only, not medical diagnosis
- Critical disease detection flags urgent cases for priority handling
