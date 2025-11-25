from typing import List, Tuple, Dict
from dotenv import load_dotenv
import os
import json

load_dotenv()

PORT = int(os.getenv("PORT", 8002))
HOST = os.getenv("HOST", "0.0.0.0")
MODEL_PATH = os.getenv("MODEL_PATH", "./data/model/triage_model.pth")

# Medical fields (Farsi, English)
# ⚠️  WARNING: DO NOT CHANGE THE ORDER! This must match your trained model.
# Your model was trained with 19 classes in this exact order.
MEDICAL_FIELDS: List[Tuple[str, str]] = [
    ("آلرژی و ایمنولوژی", "Allergy & Immunology"),
    ("قلب و عروق", "Cardiology"),
    ("پوست و مو", "Dermatology"),
    ("غدد درون ریز", "Endocrinology"),
    ("گوش و حلق و بینی", "ENT (Otolaryngology)"),
    ("گوارش", "Gastroenterology"),
    ("زنان و زایمان", "Gynecology"),
    ("خون شناسی", "Hematology"),
    ("بیماری های عفونی", "Infectious Diseases"),
    ("نفرولوژی", "Nephrology"),
    ("مغز و اعصاب", "Neurology"),
    ("انکولوژی", "Oncology"),
    ("چشم پزشکی", "Ophthalmology"),
    ("ارتوپدی", "Orthopedics"),
    ("اطفال", "Pediatrics"),
    ("روانپزشکی", "Psychiatry"),
    ("ریه", "Pulmonology"),
    ("روماتولوژی", "Rheumatology"),
    ("اورولوژی", "Urology"),
]

def load_field_mappings():
    """
    Load field mappings from fields_and_symptoms.json to support all languages
    Returns a dictionary mapping any language field name to index
    """
    try:
        with open("data/fields_and_symptoms.json", 'r', encoding='utf-8') as f:
            data = json.load(f)

        field_to_index = {}
        index_to_field_id = {}

        for idx, field in enumerate(data['fields']):
            field_id = field['id']

            # Only include fields that are in MEDICAL_FIELDS
            # Map all language versions of the field name to the same index
            for lang, name in field['names'].items():
                field_to_index[name] = idx

            # Also map field_id to index
            field_to_index[field_id] = idx
            index_to_field_id[idx] = field_id

        return field_to_index, index_to_field_id

    except FileNotFoundError:
        # Fallback: use MEDICAL_FIELDS
        print("⚠️  Warning: fields_and_symptoms.json not found, using MEDICAL_FIELDS only")
        field_to_index = {english: idx for idx, (_, english) in enumerate(MEDICAL_FIELDS)}

        # Also add field_ids based on English names
        for idx, (_, english) in enumerate(MEDICAL_FIELDS):
            field_id = english.lower().replace(" ", "_")
            field_to_index[field_id] = idx

        index_to_field_id = {idx: english.lower().replace(" ", "_") 
                            for idx, (_, english) in enumerate(MEDICAL_FIELDS)}

        return field_to_index, index_to_field_id

# Load field mappings (supports all languages)
FIELD_TO_INDEX, INDEX_TO_FIELD_ID = load_field_mappings()

# Create INDEX_TO_FIELD mapping for backwards compatibility
INDEX_TO_FIELD = {idx: (farsi, english) for idx, (farsi, english) in enumerate(MEDICAL_FIELDS)}

SUPPORTED_LANGUAGES = ["farsi", "english", "arabic", "turkish", "spanish", "french", "german"]

# Print loaded configuration
if __name__ == "__main__":
    print(f"Loaded {len(MEDICAL_FIELDS)} medical fields")
    print(f"Field mappings: {len(FIELD_TO_INDEX)} variations")
    print("\nFields by index:")
    for idx, (farsi, english) in enumerate(MEDICAL_FIELDS):
        print(f"  {idx:2d}: {english} ({farsi})")
