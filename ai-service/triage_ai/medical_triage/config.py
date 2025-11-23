from typing import List, Tuple, Dict
from dotenv import load_dotenv
import os

load_dotenv()

PORT = int(os.getenv("PORT", 8002))
HOST = os.getenv("HOST", "0.0.0.0")
MODEL_PATH = os.getenv("MODEL_PATH", "./data/model/triage_model.pth")

# Medical fields (Farsi, English)
MEDICAL_FIELDS: List[Tuple[str, str]] = [
    ("قلب و عروق", "Cardiology"),
    ("گوارش", "Gastroenterology"),
    ("مغز و اعصاب", "Neurology"),
    ("ارتوپدی", "Orthopedics"),
    ("پوست و مو", "Dermatology"),
    ("چشم پزشکی", "Ophthalmology"),
    ("گوش و حلق و بینی", "ENT"),
    ("روانپزشکی", "Psychiatry"),
    ("داخلی", "Internal Medicine"),
    ("ریه", "Pulmonology"),
    ("کلیه و مجاری ادراری", "Urology"),
    ("زنان و زایمان", "Gynecology"),
    ("کودکان", "Pediatrics"),
    ("غدد", "Endocrinology"),
    ("خون", "Hematology"),
]

# Create field mappings
FIELD_TO_INDEX = {english: idx for idx, (_, english) in enumerate(MEDICAL_FIELDS)}
INDEX_TO_FIELD = {idx: (farsi, english) for idx, (farsi, english) in enumerate(MEDICAL_FIELDS)}

SUPPORTED_LANGUAGES = ["farsi", "english", "arabic", "turkish"]
