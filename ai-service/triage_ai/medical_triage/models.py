from pydantic import BaseModel

class TriageRequest(BaseModel):
    symptoms: str
    language: str = "english"

class TriageResponse(BaseModel):
    recommended_field_farsi: str
    recommended_field_english: str
    confidence: float
    explanation: str

class TrainingExample(BaseModel):
    symptoms: str
    field: str
    language: str = "english"
