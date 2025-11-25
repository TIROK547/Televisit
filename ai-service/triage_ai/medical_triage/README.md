# 🤖 Medical Triage AI - Quick Guide

A local AI model that recommends medical specialists based on symptoms. Supports 19 specialties in 7+ languages.

## 🚀 Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Train the Model
```bash
# Generate training data (creates 100K+ examples)
python3 generate_training_data.py

# Train the model (3-6 hours on GPU)
python3 ml/train.py
```

### 3. Run the API
```bash
python3 main.py
# API available at http://localhost:8002
```

## 📡 API Usage

### Auto-detect language (recommended)
```bash
curl -X POST http://localhost:8002/triage \
  -H "Content-Type: application/json" \
  -d '{"symptoms": "chest pain, shortness of breath"}'
```

### Specify language
```bash
curl -X POST http://localhost:8002/triage \
  -H "Content-Type: application/json" \
  -d '{"symptoms": "درد قفسه سینه", "language": "farsi"}'
```

### Response
```json
{
  "recommended_field_english": "Cardiology",
  "recommended_field_farsi": "قلب و عروق",
  "confidence": 0.95,
  "detected_language": "english"
}
```

## 🎯 Supported Specialties (19)

Cardiology • Gastroenterology • Neurology • Orthopedics • Dermatology • Ophthalmology • ENT • Psychiatry • Internal Medicine • Pulmonology • Urology • Gynecology • Pediatrics • Endocrinology • Hematology • Nephrology • Oncology • Infectious Diseases • Allergy & Immunology

## 🌍 Supported Languages (7+)

English • Farsi • Arabic • Turkish • Spanish • French • German

**Auto-detection works for 50+ languages!**

## 🔧 Add New Specialty

1. Edit `data/fields_and_symptoms.json`:
```json
{
  "id": "rheumatology",
  "names": {"english": "Rheumatology", "farsi": "روماتولوژی"},
  "symptoms": [
    {"english": "joint pain", "farsi": "درد مفصل"}
  ]
}
```

2. Regenerate data and retrain:
```bash
python3 generate_training_data.py
python3 ml/train.py
```

## 🌐 Add New Language

1. Add translations to `data/fields_and_symptoms.json`:
```json
{
  "english": "chest pain",
  "farsi": "درد قفسه سینه",
  "italian": "dolore al petto"  ← Add this
}
```

2. Update `config.py`:
```python
SUPPORTED_LANGUAGES = [..., "italian"]
```

3. Regenerate and retrain:
```bash
python3 generate_training_data.py
python3 ml/train.py
```

## 🔥 Training Tips

### Memory Issues?
```python
# In ml/train.py, reduce batch size:
train_model(batch_size=1, accumulation_steps=16)
```

### Train on CPU?
```bash
CUDA_VISIBLE_DEVICES="" python3 ml/train.py
```

### Faster training?
```python
# In ml/model.py, use smaller model:
self.bert = AutoModel.from_pretrained("distilbert-base-multilingual-cased")
```

## 📊 Model Performance

| Training Data | Accuracy | Training Time (GPU) |
|--------------|----------|-------------------|
| 10K examples | 70-80% | 1-2 hours |
| 50K examples | 85-90% | 3-6 hours |
| 100K+ examples | 90-95% | 6-12 hours |

## 🛠️ Key Files

```
ml/
├── model.py        # Neural network (BERT-based)
├── train.py        # Training script
data/
├── fields_and_symptoms.json  # Medical knowledge base
├── training_data.json        # Generated training data
├── model/
│   └── triage_model.pth     # Trained model weights
```

## 🐛 Troubleshooting

**Model size mismatch?**
```bash
# Config doesn't match trained model
python3 inspect_training_data.py  # Find number of fields
rm data/model/triage_model.pth    # Delete old model
python3 ml/train.py                # Retrain
```

**Low accuracy?**
- Add more training examples (1000+ per specialty)
- Balance dataset (equal examples per specialty)
- Train longer (increase epochs)
- Use real patient data

**Slow predictions?**
- Use GPU for inference
- Reduce sequence length (512 → 128)
- Use DistilBERT instead of BERT

## 💡 How It Works

1. **Input**: User describes symptoms in any language
2. **Auto-detect**: System identifies language (optional)
3. **Tokenize**: Text converted to BERT tokens
4. **Predict**: Multilingual BERT processes tokens
5. **Output**: Returns most likely specialty + confidence

## 📈 Architecture

```
Symptoms → BERT Tokenizer → Multilingual BERT (768d) 
         → Dropout (0.3) → Linear Classifier (19 classes) 
         → Softmax → Specialty + Confidence
```

**Model**: `bert-base-multilingual-cased` (177M parameters)  
**Training**: Mixed precision (FP16), gradient accumulation  
**Optimization**: AdamW, learning rate 2e-5  

## ⚡ Quick Commands

```bash
# Inspect training data
python3 inspect_training_data.py

# Fix training data format
python3 fix_training_data.py

# Check model info
python3 config.py

# Test API
curl http://localhost:8002/docs  # Swagger UI
```

## 🎓 Advanced: Custom Training

```python
# ml/train.py - Customize training
train_model(
    training_data_path="./data/training_data.json",
    epochs=10,              # More epochs = better accuracy
    batch_size=2,           # Lower = less memory
    accumulation_steps=8,   # Higher = stable training
    max_length=256          # Shorter = faster training
)
```

## 📝 Important Notes

- ⚠️ **Not for medical diagnosis** - Triage assistance only
- 🔒 **Privacy**: All processing happens locally, no external APIs
- 💾 **Storage**: Model file ~700MB, training data ~50MB
- 🎯 **Accuracy**: Depends on training data quality and quantity
- 🔄 **Updates**: Retrain model when adding fields or languages

---

**Need help?** Check full documentation in `README.md` or visit `/docs` endpoint.