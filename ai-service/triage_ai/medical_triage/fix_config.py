#!/usr/bin/env python3
"""
Inspect training data to find exactly which fields were used
Then generate a matching config.py
"""

import json
from collections import Counter


def inspect_training_data(filepath: str = "data/training_data.json"):
    """Inspect training data and find all unique fields"""

    print("=" * 70)
    print("Inspecting training data to find fields...")
    print("=" * 70)

    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)

    print(f"\nTotal training examples: {len(data)}")

    # Find all unique field_ids
    field_ids = set()
    field_names = {}  # Map field_id to field name in different languages

    for item in data:
        if 'field_id' in item:
            field_id = item['field_id']
            field_ids.add(field_id)

            # Store the field name too
            if field_id not in field_names:
                field_names[field_id] = item.get('field', field_id)

    # Sort field_ids alphabetically for consistent ordering
    field_ids_sorted = sorted(field_ids)

    print(f"\nFound {len(field_ids_sorted)} unique fields:")
    print("-" * 70)

    # Count examples per field
    field_counts = Counter()
    for item in data:
        if 'field_id' in item:
            field_counts[item['field_id']] += 1

    # Create index mapping
    field_to_index = {}
    index_to_field_id = {}

    for idx, field_id in enumerate(field_ids_sorted):
        field_to_index[field_id] = idx
        index_to_field_id[idx] = field_id
        print(f"Index {idx:2d}: {field_id:25s} - {field_counts[field_id]:6d} examples")

    print("-" * 70)
    print(f"\nTotal indices: {len(field_to_index)}")

    return field_ids_sorted, field_names, field_to_index


def generate_config_file(field_ids_sorted, output_file: str = "config_fixed.py"):
    """Generate a new config.py that matches the training data"""

    # Load fields_and_symptoms.json to get translations
    try:
        with open("data/fields_and_symptoms.json", 'r', encoding='utf-8') as f:
            fields_data = json.load(f)

        # Create mapping from field_id to translations
        translations = {}
        for field in fields_data['fields']:
            field_id = field['id']
            translations[field_id] = field['names']
    except FileNotFoundError:
        print("⚠️  Warning: fields_and_symptoms.json not found")
        translations = {}

    # Generate MEDICAL_FIELDS list
    medical_fields_list = []
    for field_id in field_ids_sorted:
        if field_id in translations:
            farsi = translations[field_id].get('farsi', field_id)
            english = translations[field_id].get('english', field_id.replace('_', ' ').title())
        else:
            # Generate from field_id
            english = field_id.replace('_', ' ').title()
            farsi = english  # Fallback

        medical_fields_list.append((farsi, english))

    # Generate config file content
    config_content = '''from typing import List, Tuple, Dict
from dotenv import load_dotenv
import os
import json

load_dotenv()

PORT = int(os.getenv("PORT", 8002))
HOST = os.getenv("HOST", "0.0.0.0")
MODEL_PATH = os.getenv("MODEL_PATH", "./data/model/triage_model.pth")

# Medical fields (Farsi, English)
# ⚠️  WARNING: DO NOT CHANGE THE ORDER! This must match your trained model.
# Your model was trained with {num_fields} classes in this exact order.
MEDICAL_FIELDS: List[Tuple[str, str]] = [
'''.format(num_fields=len(medical_fields_list))

    # Add each field
    for farsi, english in medical_fields_list:
        config_content += f'    ("{farsi}", "{english}"),\n'

    config_content += ''']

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
    print("\\nFields by index:")
    for idx, (farsi, english) in enumerate(MEDICAL_FIELDS):
        print(f"  {idx:2d}: {english} ({farsi})")
'''

    # Write to file
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(config_content)

    print(f"\n{'=' * 70}")
    print(f"✅ Generated new config file: {output_file}")
    print("=" * 70)
    print("\nNext steps:")
    print(f"1. Review the generated file: {output_file}")
    print(f"2. Backup your current config: mv config.py config.py.old")
    print(f"3. Use the new config: mv {output_file} config.py")
    print(f"4. Test the API: python3 main.py")
    print("=" * 70)


def main():
    """Main function"""
    print("\n🔍 Medical Triage - Training Data Inspector\n")

    # Inspect training data
    field_ids_sorted, field_names, field_to_index = inspect_training_data()

    # Generate config
    print("\n" + "=" * 70)
    print("Generating matching config.py...")
    print("=" * 70)
    generate_config_file(field_ids_sorted)

    print("\n✅ Inspection complete!")
    print(f"\nYour model has {len(field_ids_sorted)} classes:")
    for idx, field_id in enumerate(field_ids_sorted):
        print(f"  {idx}: {field_id}")


if __name__ == "__main__":
    main()