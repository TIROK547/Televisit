"""
FastAPI Disease Prediction Service
Replaces the old triage AI service
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import torch
import torch.nn as nn
import json
import pickle
import numpy as np
from pathlib import Path

app = FastAPI(title="Disease Prediction AI", version="2.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for model and data
model = None
label_encoder = None
symptoms_list = None
disease_field_mapping = None
critical_diseases_set = None
device = None


class DiseaseClassifier(nn.Module):
    """Neural Network Architecture (must match training)"""

    def __init__(self, input_size, hidden_size1, hidden_size2, num_classes, dropout=0.3):
        super(DiseaseClassifier, self).__init__()

        self.fc1 = nn.Linear(input_size, hidden_size1)
        self.bn1 = nn.BatchNorm1d(hidden_size1)
        self.relu1 = nn.ReLU()
        self.dropout1 = nn.Dropout(dropout)

        self.fc2 = nn.Linear(hidden_size1, hidden_size2)
        self.bn2 = nn.BatchNorm1d(hidden_size2)
        self.relu2 = nn.ReLU()
        self.dropout2 = nn.Dropout(dropout)

        self.fc3 = nn.Linear(hidden_size2, hidden_size2 // 2)
        self.bn3 = nn.BatchNorm1d(hidden_size2 // 2)
        self.relu3 = nn.ReLU()
        self.dropout3 = nn.Dropout(dropout)

        self.fc4 = nn.Linear(hidden_size2 // 2, num_classes)

    def forward(self, x):
        x = self.fc1(x)
        x = self.bn1(x)
        x = self.relu1(x)
        x = self.dropout1(x)

        x = self.fc2(x)
        x = self.bn2(x)
        x = self.relu2(x)
        x = self.dropout2(x)

        x = self.fc3(x)
        x = self.bn3(x)
        x = self.relu3(x)
        x = self.dropout3(x)

        x = self.fc4(x)
        return x


def load_model_and_data():
    """Load trained model and supporting data"""
    global model, label_encoder, symptoms_list, disease_field_mapping, critical_diseases_set, device

    print("🚀 Loading Disease Prediction AI...")

    # Set device
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"   Device: {device}")

    # Load model info
    model_dir = Path(__file__).parent.parent
    with open(model_dir / 'model_info.json', 'r') as f:
        model_info = json.load(f)

    # Load label encoder
    with open(model_dir / 'label_encoder.pkl', 'rb') as f:
        label_encoder = pickle.load(f)
    print(f"   ✓ Loaded {len(label_encoder.classes_)} disease classes")

    # Load symptoms list
    with open(model_dir / 'symptoms_list.json', 'r') as f:
        symptoms_list = json.load(f)
    print(f"   ✓ Loaded {len(symptoms_list)} symptoms")

    # Load disease-field mapping
    with open(model_dir / 'disease_field_mapping.json', 'r') as f:
        disease_field_mapping = json.load(f)
    print(f"   ✓ Loaded disease-field mappings")

    # Load critical diseases
    with open(model_dir / 'critical_diseases.json', 'r') as f:
        critical_diseases = json.load(f)
        critical_diseases_set = set(d.lower() for d in critical_diseases)
    print(f"   ✓ Loaded {len(critical_diseases)} critical diseases")

    # Initialize model
    model = DiseaseClassifier(
        input_size=model_info['input_size'],
        hidden_size1=model_info['hidden_size1'],
        hidden_size2=model_info['hidden_size2'],
        num_classes=model_info['num_classes'],
        dropout=model_info['dropout']
    ).to(device)

    # Load trained weights
    model.load_state_dict(torch.load(model_dir / 'disease_model_best.pth', map_location=device))
    model.eval()
    print(f"   ✓ Loaded trained model")

    print("✅ Disease Prediction AI ready!")


@app.on_event("startup")
async def startup_event():
    """Load model on startup"""
    load_model_and_data()


# Request/Response Models
class SymptomSearchRequest(BaseModel):
    query: str
    limit: int = 5


class SymptomSearchResponse(BaseModel):
    symptoms: List[str]


class DiseasePredictionRequest(BaseModel):
    symptoms: List[str]  # List of selected symptom names


class DiseasePrediction(BaseModel):
    disease: str
    confidence: float
    field_slug: str
    field_name: str
    field_confidence: int
    is_critical: bool


class DiseasePredictionResponse(BaseModel):
    top_predictions: List[DiseasePrediction]
    symptoms_analyzed: List[str]


# API Endpoints
@app.get("/")
def root():
    """Health check"""
    return {
        "service": "Disease Prediction AI",
        "version": "2.0.0",
        "status": "running",
        "model_loaded": model is not None
    }


@app.post("/search-symptoms", response_model=SymptomSearchResponse)
def search_symptoms(request: SymptomSearchRequest):
    """
    Search for symptoms by query string
    Returns top matching symptoms for autocomplete
    """
    if symptoms_list is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    query_lower = request.query.lower()

    # Find matching symptoms
    matches = [
        symptom for symptom in symptoms_list
        if query_lower in symptom.lower()
    ]

    # Sort by relevance (starts with query first, then contains)
    starts_with = [s for s in matches if s.lower().startswith(query_lower)]
    contains = [s for s in matches if s not in starts_with]

    results = (starts_with + contains)[:request.limit]

    return SymptomSearchResponse(symptoms=results)


@app.post("/predict", response_model=DiseasePredictionResponse)
def predict_disease(request: DiseasePredictionRequest):
    """
    Predict top 3 diseases based on selected symptoms
    """
    if model is None or label_encoder is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    if not request.symptoms:
        raise HTTPException(status_code=400, detail="No symptoms provided")

    # Create symptom vector
    symptom_vector = np.zeros(len(symptoms_list), dtype=np.float32)

    for symptom in request.symptoms:
        try:
            symptom_idx = symptoms_list.index(symptom)
            symptom_vector[symptom_idx] = 1.0
        except ValueError:
            # Symptom not in list, ignore
            pass

    if symptom_vector.sum() == 0:
        raise HTTPException(status_code=400, detail="No valid symptoms found")

    # Make prediction
    with torch.no_grad():
        input_tensor = torch.FloatTensor(symptom_vector).unsqueeze(0).to(device)
        outputs = model(input_tensor)
        probabilities = torch.softmax(outputs, dim=1).cpu().numpy()[0]

    # Get top 3 predictions
    top_indices = np.argsort(probabilities)[-3:][::-1]
    top_predictions = []

    for idx in top_indices:
        disease = str(label_encoder.classes_[idx])
        confidence = float(probabilities[idx])

        # Get field mapping
        disease_info = disease_field_mapping.get(disease, {})
        field_slug = disease_info.get('field_slug', 'general-medicine')
        field_confidence = disease_info.get('confidence', 50)

        # Check if critical
        is_critical = disease.lower() in critical_diseases_set

        # Map field slug to field name
        field_names = {
            'cardiology': 'Cardiology',
            'dermatology': 'Dermatology',
            'neurology': 'Neurology',
            'psychiatry': 'Psychiatry',
            'orthopedics': 'Orthopedics',
            'gastroenterology': 'Gastroenterology',
            'pulmonology': 'Pulmonology',
            'nephrology': 'Nephrology',
            'endocrinology': 'Endocrinology',
            'gynecology': 'Gynecology',
            'urology': 'Urology',
            'ent-otolaryngology': 'ENT (Otolaryngology)',
            'ophthalmology': 'Ophthalmology',
            'hematology': 'Hematology',
            'oncology': 'Oncology',
            'rheumatology': 'Rheumatology',
            'infectious-diseases': 'Infectious Diseases',
            'allergy-immunology': 'Allergy & Immunology',
            'pediatrics': 'Pediatrics',
            'general-medicine': 'General Medicine'
        }

        field_name = field_names.get(field_slug, 'General Medicine')

        top_predictions.append(DiseasePrediction(
            disease=disease,
            confidence=confidence,
            field_slug=field_slug,
            field_name=field_name,
            field_confidence=field_confidence,
            is_critical=is_critical
        ))

    return DiseasePredictionResponse(
        top_predictions=top_predictions,
        symptoms_analyzed=request.symptoms
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
