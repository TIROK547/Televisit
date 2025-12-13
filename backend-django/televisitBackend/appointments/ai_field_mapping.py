"""
Mapping between Disease AI model field indices and database Category slugs.

The Disease AI model was trained on 19 medical fields in a specific order (0-18).
This module provides the mapping to match AI predictions with database categories.
"""

# AI Model Field Index -> Database Category Slug
# Order MUST match the Disease AI model's training order (see ai-service/disease_ai/)
AI_FIELD_TO_CATEGORY_SLUG = {
    0: "allergy-immunology",           # Allergy & Immunology
    1: "cardiology",                    # Cardiology
    2: "dermatology",                   # Dermatology
    3: "endocrinology",                 # Endocrinology
    4: "ent-otolaryngology",            # ENT (Otolaryngology)
    5: "gastroenterology",              # Gastroenterology
    6: "gynecology",                    # Gynecology (could also map to obstetrics-gynecology)
    7: "hematology",                    # Hematology
    8: "infectious-diseases",           # Infectious Diseases
    9: "nephrology",                    # Nephrology
    10: "neurology",                    # Neurology
    11: "oncology",                     # Oncology
    12: "ophthalmology",                # Ophthalmology
    13: "orthopedics",                  # Orthopedics
    14: "pediatrics",                   # Pediatrics
    15: "psychiatry",                   # Psychiatry
    16: "pulmonology",                  # Pulmonology
    17: "rheumatology",                 # Rheumatology
    18: "urology",                      # Urology
}

# English names for reference (matches AI model output)
AI_FIELD_NAMES = {
    0: "Allergy & Immunology",
    1: "Cardiology",
    2: "Dermatology",
    3: "Endocrinology",
    4: "ENT (Otolaryngology)",
    5: "Gastroenterology",
    6: "Gynecology",
    7: "Hematology",
    8: "Infectious Diseases",
    9: "Nephrology",
    10: "Neurology",
    11: "Oncology",
    12: "Ophthalmology",
    13: "Orthopedics",
    14: "Pediatrics",
    15: "Psychiatry",
    16: "Pulmonology",
    17: "Rheumatology",
    18: "Urology",
}


def get_category_slug_from_ai_field(field_name_or_index):
    """
    Convert AI field name or index to database category slug.

    Args:
        field_name_or_index: Either an integer index (0-18) or field name string

    Returns:
        Category slug string, or None if not found
    """
    if isinstance(field_name_or_index, int):
        return AI_FIELD_TO_CATEGORY_SLUG.get(field_name_or_index)

    # If it's a string, find the index first
    for idx, name in AI_FIELD_NAMES.items():
        if name.lower() == field_name_or_index.lower():
            return AI_FIELD_TO_CATEGORY_SLUG.get(idx)

    return None


def get_ai_field_name(index):
    """Get the English field name for an AI model index."""
    return AI_FIELD_NAMES.get(index)
