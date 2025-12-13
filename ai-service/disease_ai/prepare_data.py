"""
Data preparation script for Disease Prediction AI
Extracts symptoms, diseases, and creates field mappings
"""
import csv
import json
import re
from collections import defaultdict

# Medical field keywords for intelligent mapping
FIELD_KEYWORDS = {
    'cardiology': [
        'heart', 'cardiac', 'coronary', 'myocardial', 'arrhythmia', 'cardiovascular',
        'angina', 'valve', 'atrial', 'ventricular', 'pericardial', 'endocarditis'
    ],
    'dermatology': [
        'skin', 'derma', 'rash', 'acne', 'eczema', 'psoriasis', 'lesion', 'mole',
        'wart', 'melanoma', 'dermatitis', 'cellulitis', 'abscess', 'ulcer'
    ],
    'neurology': [
        'brain', 'nerve', 'neuro', 'seizure', 'epilepsy', 'stroke', 'migraine',
        'parkinson', 'alzheimer', 'dementia', 'neuropathy', 'meningitis', 'encephalitis',
        'paralysis', 'tremor', 'sclerosis'
    ],
    'psychiatry': [
        'mental', 'psychiatric', 'psycho', 'depression', 'anxiety', 'schizo',
        'bipolar', 'panic', 'phobia', 'ptsd', 'addiction', 'substance abuse',
        'eating disorder', 'personality disorder', 'mood disorder'
    ],
    'orthopedics': [
        'bone', 'joint', 'fracture', 'arthritis', 'osteo', 'spinal', 'vertebra',
        'ligament', 'tendon', 'cartilage', 'scoliosis', 'spondylosis', 'musculoskeletal'
    ],
    'gastroenterology': [
        'stomach', 'intestin', 'gastro', 'colon', 'liver', 'pancrea', 'digest',
        'bowel', 'esophag', 'crohn', 'colitis', 'hepatitis', 'cirrhosis', 'reflux',
        'ulcer', 'ibs', 'celiac'
    ],
    'pulmonology': [
        'lung', 'pulmonary', 'respiratory', 'bronch', 'asthma', 'pneumonia',
        'copd', 'emphysema', 'tuberculosis', 'pleural', 'respiratory'
    ],
    'nephrology': [
        'kidney', 'renal', 'nephro', 'urinary', 'dialysis', 'nephrotic',
        'glomerulo', 'proteinuria', 'hematuria'
    ],
    'endocrinology': [
        'diabetes', 'thyroid', 'hormone', 'endocrine', 'adrenal', 'pituitary',
        'metabolic', 'glucose', 'insulin', 'hyperthyroid', 'hypothyroid', 'goiter'
    ],
    'gynecology': [
        'uterus', 'ovary', 'menstrual', 'vaginal', 'cervical', 'endometriosis',
        'pcos', 'fibroid', 'pregnancy', 'obstetric', 'gynecologic', 'vulva',
        'menopause', 'dysmenorrhea'
    ],
    'urology': [
        'bladder', 'prostate', 'urinary', 'kidney stone', 'incontinence',
        'urethral', 'testicular', 'penile', 'erectile', 'uti', 'cystitis'
    ],
    'ent-otolaryngology': [
        'ear', 'nose', 'throat', 'sinus', 'tonsil', 'larynx', 'pharynx',
        'hearing', 'voice', 'vertigo', 'rhinitis', 'otitis', 'laryngitis'
    ],
    'ophthalmology': [
        'eye', 'vision', 'retina', 'cornea', 'glaucoma', 'cataract', 'optic',
        'conjunctivitis', 'ocular', 'visual', 'blindness', 'macular'
    ],
    'hematology': [
        'blood', 'anemia', 'leukemia', 'lymphoma', 'hemophilia', 'coagulation',
        'platelet', 'thrombosis', 'hematologic', 'bleeding disorder'
    ],
    'oncology': [
        'cancer', 'tumor', 'malignant', 'carcinoma', 'sarcoma', 'metasta',
        'neoplasm', 'oncologic', 'chemotherapy', 'radiation'
    ],
    'rheumatology': [
        'arthritis', 'rheumat', 'lupus', 'autoimmune', 'inflammatory',
        'connective tissue', 'vasculitis', 'sjogren', 'scleroderma'
    ],
    'infectious-diseases': [
        'infection', 'viral', 'bacterial', 'fungal', 'sepsis', 'hiv', 'aids',
        'hepatitis', 'tuberculosis', 'malaria', 'pneumonia', 'meningitis'
    ],
    'allergy-immunology': [
        'allergy', 'allergic', 'immune', 'anaphylaxis', 'hypersensitivity',
        'immunodeficiency', 'asthma', 'hay fever', 'urticaria'
    ],
    'pediatrics': [
        'child', 'infant', 'pediatric', 'neonatal', 'developmental',
        'growth', 'vaccination', 'congenital'
    ]
}

# Critical diseases that always indicate emergency
CRITICAL_DISEASES = [
    'myocardial infarction', 'heart attack', 'acute myocardial infarction',
    'stroke', 'cerebrovascular accident', 'brain hemorrhage',
    'pulmonary embolism', 'aortic aneurysm', 'aortic dissection',
    'sepsis', 'septic shock', 'meningitis', 'encephalitis',
    'acute respiratory distress', 'respiratory failure',
    'diabetic ketoacidosis', 'hypoglycemic coma',
    'acute kidney failure', 'acute renal failure',
    'severe trauma', 'massive bleeding', 'hemorrhagic shock',
    'anaphylaxis', 'anaphylactic shock',
    'acute abdomen', 'appendicitis', 'perforated ulcer',
    'ectopic pregnancy', 'placental abruption',
    'acute pancreatitis', 'bowel obstruction',
    'tension pneumothorax', 'cardiac tamponade',
    'status epilepticus', 'severe head injury',
    'acute coronary syndrome', 'unstable angina',
    'severe burns', 'poisoning', 'overdose'
]


def normalize_text(text):
    """Normalize disease/symptom text for matching"""
    return text.lower().strip()


def calculate_field_confidence(disease_name, field, keywords):
    """Calculate confidence score for disease-field mapping"""
    disease_lower = disease_name.lower()
    matches = sum(1 for keyword in keywords if keyword in disease_lower)

    if matches == 0:
        return 0

    # Weight by keyword relevance
    confidence = min(100, matches * 30)  # Max 100%

    # Boost if multiple keywords match
    if matches > 1:
        confidence = min(100, confidence + 20)

    return confidence


def map_disease_to_field(disease_name):
    """
    Intelligently map disease to medical field
    Returns: (field_slug, confidence, alternatives)
    """
    scores = {}

    for field, keywords in FIELD_KEYWORDS.items():
        confidence = calculate_field_confidence(disease_name, field, keywords)
        if confidence > 0:
            scores[field] = confidence

    if not scores:
        # No match found, assign to general/internal medicine
        return 'general-medicine', 50, []

    # Sort by confidence
    sorted_scores = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    best_field, best_confidence = sorted_scores[0]

    # Get alternatives (confidence > 30%)
    alternatives = [
        {'field': field, 'confidence': conf}
        for field, conf in sorted_scores[1:3]
        if conf > 30
    ]

    return best_field, best_confidence, alternatives


def is_critical_disease(disease_name):
    """Check if disease is critical/emergency"""
    disease_lower = disease_name.lower()

    # Direct match
    if disease_lower in [d.lower() for d in CRITICAL_DISEASES]:
        return True

    # Keyword match for critical conditions
    critical_keywords = [
        'acute', 'severe', 'emergency', 'critical', 'failure',
        'attack', 'shock', 'hemorrhage', 'rupture', 'infarction'
    ]

    return any(keyword in disease_lower for keyword in critical_keywords)


def process_csv():
    """Process the disease-symptoms CSV file"""
    print("📊 Reading CSV file...")

    csv_path = '../Disease and symptoms dataset.csv'

    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.reader(f)
        header = next(reader)

        # Extract symptoms (all columns except first)
        symptoms = header[1:]
        print(f"✓ Found {len(symptoms)} symptoms")

        # Process diseases and create mappings
        diseases_data = []
        disease_field_mapping = {}
        critical_diseases_list = []
        uncertain_mappings = []

        seen_diseases = set()

        for row in reader:
            if not row:
                continue

            disease = row[0]

            # Only process each unique disease once
            if disease not in seen_diseases:
                seen_diseases.add(disease)

                # Map to medical field
                field_slug, confidence, alternatives = map_disease_to_field(disease)

                # Check if critical
                is_critical = is_critical_disease(disease)

                disease_info = {
                    'disease': disease,
                    'field_slug': field_slug,
                    'confidence': confidence,
                    'alternatives': alternatives,
                    'is_critical': is_critical
                }

                disease_field_mapping[disease] = disease_info

                if is_critical:
                    critical_diseases_list.append(disease)

                # Flag uncertain mappings (confidence < 80%)
                if confidence < 80:
                    uncertain_mappings.append(disease_info)

        print(f"✓ Processed {len(seen_diseases)} unique diseases")
        print(f"✓ Found {len(critical_diseases_list)} critical diseases")
        print(f"⚠️  {len(uncertain_mappings)} diseases have low confidence (<80%)")

        # Save symptoms list
        with open('symptoms_list.json', 'w') as f:
            json.dump(symptoms, f, indent=2)
        print("✓ Saved symptoms_list.json")

        # Save disease-field mapping
        with open('disease_field_mapping.json', 'w') as f:
            json.dump(disease_field_mapping, f, indent=2)
        print("✓ Saved disease_field_mapping.json")

        # Save critical diseases list
        with open('critical_diseases.json', 'w') as f:
            json.dump(critical_diseases_list, f, indent=2)
        print("✓ Saved critical_diseases.json")

        # Save uncertain mappings for review
        with open('uncertain_mappings.json', 'w') as f:
            json.dump(uncertain_mappings, f, indent=2)
        print("✓ Saved uncertain_mappings.json (for review)")

        return symptoms, disease_field_mapping, critical_diseases_list


if __name__ == "__main__":
    print("🚀 Starting data preparation...\n")
    symptoms, mappings, critical = process_csv()
    print("\n✅ Data preparation complete!")
    print(f"\n📝 Summary:")
    print(f"   - Symptoms: {len(symptoms)}")
    print(f"   - Diseases: {len(mappings)}")
    print(f"   - Critical diseases: {len(critical)}")
    print(f"\n💡 Next step: Review uncertain_mappings.json if needed")