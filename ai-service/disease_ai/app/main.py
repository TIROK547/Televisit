"""
FastAPI Disease Prediction Service with Medical Safety
Version 3.0.0 - Production-Safe Medical AI
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import torch
import torch.nn as nn
import json
import pickle
import numpy as np
from pathlib import Path

from .triage_engine import (
    TriageEngine,
    SeverityLevel,
    LikelihoodLevel
)

app = FastAPI(title="Disease Prediction AI", version="3.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables
model = None
label_encoder = None
symptoms_list = None
disease_field_mapping = None
critical_diseases_set = None
device = None
triage_engine = None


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
    global model, label_encoder, symptoms_list, disease_field_mapping, critical_diseases_set, device, triage_engine

    print("🚀 Loading Disease Prediction AI v3.0...")

    # Initialize triage engine
    triage_engine = TriageEngine()
    print("   ✓ Triage engine initialized")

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

    print("✅ Disease Prediction AI ready with safety gates!")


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


class TriageRequest(BaseModel):
    symptoms: List[str]
    age: Optional[int] = None
    duration: Optional[str] = None
    context: Optional[Dict[str, str]] = None  # Additional context


class ConditionAssessment(BaseModel):
    """Individual condition assessment"""
    condition: str
    likelihood: str  # "very_low", "low", "moderate", "high", "very_high"
    likelihood_label: str  # Human-readable
    reasoning: str
    field_slug: str
    field_name: str
    severity: str  # "self_care", "monitor", "urgent"
    requires_emergency_symptoms: bool
    missing_criteria: Optional[str] = None


class TriageResponse(BaseModel):
    """Safe triage response with follow-up questions"""
    # Emergency screening
    has_emergency_red_flags: bool
    emergency_red_flags: List[str]

    # Follow-up questions
    needs_more_info: bool
    followup_questions: List[str]

    # Assessment
    possible_conditions: List[ConditionAssessment]
    severity_level: str  # Overall severity
    recommendation: str  # User-facing guidance

    # Metadata
    symptoms_analyzed: List[str]
    confidence_note: str


# API Endpoints
@app.get("/")
def root():
    """Health check"""
    return {
        "service": "Disease Prediction AI",
        "version": "3.0.0",
        "status": "running",
        "safety_features": "enabled",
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


@app.post("/triage", response_model=TriageResponse)
def triage_assessment(request: TriageRequest):
    """
    Safe triage with emergency screening and follow-up questions
    """
    if model is None or label_encoder is None or triage_engine is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    if not request.symptoms:
        raise HTTPException(status_code=400, detail="No symptoms provided")

    symptoms_set = set(request.symptoms)

    # STEP 1: Emergency Red Flag Screening
    has_red_flags, red_flags = triage_engine.check_emergency_red_flags(symptoms_set)

    # STEP 2: Check if follow-up questions needed
    needs_followup, followup_questions = triage_engine.should_ask_followup(symptoms_set)

    # STEP 3: Get AI predictions (but filter them)
    symptom_vector = np.zeros(len(symptoms_list), dtype=np.float32)

    for symptom in request.symptoms:
        try:
            symptom_idx = symptoms_list.index(symptom)
            symptom_vector[symptom_idx] = 1.0
        except ValueError:
            pass

    if symptom_vector.sum() == 0:
        raise HTTPException(status_code=400, detail="No valid symptoms found")

    # Make prediction
    with torch.no_grad():
        input_tensor = torch.FloatTensor(symptom_vector).unsqueeze(0).to(device)
        outputs = model(input_tensor)
        probabilities = torch.softmax(outputs, dim=1).cpu().numpy()[0]

    # Get top 5 candidates (we'll filter them)
    top_indices = np.argsort(probabilities)[-5:][::-1]

    assessments = []
    max_severity = SeverityLevel.SELF_CARE

    for idx in top_indices:
        disease = str(label_encoder.classes_[idx])
        confidence = float(probabilities[idx])

        # Get disease info
        disease_info = disease_field_mapping.get(disease, {})
        field_slug = disease_info.get('field_slug', 'general-medicine')
        is_critical = disease.lower() in critical_diseases_set

        # STEP 4: Apply safety gate
        gate_result = triage_engine.check_disease_gate(disease, symptoms_set)

        # Skip conditions that don't meet criteria (unless confidence is very high)
        if not gate_result['allowed'] and confidence < 0.15:
            continue

        # STEP 5: Calculate evidence-based likelihood
        likelihood = triage_engine.calculate_likelihood(
            confidence,
            gate_result['allowed'],
            len(request.symptoms)
        )

        # STEP 6: Classify severity
        severity = triage_engine.classify_severity(
            disease, confidence, symptoms_set, is_critical
        )

        # Track highest severity
        severity_order = [SeverityLevel.SELF_CARE, SeverityLevel.MONITOR, SeverityLevel.URGENT]
        if severity_order.index(severity) > severity_order.index(max_severity):
            max_severity = severity

        # STEP 7: Generate clinical reasoning
        reasoning = triage_engine.generate_reasoning(
            disease, symptoms_set, likelihood, severity, gate_result
        )

        # Field name mapping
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

        likelihood_labels = {
            LikelihoodLevel.VERY_LOW: "Very Unlikely",
            LikelihoodLevel.LOW: "Unlikely",
            LikelihoodLevel.MODERATE: "Possible",
            LikelihoodLevel.HIGH: "Likely",
            LikelihoodLevel.VERY_HIGH: "Very Likely"
        }

        assessments.append(ConditionAssessment(
            condition=disease,
            likelihood=likelihood.value,
            likelihood_label=likelihood_labels[likelihood],
            reasoning=reasoning,
            field_slug=field_slug,
            field_name=field_names.get(field_slug, 'General Medicine'),
            severity=severity.value,
            requires_emergency_symptoms=not gate_result['allowed'],
            missing_criteria=gate_result.get('missing_criteria')
        ))

        # Limit to top 3 shown conditions
        if len(assessments) >= 3:
            break

    # STEP 8: Generate overall recommendation
    recommendation = triage_engine.format_severity_message(
        max_severity,
        needs_followup
    )

    # Confidence disclaimer
    confidence_note = "This assessment is for guidance only and is not a medical diagnosis. "
    if len(request.symptoms) <= 2:
        confidence_note += "With limited symptoms, additional information would improve accuracy. "
    confidence_note += "Always consult a healthcare provider for medical advice."

    return TriageResponse(
        has_emergency_red_flags=has_red_flags,
        emergency_red_flags=red_flags,
        needs_more_info=needs_followup,
        followup_questions=followup_questions,
        possible_conditions=assessments,
        severity_level=max_severity.value,
        recommendation=recommendation,
        symptoms_analyzed=request.symptoms,
        confidence_note=confidence_note
    )


# Legacy endpoint (for backwards compatibility)
@app.post("/predict")
def predict_legacy(request: TriageRequest):
    """
    Legacy prediction endpoint - redirects to triage
    """
    return triage_assessment(request)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
