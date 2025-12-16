"""
Medical Triage Engine with Safety Gates
Implements clinical reasoning and emergency screening
"""
from typing import List, Dict, Set, Optional, Tuple
from enum import Enum


class SeverityLevel(str, Enum):
    """Severity classification levels"""
    SELF_CARE = "self_care"  # 🟢 Green
    MONITOR = "monitor"      # 🟡 Yellow
    URGENT = "urgent"        # 🔴 Red


class LikelihoodLevel(str, Enum):
    """Evidence-based likelihood categories"""
    VERY_LOW = "very_low"
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    VERY_HIGH = "very_high"


# Emergency red-flag symptoms that require immediate care
EMERGENCY_RED_FLAGS = {
    'severe chest pain', 'difficulty breathing', 'shortness of breath',
    'severe headache', 'sudden severe headache', 'worst headache of life',
    'confusion', 'altered mental status', 'loss of consciousness',
    'severe bleeding', 'uncontrollable bleeding',
    'severe abdominal pain', 'sudden severe abdominal pain',
    'severe allergic reaction', 'difficulty swallowing',
    'seizure', 'convulsions',
    'stroke symptoms', 'facial drooping', 'arm weakness', 'slurred speech',
    'suicidal thoughts', 'thoughts of self-harm',
    'severe trauma', 'major injury',
    'high fever with rash', 'purple rash'
}


# Disease-specific emergency criteria
# Format: disease_name -> {required_symptoms, red_flag_symptoms, min_symptom_count}
EMERGENCY_GATES = {
    'meningitis': {
        'base_symptoms': {'fever', 'headache'},
        'red_flags': {'stiff neck', 'neck stiffness', 'severe headache',
                     'confusion', 'light sensitivity', 'photophobia',
                     'rash', 'purple rash', 'altered mental status'},
        'min_red_flags': 2,  # Need at least 2 red flags
        'questions': [
            "Do you have severe headache with neck stiffness?",
            "Are you sensitive to bright lights?",
            "Is there any confusion or difficulty thinking clearly?",
            "Do you have a rash, especially purple spots?",
            "When did the symptoms start? (sudden onset is more concerning)"
        ]
    },
    'heart attack': {
        'base_symptoms': {'chest pain'},
        'red_flags': {'severe chest pain', 'chest pressure',
                     'shortness of breath', 'pain radiating to arm',
                     'pain radiating to jaw', 'sweating', 'nausea'},
        'min_red_flags': 1,
        'questions': [
            "Is the chest pain severe or crushing?",
            "Does the pain spread to your arm, neck, or jaw?",
            "Are you short of breath?",
            "Are you sweating or feeling nauseous?"
        ]
    },
    'stroke': {
        'base_symptoms': {'headache', 'weakness'},
        'red_flags': {'sudden weakness', 'facial drooping',
                     'arm weakness', 'slurred speech',
                     'difficulty speaking', 'vision changes',
                     'sudden severe headache', 'loss of balance'},
        'min_red_flags': 1,
        'questions': [
            "Is one side of your face drooping?",
            "Can you raise both arms evenly?",
            "Is your speech slurred or difficult to understand?",
            "Did these symptoms come on suddenly?"
        ]
    },
    'appendicitis': {
        'base_symptoms': {'abdominal pain', 'stomach pain'},
        'red_flags': {'severe abdominal pain', 'pain in right lower abdomen',
                     'pain that moves to right side', 'fever', 'vomiting',
                     'pain when pressing abdomen'},
        'min_red_flags': 2,
        'questions': [
            "Is the pain in the lower right side of your abdomen?",
            "Does the pain get worse when you move or cough?",
            "Did the pain start around your belly button and move to the right side?",
            "Do you have fever along with the pain?"
        ]
    }
}


# Follow-up question sets based on symptom combinations
FOLLOWUP_QUESTIONS = {
    ('fever', 'vomiting'): [
        "How high is your fever? (°C or °F)",
        "When did the symptoms start?",
        "Do you have severe headache or neck stiffness?",
        "Any confusion or difficulty thinking clearly?",
        "Any sensitivity to light?",
        "Do you have diarrhea as well?",
        "Any recent travel or sick contacts?",
        "How old are you?"
    ],
    ('fever', 'cough'): [
        "How long have you had these symptoms?",
        "Is the cough dry or producing mucus?",
        "Do you have shortness of breath?",
        "Any chest pain when breathing?",
        "Have you been around anyone with similar symptoms?",
        "Do you have underlying health conditions?"
    ],
    ('headache', 'fever'): [
        "Is this the worst headache you've ever had?",
        "Did it come on suddenly or gradually?",
        "Do you have neck stiffness?",
        "Any sensitivity to light?",
        "Any confusion or changes in thinking?",
        "Any rash?",
        "Where exactly is the headache located?"
    ],
    ('chest pain',): [
        "Is the pain severe?",
        "Does it feel like pressure or squeezing?",
        "Does the pain spread to your arm, jaw, or back?",
        "Are you short of breath?",
        "Are you sweating?",
        "Did it come on with physical activity?",
        "Do you have a history of heart problems?"
    ],
    ('abdominal pain',): [
        "Where exactly is the pain? (upper, lower, left, right)",
        "Is it constant or does it come and go?",
        "How severe is it on a scale of 1-10?",
        "When did it start?",
        "Does it get worse with movement?",
        "Any vomiting, fever, or diarrhea?",
        "When was your last bowel movement?"
    ]
}


# Symptom combinations that should NOT trigger serious diseases without more info
INSUFFICIENT_FOR_SERIOUS = {
    'meningitis': [
        {'fever', 'vomiting'},  # Too common, need more
        {'headache', 'fever'},  # Too common, need more
        {'headache'},           # Way too common
        {'fever'},             # Way too common
    ],
    'heart attack': [
        {'chest pain'},        # Need severity/radiation info
        {'shortness of breath'}, # Too non-specific
    ],
    'stroke': [
        {'headache'},          # Too common
        {'dizziness'},         # Too common
    ]
}


class TriageEngine:
    """Medical triage logic with safety gates"""

    def __init__(self):
        self.emergency_gates = EMERGENCY_GATES
        self.followup_questions = FOLLOWUP_QUESTIONS

    def check_emergency_red_flags(self, symptoms: Set[str]) -> Tuple[bool, List[str]]:
        """
        Check for immediate emergency red flags
        Returns: (is_emergency, matched_red_flags)
        """
        matched_flags = []
        symptoms_lower = {s.lower() for s in symptoms}

        for red_flag in EMERGENCY_RED_FLAGS:
            if red_flag.lower() in symptoms_lower:
                matched_flags.append(red_flag)

        return len(matched_flags) > 0, matched_flags

    def check_disease_gate(self, disease: str, symptoms: Set[str]) -> Dict:
        """
        Check if a disease meets its emergency criteria
        Returns gate status and required follow-up questions
        """
        disease_lower = disease.lower()
        symptoms_lower = {s.lower() for s in symptoms}

        if disease_lower not in self.emergency_gates:
            # No special gate, allow through
            return {
                'allowed': True,
                'reason': 'no_gate',
                'questions': []
            }

        gate = self.emergency_gates[disease_lower]

        # Check base symptoms
        base_present = gate['base_symptoms'].intersection(symptoms_lower)
        if not base_present:
            return {
                'allowed': False,
                'reason': 'missing_base_symptoms',
                'questions': []
            }

        # Check red flags
        red_flags_present = gate['red_flags'].intersection(symptoms_lower)
        min_required = gate.get('min_red_flags', 1)

        if len(red_flags_present) < min_required:
            return {
                'allowed': False,
                'reason': 'insufficient_red_flags',
                'questions': gate['questions'],
                'missing_criteria': f"Need {min_required} red flag symptoms, only {len(red_flags_present)} present"
            }

        return {
            'allowed': True,
            'reason': 'criteria_met',
            'red_flags': list(red_flags_present),
            'questions': []
        }

    def should_ask_followup(self, symptoms: Set[str]) -> Tuple[bool, List[str]]:
        """
        Determine if follow-up questions are needed
        Returns: (needs_followup, questions)
        """
        symptoms_lower = {s.lower() for s in symptoms}

        # Check for matching question sets
        for symptom_combo, questions in self.followup_questions.items():
            symptom_combo_set = set(symptom_combo)
            if symptom_combo_set.issubset(symptoms_lower):
                return True, questions

        # If few symptoms, always ask for more
        if len(symptoms) <= 2:
            return True, [
                "How long have you had these symptoms?",
                "Have the symptoms gotten worse or stayed the same?",
                "Do you have any other symptoms?",
                "How old are you?",
                "Do you have any existing medical conditions?"
            ]

        return False, []

    def classify_severity(self, disease: str, confidence: float,
                         symptoms: Set[str], is_critical: bool) -> SeverityLevel:
        """
        Classify the severity level based on multiple factors
        """
        disease_lower = disease.lower()
        symptoms_lower = {s.lower() for s in symptoms}

        # Emergency red flags = always urgent
        has_red_flags, _ = self.check_emergency_red_flags(symptoms)
        if has_red_flags:
            return SeverityLevel.URGENT

        # Critical diseases with criteria met = urgent
        if is_critical:
            gate_result = self.check_disease_gate(disease, symptoms)
            if gate_result['allowed']:
                return SeverityLevel.URGENT

        # High confidence critical disease = monitor closely
        if is_critical and confidence > 0.3:
            return SeverityLevel.MONITOR

        # Low confidence or common conditions = self-care
        if confidence < 0.1:
            return SeverityLevel.SELF_CARE

        # Moderate confidence = monitor
        if confidence < 0.3:
            return SeverityLevel.SELF_CARE

        return SeverityLevel.MONITOR

    def calculate_likelihood(self, confidence: float,
                            criteria_met: bool,
                            symptom_count: int) -> LikelihoodLevel:
        """
        Convert confidence to evidence-based likelihood
        """
        # If criteria not met for serious conditions, likelihood is very low
        if not criteria_met and confidence < 0.15:
            return LikelihoodLevel.VERY_LOW

        # More symptoms = more reliable
        if symptom_count <= 2:
            # Unreliable with few symptoms
            if confidence < 0.15:
                return LikelihoodLevel.VERY_LOW
            elif confidence < 0.30:
                return LikelihoodLevel.LOW
            else:
                return LikelihoodLevel.MODERATE

        # Standard confidence mapping (with more symptoms)
        if confidence < 0.10:
            return LikelihoodLevel.VERY_LOW
        elif confidence < 0.20:
            return LikelihoodLevel.LOW
        elif confidence < 0.40:
            return LikelihoodLevel.MODERATE
        elif confidence < 0.60:
            return LikelihoodLevel.HIGH
        else:
            return LikelihoodLevel.VERY_HIGH

    def generate_reasoning(self, disease: str, symptoms: Set[str],
                          likelihood: LikelihoodLevel,
                          severity: SeverityLevel,
                          gate_result: Dict) -> str:
        """
        Generate human-readable clinical reasoning
        """
        disease_lower = disease.lower()

        # If criteria not met
        if not gate_result['allowed']:
            if gate_result['reason'] == 'insufficient_red_flags':
                return f"Likelihood is low because key warning signs for {disease} are not present. {gate_result.get('missing_criteria', '')}"
            elif gate_result['reason'] == 'missing_base_symptoms':
                return f"Does not match typical pattern for {disease}"

        # If criteria met
        if gate_result['allowed'] and gate_result['reason'] == 'criteria_met':
            red_flags = gate_result.get('red_flags', [])
            return f"Warning signs present: {', '.join(red_flags)}. Immediate evaluation recommended."

        # Standard reasoning
        if likelihood == LikelihoodLevel.VERY_LOW:
            return "Symptoms do not strongly match this condition"
        elif likelihood == LikelihoodLevel.LOW:
            return "Possible but unlikely given current symptoms"
        elif likelihood == LikelihoodLevel.MODERATE:
            return "Matches some typical symptoms, requires further evaluation"
        elif likelihood == LikelihoodLevel.HIGH:
            return "Symptoms strongly suggest this condition"
        else:
            return "Very likely based on reported symptoms"

    def format_severity_message(self, severity: SeverityLevel,
                                has_questions: bool) -> str:
        """
        Generate user-facing severity recommendation
        """
        if severity == SeverityLevel.URGENT:
            return "⚠️ Seek immediate medical attention. Some symptoms may indicate a serious condition requiring urgent care."

        elif severity == SeverityLevel.MONITOR:
            if has_questions:
                return "Please answer additional questions to better assess your situation."
            return "Consider seeing a healthcare provider if symptoms persist or worsen."

        else:  # SELF_CARE
            if has_questions:
                return "To provide better guidance, please answer a few more questions."
            return "These symptoms may not require immediate medical attention, but monitor your condition."
