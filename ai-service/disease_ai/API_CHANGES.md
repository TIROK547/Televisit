# Disease AI v3.0 - API Changes & Safety Improvements

## ⚠️ BREAKING CHANGES

The Disease AI has been completely refactored for medical safety. The old `/predict` endpoint still works but returns the new format.

---

## New API Endpoint: `/triage`

### Request Format

```json
POST /triage
{
  "symptoms": ["fever", "vomiting"],
  "age": 25,  // optional
  "duration": "2 days",  // optional
  "context": {  // optional
    "recent_travel": "no",
    "sick_contacts": "yes"
  }
}
```

### Response Format (NEW)

```json
{
  "has_emergency_red_flags": false,
  "emergency_red_flags": [],

  "needs_more_info": true,
  "followup_questions": [
    "How high is your fever? (°C or °F)",
    "When did the symptoms start?",
    "Do you have severe headache or neck stiffness?",
    "Any confusion or difficulty thinking clearly?",
    "Any sensitivity to light?"
  ],

  "possible_conditions": [
    {
      "condition": "Viral Gastroenteritis",
      "likelihood": "moderate",
      "likelihood_label": "Possible",
      "reasoning": "Matches some typical symptoms, requires further evaluation",
      "field_slug": "gastroenterology",
      "field_name": "Gastroenterology",
      "severity": "self_care",
      "requires_emergency_symptoms": false,
      "missing_criteria": null
    },
    {
      "condition": "Food Poisoning",
      "likelihood": "moderate",
      "likelihood_label": "Possible",
      "reasoning": "Possible but unlikely given current symptoms",
      "field_slug": "gastroenterology",
      "field_name": "Gastroenterology",
      "severity": "self_care",
      "requires_emergency_symptoms": false,
      "missing_criteria": null
    }
  ],

  "severity_level": "self_care",
  "recommendation": "To provide better guidance, please answer a few more questions.",
  "symptoms_analyzed": ["fever", "vomiting"],
  "confidence_note": "This assessment is for guidance only and is not a medical diagnosis. With limited symptoms, additional information would improve accuracy. Always consult a healthcare provider for medical advice."
}
```

---

## Key Safety Improvements

### 1. ✅ Emergency Red Flag Detection

Automatically detects dangerous symptoms:
```json
{
  "has_emergency_red_flags": true,
  "emergency_red_flags": ["severe chest pain", "difficulty breathing"],
  "recommendation": "⚠️ Seek immediate medical attention..."
}
```

### 2. ✅ Follow-Up Questions

No more jumping to conclusions with 2 symptoms:
```json
{
  "needs_more_info": true,
  "followup_questions": [
    "Do you have severe headache with neck stiffness?",
    "Are you sensitive to bright lights?",
    "Is there any confusion or difficulty thinking clearly?"
  ]
}
```

### 3. ✅ Likelihood Categories (Not Percentages)

**OLD (Dangerous):**
```json
"confidence": 0.067  // What does 6.7% mean??
```

**NEW (Safe):**
```json
{
  "likelihood": "low",
  "likelihood_label": "Unlikely",
  "reasoning": "Likelihood is low because key warning signs for meningitis are not present. Need 2 red flag symptoms, only 0 present"
}
```

### 4. ✅ Severity Levels

Three clear levels:
- 🟢 `"self_care"` - May not require immediate medical attention
- 🟡 `"monitor"` - See doctor if persists/worsens
- 🔴 `"urgent"` - Seek immediate care

### 5. ✅ Emergency Gates

Serious diseases like **meningitis** will NOT appear unless:

```
fever + vomiting + (stiff neck OR severe headache OR confusion OR rash)
```

**Example - Meningitis Blocked:**
```json
{
  "condition": "Meningitis",
  "likelihood": "very_low",
  "reasoning": "Likelihood is low because key warning signs for meningitis are not present. Need 2 red flag symptoms, only 0 present",
  "requires_emergency_symptoms": true,
  "missing_criteria": "Need 2 red flag symptoms, only 0 present"
}
```

---

## Disease-Specific Gates

### Meningitis
**Requires:** fever + headache + **2 or more of:**
- Stiff neck
- Severe headache
- Confusion
- Light sensitivity
- Rash

### Heart Attack
**Requires:** chest pain + **1 or more of:**
- Severe/crushing chest pain
- Pain radiating to arm/jaw
- Shortness of breath
- Sweating

### Stroke
**Requires:** **1 or more of:**
- Facial drooping
- Arm weakness
- Slurred speech
- Sudden severe headache

### Appendicitis
**Requires:** abdominal pain + **2 or more of:**
- Pain in right lower abdomen
- Pain when pressing abdomen
- Fever
- Vomiting

---

## Comparison: Old vs New

### Example Input
```json
{
  "symptoms": ["fever", "vomiting"]
}
```

### OLD Response ❌
```json
{
  "top_predictions": [
    {
      "disease": "Meningitis",
      "confidence": 0.067,  // DANGEROUS!
      "is_critical": true
    }
  ]
}
```
**Problems:**
- Meningitis shown with weak evidence
- No follow-up questions
- Misleading confidence number
- No reasoning

### NEW Response ✅
```json
{
  "has_emergency_red_flags": false,
  "needs_more_info": true,
  "followup_questions": [
    "Do you have severe headache or neck stiffness?",
    "Any confusion or difficulty thinking clearly?",
    "Any sensitivity to light?"
  ],
  "possible_conditions": [
    {
      "condition": "Viral Gastroenteritis",
      "likelihood": "moderate",
      "reasoning": "Matches some typical symptoms",
      "severity": "self_care"
    }
  ],
  "recommendation": "To provide better guidance, please answer a few more questions.",
  "confidence_note": "With limited symptoms, additional information would improve accuracy."
}
```
**Improvements:**
- ✅ Meningitis excluded (missing criteria)
- ✅ Follow-up questions asked
- ✅ Clear likelihood categories
- ✅ Clinical reasoning provided
- ✅ Safe recommendations

---

## Frontend Integration

### Old Code (UNSAFE)
```typescript
const result = await api.post('/predict', { symptoms });
if (result.top_predictions[0].is_critical) {
  // DANGER: showing "urgent" with 6.7% confidence
  showUrgent(result.top_predictions[0].disease);
}
```

### New Code (SAFE)
```typescript
const result = await api.post('/triage', { symptoms });

// 1. Check emergency red flags first
if (result.has_emergency_red_flags) {
  return showEmergencyAlert(result.emergency_red_flags);
}

// 2. Ask follow-up questions if needed
if (result.needs_more_info) {
  return showFollowUpQuestions(result.followup_questions);
}

// 3. Show conditions with proper context
result.possible_conditions.forEach(condition => {
  showCondition({
    name: condition.condition,
    likelihood: condition.likelihood_label,  // "Unlikely", "Possible", "Likely"
    reasoning: condition.reasoning,
    severity: condition.severity  // Color-code: green/yellow/red
  });
});

// 4. Show overall recommendation
showRecommendation(result.recommendation);
```

---

## Migration Guide

### Step 1: Update API Calls

**Before:**
```typescript
POST /predict
{ "symptoms": ["fever", "vomiting"] }
```

**After:**
```typescript
POST /triage
{
  "symptoms": ["fever", "vomiting"],
  "age": 25,  // add if available
  "duration": "2 days"  // add if available
}
```

### Step 2: Handle Follow-Up Questions

```typescript
if (response.needs_more_info) {
  // Show follow-up question UI
  const answers = await askUserQuestions(response.followup_questions);

  // Re-submit with more info
  const updatedResult = await api.post('/triage', {
    symptoms: [...previousSymptoms, ...newSymptoms],
    age: answers.age,
    duration: answers.duration
  });
}
```

### Step 3: Update UI Display

```typescript
// Replace confidence percentage
- <span>{(condition.confidence * 100).toFixed(1)}%</span>

// With likelihood label
+ <span>{condition.likelihood_label}</span>  // "Unlikely", "Possible", "Likely"
+ <p className="reasoning">{condition.reasoning}</p>
```

### Step 4: Severity-Based Styling

```typescript
const severityColors = {
  'self_care': 'green',
  'monitor': 'yellow',
  'urgent': 'red'
};

<div className={`severity-${condition.severity}`}>
  {condition.severity === 'urgent' && '🔴'}
  {condition.severity === 'monitor' && '🟡'}
  {condition.severity === 'self_care' && '🟢'}
</div>
```

---

## Testing the New API

### Test 1: Insufficient Symptoms
```bash
curl -X POST http://localhost:8001/triage \
  -H "Content-Type: application/json" \
  -d '{"symptoms": ["fever", "vomiting"]}'
```

**Expected:**
- `needs_more_info: true`
- Follow-up questions shown
- No meningitis in results (insufficient evidence)

### Test 2: Emergency Symptoms
```bash
curl -X POST http://localhost:8001/triage \
  -H "Content-Type: application/json" \
  -d '{"symptoms": ["severe chest pain", "shortness of breath"]}'
```

**Expected:**
- `has_emergency_red_flags: true`
- `severity_level: "urgent"`
- Emergency recommendation

### Test 3: Complete Meningitis Criteria
```bash
curl -X POST http://localhost:8001/triage \
  -H "Content-Type: application/json" \
  -d '{"symptoms": ["fever", "severe headache", "stiff neck", "light sensitivity"]}'
```

**Expected:**
- Meningitis shown with `likelihood: "high"`
- `severity_level: "urgent"`
- Warning signs in reasoning

---

## Error Handling

### No Symptoms
```json
{
  "detail": "No symptoms provided"
}
```

### Invalid Symptoms
```json
{
  "detail": "No valid symptoms found"
}
```

### Model Not Loaded
```json
{
  "detail": "Model not loaded"
}
```

---

## Production Checklist

- [ ] Update frontend to use `/triage` endpoint
- [ ] Implement follow-up question flow
- [ ] Replace confidence % with likelihood labels
- [ ] Add severity color coding (green/yellow/red)
- [ ] Show clinical reasoning text
- [ ] Display emergency red flag alerts
- [ ] Add disclaimer: "Not a medical diagnosis"
- [ ] Test emergency symptom flows
- [ ] Test insufficient symptom flows
- [ ] Legal review of all user-facing text

---

## Support

For questions or issues with the new API:
1. Check this documentation
2. Review `triage_engine.py` for medical logic
3. Test with example requests above
4. Contact development team

**Version:** 3.0.0
**Last Updated:** 2024-12-14
**Status:** Production-Ready with Medical Safety
