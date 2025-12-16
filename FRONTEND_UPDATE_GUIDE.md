# Frontend Update Guide - Safe AI Integration

## ❌ Current Frontend (UNSAFE)

Your current `AIAssistedBooking.tsx` has these problems:

1. **Shows confidence %** (line 399, 418)
   ```typescript
   confidence: {(prediction.confidence * 100).toFixed(1)}%  // DANGEROUS!
   ```

2. **No follow-up questions** - jumps straight to results

3. **"Urgent Attention Recommended"** shown too easily

4. **No clinical reasoning** - users don't understand why

5. **Uses old `/ai-predict/` endpoint**

---

## ✅ What Needs to Change

### 1. **Update API Endpoint**

**OLD:**
```typescript
const response = await api.post('/appointments/ai-predict/', {
  symptoms: selectedSymptoms
});
```

**NEW:**
```typescript
const response = await api.post('/appointments/ai-triage/', {
  symptoms: selectedSymptoms,
  age: userAge,  // optional
  duration: "2 days"  // optional
});
```

### 2. **Add Follow-Up Question Step**

Add a new step between analyzing and results:

```typescript
type Step = 'input' | 'analyzing' | 'followup' | 'results';  // Add 'followup'

// After analyzing, check if questions needed:
if (triageResult.needs_more_info) {
  setStep('followup');  // NEW STEP
} else {
  setStep('results');
}
```

### 3. **Replace Confidence % with Likelihood Labels**

**OLD (Misleading):**
```tsx
<p>Confidence: {(confidence * 100).toFixed(1)}%</p>  // 6.7%
```

**NEW (Safe):**
```tsx
<span className={getLikelihoodColor(condition.likelihood)}>
  {condition.likelihood_label}  // "Unlikely", "Possible", "Likely"
</span>
```

### 4. **Add Severity Color Coding**

```tsx
const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'urgent':
      return 'bg-red-100 text-red-800 border-red-300';  // 🔴 Red
    case 'monitor':
      return 'bg-yellow-100 text-yellow-800 border-yellow-300';  // 🟡 Yellow
    case 'self_care':
    default:
      return 'bg-green-100 text-green-800 border-green-300';  // 🟢 Green
  }
};
```

### 5. **Show Clinical Reasoning**

```tsx
<div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
  <p className="text-sm font-semibold text-blue-900">
    Clinical Reasoning:
  </p>
  <p className="text-sm text-blue-800">
    {condition.reasoning}
  </p>
</div>
```

### 6. **Emergency Red Flags Alert**

```tsx
{has_emergency_red_flags && (
  <div className="bg-red-50 border-2 border-red-300 rounded-xl p-6 animate-pulse">
    <h3>⚠️ Emergency Symptoms Detected</h3>
    <ul>
      {emergency_red_flags.map(flag => (
        <li key={flag}>{flag}</li>
      ))}
    </ul>
    <button onClick={() => router.push('/emergency')}>
      🚨 Emergency Booking Now
    </button>
  </div>
)}
```

---

## 📋 Step-by-Step Implementation

### Step 1: Update Type Definitions

```typescript
// NEW response types
interface ConditionAssessment {
  condition: string;
  likelihood: 'very_low' | 'low' | 'moderate' | 'high' | 'very_high';
  likelihood_label: string;  // "Unlikely", "Possible", "Likely"
  reasoning: string;  // NEW: Clinical reasoning
  field_slug: string;
  field_name: string;
  severity: 'self_care' | 'monitor' | 'urgent';  // NEW: Severity level
  requires_emergency_symptoms: boolean;  // NEW: Safety gate
  missing_criteria?: string;  // NEW: What's missing
  category?: Category;
}

interface TriageResponse {
  has_emergency_red_flags: boolean;  // NEW
  emergency_red_flags: string[];  // NEW
  needs_more_info: boolean;  // NEW
  followup_questions: string[];  // NEW
  possible_conditions: ConditionAssessment[];
  severity_level: 'self_care' | 'monitor' | 'urgent';  // NEW
  recommendation: string;  // NEW
  symptoms_analyzed: string[];
  confidence_note: string;  // NEW: Disclaimer
}
```

### Step 2: Add Follow-Up Question UI

```tsx
// NEW STEP: Follow-up questions
if (step === 'followup' && analysis) {
  return (
    <div className="max-w-3xl mx-auto">
      <h1>We need more information</h1>
      <p>{analysis.recommendation}</p>

      {analysis.followup_questions.map((question, i) => (
        <div key={i}>
          <label>{i + 1}. {question}</label>
          <input
            type="text"
            placeholder="Your answer..."
            value={followupAnswers[question] || ''}
            onChange={(e) => setFollowupAnswers({
              ...followupAnswers,
              [question]: e.target.value
            })}
          />
        </div>
      ))}

      <button onClick={handleFollowupSubmit}>
        Continue with Assessment
      </button>
    </div>
  );
}
```

### Step 3: Update Results Display

```tsx
// Results with NEW SAFE FORMAT
{possible_conditions.map(condition => (
  <div className={`border-2 ${
    condition.severity === 'urgent' ? 'border-red-200' :
    condition.severity === 'monitor' ? 'border-yellow-200' :
    'border-green-200'
  }`}>
    <h3>{condition.condition}</h3>

    {/* Severity Badge with Icon */}
    <span className={getSeverityColor(condition.severity)}>
      {getSeverityIcon(condition.severity)}
      {condition.severity === 'urgent' && 'URGENT'}
      {condition.severity === 'monitor' && 'MONITOR'}
      {condition.severity === 'self_care' && 'LOW RISK'}
    </span>

    {/* Likelihood (NO PERCENTAGE!) */}
    <div>
      <span>Likelihood:</span>
      <span className={getLikelihoodColor(condition.likelihood)}>
        {condition.likelihood_label}
      </span>
    </div>

    {/* Clinical Reasoning */}
    <div className="bg-blue-50 p-3">
      <p className="font-bold">Clinical Reasoning:</p>
      <p>{condition.reasoning}</p>
    </div>

    {/* Missing Criteria Warning */}
    {condition.requires_emergency_symptoms && (
      <div className="bg-yellow-50 p-3">
        <p>⚠️ Additional symptoms needed:</p>
        <p>{condition.missing_criteria}</p>
      </div>
    )}
  </div>
))}
```

---

## 🎨 Visual Examples

### OLD Display (Dangerous):
```
Meningitis
Confidence: 6.7%  ← SCARY but meaningless!
⚠️ Critical
```

### NEW Display (Safe):
```
🟢 Viral Gastroenteritis
Likelihood: Possible  ← Clear, evidence-based
Clinical Reasoning: Matches some typical symptoms, but key warning signs
for more serious conditions (like meningitis) are not present.
```

---

## 🔧 Backend Route Update

Update your Django view to use the new triage endpoint:

```python
# appointments/views.py

from django.conf import settings
import requests

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def ai_triage(request):
    """Safe AI triage with follow-up questions"""
    symptoms = request.data.get('symptoms', [])
    age = request.data.get('age')
    duration = request.data.get('duration')

    # Call Disease AI triage endpoint
    response = requests.post(
        f"{settings.AI_DISEASE_SERVICE_URL}/triage",
        json={
            'symptoms': symptoms,
            'age': age,
            'duration': duration
        },
        timeout=10
    )

    # Add category info for each condition
    triage_data = response.json()
    for condition in triage_data['possible_conditions']:
        # Look up matching category from database
        category = Category.objects.filter(
            slug=condition['field_slug']
        ).first()

        if category:
            condition['category'] = {
                'id': str(category.id),
                'name': category.name,
                'name_fa': category.name_fa,
                'slug': category.slug,
                'icon': category.icon,
                'doctors_count': category.doctors.count()
            }
        else:
            condition['category'] = None

    return Response(triage_data)
```

Add to `urls.py`:
```python
path('ai-triage/', views.ai_triage, name='ai-triage'),
```

---

## ✅ Testing Checklist

After implementing:

- [ ] Test with 2 symptoms (should ask follow-up questions)
- [ ] Test emergency symptoms (should show red flags)
- [ ] Test meningitis criteria (should be blocked without red flags)
- [ ] Verify NO confidence percentages shown
- [ ] Verify likelihood labels displayed (Unlikely/Possible/Likely)
- [ ] Verify clinical reasoning shown for each condition
- [ ] Verify severity color coding (green/yellow/red)
- [ ] Verify medical disclaimer shown

---

## 🚀 Quick Start

I've created a starter file at:
`frontend/src/pages/AIAssistedBooking_v3.tsx`

To use it:

1. **Backup current file:**
   ```bash
   cd frontend/src/pages
   cp AIAssistedBooking.tsx AIAssistedBooking_old.tsx
   ```

2. **Check the new version** (I started it but you'll need to complete it)

3. **Test locally** before deploying

---

## 📞 Need Help?

The backend is ready (`/triage` endpoint working).
You just need to update the frontend to use it!

Check:
- `ai-service/disease_ai/API_CHANGES.md` for API docs
- `ai-service/disease_ai/app/triage_engine.py` for logic
