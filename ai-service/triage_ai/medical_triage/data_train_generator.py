
import json
import random
from typing import List, Dict, Set
from itertools import combinations

def load_expanded_medical_data(filepath: str = "data/expanded_medical_data.json") -> Dict:
    """Load fields and symptoms from JSON file"""
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

def get_available_languages(data: Dict) -> List[str]:
    """Get all available languages from the data"""
    if not data['fields']:
        return []
    
    # Get languages from the first field's names
    return list(data['fields'][0]['names'].keys())

def generate_symptom_combinations(symptoms: List[Dict], language: str, 
                                 min_symptoms: int = 2, max_symptoms: int = 5) -> List[str]:
    """
    Generate all realistic symptom combinations for a given language
    
    Args:
        symptoms: List of symptom dictionaries
        language: Target language code
        min_symptoms: Minimum number of symptoms to combine
        max_symptoms: Maximum number of symptoms to combine
    
    Returns:
        List of symptom combination strings
    """
    combinations_list = []
    
    # Generate combinations of different lengths
    for num_symptoms in range(min_symptoms, min(max_symptoms + 1, len(symptoms) + 1)):
        for combo in combinations(symptoms, num_symptoms):
            # Get symptoms in the target language
            symptom_texts = [s[language] for s in combo if language in s]
            
            if len(symptom_texts) == num_symptoms:
                # Different separators for different languages
                if language in ['farsi', 'arabic']:
                    separator = '، '
                else:
                    separator = ', '
                
                combinations_list.append(separator.join(symptom_texts))
    
    return combinations_list

def add_variations(symptom_text: str, language: str) -> List[str]:
    """
    Add natural language variations to symptoms
    
    Args:
        symptom_text: Original symptom combination
        language: Language code
    
    Returns:
        List of variations including the original
    """
    variations = [symptom_text]
    
    # English variations
    if language == 'english':
        prefixes = [
            "I have ",
            "experiencing ",
            "suffering from ",
            "feeling ",
            "patient has ",
            "presenting with "
        ]
        for prefix in prefixes:
            variations.append(prefix + symptom_text)
    
    # Farsi variations
    elif language == 'farsi':
        prefixes = [
            "من دچار ",
            "بیمار دارای ",
            "احساس ",
            "علائم شامل "
        ]
        for prefix in prefixes:
            variations.append(prefix + symptom_text)
    
    # Arabic variations
    elif language == 'arabic':
        prefixes = [
            "أعاني من ",
            "لدي ",
            "المريض يعاني من ",
            "الأعراض تشمل "
        ]
        for prefix in prefixes:
            variations.append(prefix + symptom_text)
    
    return variations

def generate_comprehensive_training_data(
    fields_data: Dict,
    languages: List[str] = None,
    samples_per_combination: int = 1,
    add_language_variations: bool = True,
    max_combinations_per_field: int = 1000
) -> List[Dict]:
    """
    Generate comprehensive training data with maximum coverage
    
    Args:
        fields_data: Data loaded from expanded_medical_data.json
        languages: List of languages to generate for (None = all available)
        samples_per_combination: How many variations per combination
        add_language_variations: Whether to add natural language variations
        max_combinations_per_field: Maximum combinations per field (to avoid explosion)
    
    Returns:
        List of training examples
    """
    training_data = []
    
    # Get available languages
    available_languages = get_available_languages(fields_data)
    if languages is None:
        languages = available_languages
    else:
        # Filter to only available languages
        languages = [l for l in languages if l in available_languages]
    
    print(f"Generating data for languages: {languages}")
    print(f"Number of fields: {len(fields_data['fields'])}")
    
    for field in fields_data['fields']:
        field_id = field['id']
        symptoms = field['symptoms']
        
        print(f"\nProcessing field: {field_id}")
        print(f"  Number of symptoms: {len(symptoms)}")
        
        for language in languages:
            field_name = field['names'].get(language, field['names']['english'])
            
            # Generate all symptom combinations
            combinations_list = generate_symptom_combinations(symptoms, language)
            
            # Limit combinations if too many
            if len(combinations_list) > max_combinations_per_field:
                combinations_list = random.sample(combinations_list, max_combinations_per_field)
            
            print(f"  {language}: {len(combinations_list)} combinations")
            
            for symptom_combo in combinations_list:
                # Add base combination
                training_data.append({
                    "symptoms": symptom_combo,
                    "field": field_name,
                    "field_id": field_id,
                    "language": language
                })
                
                # Add variations if enabled
                if add_language_variations:
                    variations = add_variations(symptom_combo, language)
                    for variation in variations[1:]:  # Skip first (original)
                        training_data.append({
                            "symptoms": variation,
                            "field": field_name,
                            "field_id": field_id,
                            "language": language
                        })
    
    return training_data

def balance_dataset(data: List[Dict], samples_per_field: int = None) -> List[Dict]:
    """
    Balance dataset so each field has similar number of examples
    
    Args:
        data: Training data
        samples_per_field: Target number of samples per field (None = use minimum)
    
    Returns:
        Balanced dataset
    """
    # Group by field
    field_groups = {}
    for item in data:
        field = item['field']
        if field not in field_groups:
            field_groups[field] = []
        field_groups[field].append(item)
    
    # Determine target size
    if samples_per_field is None:
        samples_per_field = min(len(items) for items in field_groups.values())
    
    # Sample from each field
    balanced_data = []
    for field, items in field_groups.items():
        if len(items) <= samples_per_field:
            balanced_data.extend(items)
        else:
            balanced_data.extend(random.sample(items, samples_per_field))
    
    random.shuffle(balanced_data)
    return balanced_data

def save_training_data(data: List[Dict], filename: str = "training_data.json"):
    """Save training data to JSON file"""
    with open(filename, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    
    # Print statistics
    total = len(data)
    by_language = {}
    by_field = {}
    
    for item in data:
        lang = item['language']
        field = item['field']
        
        by_language[lang] = by_language.get(lang, 0) + 1
        by_field[field] = by_field.get(field, 0) + 1
    
    print(f"\n{'='*60}")
    print(f"✓ Generated {total} training examples")
    print(f"✓ Saved to {filename}")
    print(f"\nBreakdown by language:")
    for lang, count in sorted(by_language.items()):
        print(f"  {lang}: {count} examples ({count/total*100:.1f}%)")
    
    print(f"\nBreakdown by field:")
    for field, count in sorted(by_field.items()):
        print(f"  {field}: {count} examples ({count/total*100:.1f}%)")
    print(f"{'='*60}")

def main():
    """Main function to generate training data"""
    
    # Load fields and symptoms
    print("Loading fields and symptoms...")
    fields_data = load_expanded_medical_data("data/expanded_medical_data.json")
    
    # Generate comprehensive training data
    print("\nGenerating training data...")
    training_data = generate_comprehensive_training_data(
        fields_data,
        languages=['english', 'farsi', 'arabic', 'turkish'],  # Specify languages you want
        add_language_variations=True,
        max_combinations_per_field=500  # Adjust based on your needs
    )
    
    print(f"\nGenerated {len(training_data)} examples before balancing")
    
    # Optional: Balance the dataset
    # training_data = balance_dataset(training_data, samples_per_field=1000)
    
    # Shuffle the data
    random.shuffle(training_data)
    
    # Save to file
    save_training_data(training_data, "data/training_data.json")
    
    print("\n✅ Training data generation complete!")
    print("\nNext steps:")
    print("1. Review the generated data in data/training_data.json")
    print("2. Add more symptoms to data/expanded_medical_data.json if needed")
    print("3. Run: python ml/train.py")

if __name__ == "__main__":
    main()