"""
Improved disease-to-field mapping with higher accuracy
Uses comprehensive keyword matching and specific disease patterns
"""
import csv
import json
import re

# Comprehensive medical field mappings
FIELD_MAPPINGS = {
    'cardiology': {
        'keywords': ['heart', 'cardiac', 'coronary', 'myocardial', 'arrhythmia', 'cardiovascular',
                    'angina', 'valve', 'atrial', 'ventricular', 'pericardial', 'endocarditis',
                    'cardiomyopathy', 'tachycardia', 'bradycardia', 'fibrillation', 'murmur'],
        'patterns': ['heart ', 'cardiac ', ' arrhythmia', 'coronary ', 'myocardial ']
    },
    'dermatology': {
        'keywords': ['skin', 'derma', 'rash', 'acne', 'eczema', 'psoriasis', 'lesion', 'mole',
                    'wart', 'melanoma', 'dermatitis', 'cellulitis', 'abscess', 'ulcer', 'boil',
                    'hives', 'vitiligo', 'impetigo', 'seborrheic', 'fungal', 'ringworm'],
        'patterns': ['skin ', 'derma', 'cutaneous']
    },
    'neurology': {
        'keywords': ['brain', 'nerve', 'neuro', 'seizure', 'epilepsy', 'stroke', 'migraine',
                    'parkinson', 'alzheimer', 'dementia', 'neuropathy', 'meningitis', 'encephalitis',
                    'paralysis', 'tremor', 'sclerosis', 'cerebral', 'spinal cord', 'headache',
                    'concussion', 'cerebrovascular', 'ischemic', 'hemorrhagic'],
        'patterns': [' nerve ', 'neural', 'cerebral', 'spinal', 'neurological']
    },
    'psychiatry': {
        'keywords': ['mental', 'psychiatric', 'psycho', 'depression', 'anxiety', 'schizo',
                    'bipolar', 'panic', 'phobia', 'ptsd', 'addiction', 'substance', 'abuse',
                    'eating disorder', 'anorexia', 'bulimia', 'personality', 'mood',
                    'stress', 'disorder', 'obsessive', 'compulsive', 'delusion', 'hallucination'],
        'patterns': ['disorder', 'syndrome', 'psychiatric', 'mental']
    },
    'orthopedics': {
        'keywords': ['bone', 'joint', 'fracture', 'arthritis', 'osteo', 'spinal', 'vertebra',
                    'ligament', 'tendon', 'cartilage', 'scoliosis', 'spondylosis', 'musculoskeletal',
                    'dislocation', 'sprain', 'strain', 'meniscus', 'rotator cuff', 'hip', 'knee',
                    'shoulder', 'ankle', 'wrist', 'elbow', 'spine', 'back', 'lumbar', 'cervical'],
        'patterns': ['fracture', 'injury', 'spinal', 'joint', 'bone']
    },
    'gastroenterology': {
        'keywords': ['stomach', 'intestin', 'gastro', 'colon', 'liver', 'pancrea', 'digest',
                    'bowel', 'esophag', 'crohn', 'colitis', 'hepatitis', 'cirrhosis', 'reflux',
                    'ulcer', 'ibs', 'celiac', 'diarrhea', 'constipation', 'hemorrhoid',
                    'appendicitis', 'diverticulitis', 'hernia', 'gallbladder', 'bile'],
        'patterns': ['gastro', 'intestinal', 'bowel', 'stomach', 'liver', 'pancrea']
    },
    'pulmonology': {
        'keywords': ['lung', 'pulmonary', 'respiratory', 'bronch', 'asthma', 'pneumonia',
                    'copd', 'emphysema', 'tuberculosis', 'pleural', 'breathing', 'dyspnea',
                    'cough', 'wheezing', 'breath', 'airway', 'alveolar'],
        'patterns': ['lung', 'pulmonary', 'respiratory', 'bronchial', 'pleural']
    },
    'nephrology': {
        'keywords': ['kidney', 'renal', 'nephro', 'uremia', 'dialysis', 'nephrotic',
                    'glomerulo', 'proteinuria', 'hematuria', 'urinary', 'bladder'],
        'patterns': ['kidney', 'renal', 'nephro', 'urinary']
    },
    'endocrinology': {
        'keywords': ['diabetes', 'thyroid', 'hormone', 'endocrine', 'adrenal', 'pituitary',
                    'metabolic', 'glucose', 'insulin', 'hyperthyroid', 'hypothyroid', 'goiter',
                    'cushion', 'addison', 'growth', 'acromegaly'],
        'patterns': ['diabetes', 'thyroid', 'hormone', 'metabolic', 'endocrine']
    },
    'gynecology': {
        'keywords': ['uterus', 'ovary', 'ovarian', 'menstrual', 'vaginal', 'cervical', 'endometriosis',
                    'pcos', 'fibroid', 'pregnancy', 'obstetric', 'gynecologic', 'vulva',
                    'menopause', 'dysmenorrhea', 'amenorrhea', 'pelvic', 'vaginitis'],
        'patterns': ['uterus', 'ovary', 'vagina', 'cervix', 'menstrual', 'gynecologic']
    },
    'urology': {
        'keywords': ['bladder', 'prostate', 'urinary', 'kidney stone', 'incontinence',
                    'urethral', 'testicular', 'penile', 'erectile', 'uti', 'cystitis',
                    'ureter', 'scrotum', 'epididymis', 'cryptorchidism'],
        'patterns': ['bladder', 'prostate', 'urinary', 'testicular', 'penile', 'urethral']
    },
    'ent-otolaryngology': {
        'keywords': ['ear', 'nose', 'throat', 'sinus', 'tonsil', 'larynx', 'pharynx',
                    'hearing', 'voice', 'vertigo', 'rhinitis', 'otitis', 'laryngitis',
                    'nasal', 'vocal', 'hoarse', 'tinnitus', 'eustachian', 'adenoid'],
        'patterns': ['ear ', 'nose', 'throat', 'sinus', 'nasal', 'vocal', 'laryn', 'pharyn']
    },
    'ophthalmology': {
        'keywords': ['eye', 'vision', 'retina', 'cornea', 'glaucoma', 'cataract', 'optic',
                    'conjunctivitis', 'ocular', 'visual', 'blindness', 'macular', 'iris',
                    'pupil', 'eyelid', 'strabismus', 'amblyopia', 'keratitis'],
        'patterns': ['eye', 'vision', 'retina', 'ocular', 'ophthalm', 'visual']
    },
    'hematology': {
        'keywords': ['blood', 'anemia', 'leukemia', 'lymphoma', 'hemophilia', 'coagulation',
                    'platelet', 'thrombosis', 'hematologic', 'bleeding', 'clotting',
                    'hemolytic', 'sickle cell', 'thalassemia'],
        'patterns': ['blood', 'anemia', 'hemato', 'platelet', 'coagulation']
    },
    'oncology': {
        'keywords': ['cancer', 'tumor', 'malignant', 'carcinoma', 'sarcoma', 'metasta',
                    'neoplasm', 'oncologic', 'chemotherapy', 'radiation', 'benign tumor'],
        'patterns': ['cancer', 'carcinoma', 'tumor', 'malignant', 'oncologic']
    },
    'rheumatology': {
        'keywords': ['arthritis', 'rheumat', 'lupus', 'autoimmune', 'inflammatory',
                    'connective tissue', 'vasculitis', 'sjogren', 'scleroderma', 'gout',
                    'fibromyalgia', 'polymyalgia'],
        'patterns': ['arthritis', 'rheumat', 'lupus', 'autoimmune']
    },
    'infectious-diseases': {
        'keywords': ['infection', 'viral', 'bacterial', 'fungal', 'sepsis', 'hiv', 'aids',
                    'hepatitis', 'tuberculosis', 'malaria', 'pneumonia', 'meningitis',
                    'abscess', 'cellulitis', 'impetigo', 'shingles', 'herpes', 'flu'],
        'patterns': ['infection', 'infectious', 'sepsis', 'abscess']
    },
    'allergy-immunology': {
        'keywords': ['allergy', 'allergic', 'immune', 'anaphylaxis', 'hypersensitivity',
                    'immunodeficiency', 'hay fever', 'urticaria', 'angioedema'],
        'patterns': ['allergy', 'allergic', 'immune', 'anaphyl']
    },
    'pediatrics': {
        'keywords': ['child', 'infant', 'pediatric', 'neonatal', 'developmental',
                    'growth', 'vaccination', 'congenital', 'newborn', 'juvenile'],
        'patterns': ['pediatric', 'infant', 'neonatal', 'child', 'congenital']
    }
}

# Specific disease-to-field mappings (overrides keyword matching)
SPECIFIC_MAPPINGS = {
    # ENT
    'vocal cord polyp': 'ent-otolaryngology',
    'sick sinus syndrome': 'cardiology',  # Not ENT!
    'tinnitus': 'ent-otolaryngology',
    'salivary gland disorder': 'ent-otolaryngology',

    # Gynecology/Urology
    'atrophic vaginitis': 'gynecology',
    'vaginitis': 'gynecology',
    'cryptorchidism': 'urology',

    # Neurology
    'transient ischemic attack': 'neurology',
    'headache after lumbar puncture': 'neurology',

    # Gastroenterology
    'pyloric stenosis': 'gastroenterology',

    # Endocrinology
    'metabolic disorder': 'endocrinology',
    'turner syndrome': 'endocrinology',

    # Orthopedics
    'injury to the knee': 'orthopedics',

    # Toxicology -> Infectious Diseases (closest match)
    'poisoning': 'infectious-diseases',
}


def calculate_confidence(disease_name, field, field_data):
    """Calculate confidence score for disease-field mapping"""
    disease_lower = disease_name.lower()

    # Check keywords
    keyword_matches = sum(1 for kw in field_data['keywords'] if kw in disease_lower)

    # Check patterns
    pattern_matches = sum(1 for pat in field_data['patterns'] if pat in disease_lower)

    total_matches = keyword_matches + (pattern_matches * 2)  # Patterns weighted more

    if total_matches == 0:
        return 0

    # Calculate confidence
    confidence = min(100, total_matches * 25 + 25)  # Base 25% + 25% per match

    return confidence


def map_disease_to_field(disease_name):
    """Map disease to medical field with high accuracy"""
    disease_lower = disease_name.lower()

    # Check specific mappings first
    for pattern, field in SPECIFIC_MAPPINGS.items():
        if pattern in disease_lower:
            return field, 95, []

    # Calculate scores for all fields
    scores = {}
    for field, field_data in FIELD_MAPPINGS.items():
        confidence = calculate_confidence(disease_name, field, field_data)
        if confidence > 0:
            scores[field] = confidence

    if not scores:
        # Default to general medicine
        return 'general-medicine', 60, []

    # Sort by confidence
    sorted_scores = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    best_field, best_confidence = sorted_scores[0]

    # Get alternatives
    alternatives = [
        {'field': field, 'confidence': conf}
        for field, conf in sorted_scores[1:3]
        if conf > 40
    ]

    return best_field, best_confidence, alternatives


def process_improved_mapping():
    """Create improved disease-field mappings"""
    print("🚀 Creating improved mappings...\n")

    csv_path = '../Disease and symptoms dataset.csv'

    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.reader(f)
        header = next(reader)

        disease_field_mapping = {}
        seen_diseases = set()
        high_confidence = 0
        medium_confidence = 0
        low_confidence = 0

        for row in reader:
            if not row:
                continue

            disease = row[0]

            if disease not in seen_diseases:
                seen_diseases.add(disease)

                field_slug, confidence, alternatives = map_disease_to_field(disease)

                disease_field_mapping[disease] = {
                    'disease': disease,
                    'field_slug': field_slug,
                    'confidence': confidence,
                    'alternatives': alternatives
                }

                if confidence >= 80:
                    high_confidence += 1
                elif confidence >= 60:
                    medium_confidence += 1
                else:
                    low_confidence += 1

        # Save improved mapping
        with open('disease_field_mapping.json', 'w') as f:
            json.dump(disease_field_mapping, f, indent=2)

        print(f"✅ Improved mapping complete!")
        print(f"\n📊 Confidence Distribution:")
        print(f"   - High (≥80%): {high_confidence} diseases")
        print(f"   - Medium (60-79%): {medium_confidence} diseases")
        print(f"   - Low (<60%): {low_confidence} diseases")
        print(f"\n💡 Accuracy: {(high_confidence/len(seen_diseases)*100):.1f}% high confidence")

        return disease_field_mapping


if __name__ == "__main__":
    mapping = process_improved_mapping()
