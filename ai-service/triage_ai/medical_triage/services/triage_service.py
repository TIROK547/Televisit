from fastapi import HTTPException
import sys
import os
from langdetect import detect, DetectorFactory
from langdetect.lang_detect_exception import LangDetectException

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models import TriageRequest, TriageResponse
from ml.model import TriageModel
from config import MEDICAL_FIELDS, MODEL_PATH, INDEX_TO_FIELD, SUPPORTED_LANGUAGES, FIELD_TO_INDEX

# Set seed for consistent language detection
DetectorFactory.seed = 0


class TriageService:
    # Language code mapping
    LANG_CODE_MAP = {
        'en': 'english',
        'fa': 'farsi',
        'ar': 'arabic',
        'tr': 'turkish',
        'es': 'spanish',
        'fr': 'french',
        'de': 'german',
        'it': 'italian',
        'pt': 'portuguese',
        'ru': 'russian',
        'zh-cn': 'chinese',
        'ja': 'japanese',
        'ko': 'korean'
    }

    def __init__(self):
        # Use actual number of classes from config
        num_classes = len(set(FIELD_TO_INDEX.values()))
        print(f"Initializing TriageService with {num_classes} classes")

        # Check if model exists
        if not os.path.exists(MODEL_PATH):
            print(f"⚠️  Warning: Model file not found at {MODEL_PATH}")
            print(f"⚠️  Please train the model first: python3 ml/train.py")
            print(f"⚠️  API will start but /triage endpoint will not work until model is trained")
            self.model = None
        else:
            try:
                self.model = TriageModel(num_classes=num_classes, model_path=MODEL_PATH)
                print(f"✓ Model loaded successfully")
            except RuntimeError as e:
                if "size mismatch" in str(e):
                    print(f"❌ Error: Model file has wrong number of classes!")
                    print(f"   Model file: {MODEL_PATH}")
                    print(f"   Expected classes: {num_classes}")
                    print(f"\n   Solution: Delete the model and retrain:")
                    print(f"   rm {MODEL_PATH}")
                    print(f"   python3 ml/train.py")
                    self.model = None
                else:
                    raise

    @staticmethod
    def detect_language(text: str) -> str:
        """
        Detect the language of the input text

        Args:
            text: Input text to detect language

        Returns:
            Language name (e.g., 'english', 'farsi', 'arabic')
        """
        try:
            # Detect language code (e.g., 'en', 'fa', 'ar')
            lang_code = detect(text)

            # Map to our language names
            detected_lang = TriageService.LANG_CODE_MAP.get(lang_code, 'english')

            print(f"🔍 Detected language: {detected_lang} (code: {lang_code})")
            return detected_lang

        except LangDetectException:
            # If detection fails, default to English
            print(f"⚠️  Could not detect language, defaulting to English")
            return 'english'

    @staticmethod
    def validate_language(language: str) -> None:
        """Validate if the language is supported"""
        if language not in SUPPORTED_LANGUAGES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported language '{language}'. Supported: {SUPPORTED_LANGUAGES}"
            )

    async def analyze_symptoms(self, request: TriageRequest) -> TriageResponse:
        """
        Analyze patient symptoms and recommend a medical field
        """
        # Check if model is loaded
        if self.model is None:
            raise HTTPException(
                status_code=503,
                detail="Model not loaded. Please train the model first: python3 ml/train.py"
            )

        try:
            # Auto-detect language if not provided
            if request.language is None:
                detected_language = self.detect_language(request.symptoms)
                print(f"✓ Auto-detected language: {detected_language}")
            else:
                detected_language = request.language
                self.validate_language(detected_language)
                print(f"✓ Using provided language: {detected_language}")

            # Get prediction from model
            field_index, confidence = self.model.predict(request.symptoms)

            # Get field names - handle case where INDEX_TO_FIELD might not have this index
            if field_index in INDEX_TO_FIELD:
                farsi_name, english_name = INDEX_TO_FIELD[field_index]
            else:
                # Fallback: try to find from FIELD_TO_INDEX
                for name, idx in FIELD_TO_INDEX.items():
                    if idx == field_index:
                        english_name = name
                        farsi_name = name
                        break
                else:
                    english_name = f"Unknown Field {field_index}"
                    farsi_name = f"تخصص ناشناخته {field_index}"

            # Generate explanation based on detected language
            if detected_language == 'farsi':
                explanation = f"بر اساس علائم، مدل {english_name} را با اطمینان {confidence:.2%} توصیه می‌کند."
            elif detected_language == 'arabic':
                explanation = f"بناءً على الأعراض، يوصي النموذج بـ {english_name} بثقة {confidence:.2%}."
            else:
                explanation = f"Based on the symptoms, the model recommends {english_name} with {confidence:.2%} confidence."

            return TriageResponse(
                recommended_field_farsi=farsi_name,
                recommended_field_english=english_name,
                confidence=confidence,
                explanation=explanation,
                detected_language=detected_language
            )

        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Triage error: {str(e)}"
            )