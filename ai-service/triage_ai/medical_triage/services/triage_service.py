from fastapi import HTTPException
import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models import TriageRequest, TriageResponse
from ml.model import TriageModel
from config import MEDICAL_FIELDS, MODEL_PATH, INDEX_TO_FIELD, SUPPORTED_LANGUAGES

class TriageService:
    def __init__(self):
        self.model = TriageModel(num_classes=len(MEDICAL_FIELDS), model_path=MODEL_PATH)

    @staticmethod
    def validate_language(language: str) -> None:
        """Validate if the language is supported"""
        if language not in SUPPORTED_LANGUAGES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported language. Supported: {SUPPORTED_LANGUAGES}"
            )

    async def analyze_symptoms(self, request: TriageRequest) -> TriageResponse:
        """
        Analyze patient symptoms and recommend a medical field
        """
        try:
            self.validate_language(request.language)

            # Get prediction from model
            field_index, confidence = self.model.predict(request.symptoms)

            # Get field names
            farsi_name, english_name = INDEX_TO_FIELD[field_index]

            # Generate explanation
            explanation = f"Based on the symptoms, the model recommends {english_name} with {confidence:.2%} confidence."

            return TriageResponse(
                recommended_field_farsi=farsi_name,
                recommended_field_english=english_name,
                confidence=confidence,
                explanation=explanation
            )

        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Triage error: {str(e)}"
            )
