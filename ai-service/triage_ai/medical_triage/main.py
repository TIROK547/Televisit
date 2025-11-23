from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from config import MEDICAL_FIELDS, SUPPORTED_LANGUAGES, PORT, HOST
from models import TriageRequest, TriageResponse
from services.triage_service import TriageService

app = FastAPI(title="Medical Triage API - Local AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize service
triage_service = TriageService()

@app.get("/")
async def root():
    return {
        "message": "Medical Triage API - Local AI Model",
        "endpoints": {
            "/triage": "POST - Get field recommendation based on symptoms",
            "/fields": "GET - List all available medical fields",
            "/languages": "GET - List all supported languages"
        }
    }

@app.get("/fields")
async def get_fields():
    """Get list of all available medical fields"""
    return {
        "fields": [
            {"farsi": farsi, "english": english}
            for farsi, english in MEDICAL_FIELDS
        ]
    }

@app.get("/languages")
async def get_languages():
    """Get list of all supported languages"""
    return {
        "languages": SUPPORTED_LANGUAGES
    }

@app.post("/triage", response_model=TriageResponse)
async def triage_patient(request: TriageRequest):
    """Analyze symptoms and recommend a medical field"""
    return await triage_service.analyze_symptoms(request)

if __name__ == "__main__":
    uvicorn.run(app, host=HOST, port=PORT)
