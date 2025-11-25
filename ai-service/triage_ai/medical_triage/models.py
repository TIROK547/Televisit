from pydantic import BaseModel
from typing import Optional

class TriageRequest(BaseModel):
    symptoms: str
    language: Optional[str] = None  # Now optional - will auto-detect if not provided

class TriageResponse(BaseModel):
    recommended_field_farsi: str
    recommended_field_english: str
    confidence: float
    explanation: str
    detected_language: Optional[str] = None  # Show which language was detected

class TrainingExample(BaseModel):
    symptoms: str
    field: str
    language: str = "english"