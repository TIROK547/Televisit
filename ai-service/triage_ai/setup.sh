#!/bin/bash

# Medical Triage Project Setup Script
# This script creates the complete project structure

echo "Creating Medical Triage Project Structure..."

# Create main project directory
mkdir -p medical_triage
cd medical_triage

# Create subdirectories
mkdir -p services
mkdir -p ml
mkdir -p data/model

echo "✓ Created directories"

# Create __init__.py files
touch services/__init__.py
touch ml/__init__.py

echo "✓ Created __init__.py files"

# Create .env file
cat > .env << 'EOF'
PORT=8002
HOST=0.0.0.0
MODEL_PATH=./data/model/triage_model.pth
EOF

echo "✓ Created .env file"

# Create requirements.txt
cat > requirements.txt << 'EOF'
fastapi==0.104.1
uvicorn==0.24.0
pydantic==2.5.0
python-dotenv==1.0.0
torch==2.1.0
transformers==4.35.0
scikit-learn==1.3.2
pandas==2.1.3
numpy==1.26.2
EOF

echo "✓ Created requirements.txt"

# Create config.py
cat > config.py << 'EOF'
from typing import List, Tuple, Dict
from dotenv import load_dotenv
import os

load_dotenv()

PORT = int(os.getenv("PORT", 8002))
HOST = os.getenv("HOST", "0.0.0.0")
MODEL_PATH = os.getenv("MODEL_PATH", "./data/model/triage_model.pth")

# Medical fields (Farsi, English)
MEDICAL_FIELDS: List[Tuple[str, str]] = [
    ("قلب و عروق", "Cardiology"),
    ("گوارش", "Gastroenterology"),
    ("مغز و اعصاب", "Neurology"),
    ("ارتوپدی", "Orthopedics"),
    ("پوست و مو", "Dermatology"),
    ("چشم پزشکی", "Ophthalmology"),
    ("گوش و حلق و بینی", "ENT"),
    ("روانپزشکی", "Psychiatry"),
    ("داخلی", "Internal Medicine"),
    ("ریه", "Pulmonology"),
    ("کلیه و مجاری ادراری", "Urology"),
    ("زنان و زایمان", "Gynecology"),
    ("کودکان", "Pediatrics"),
    ("غدد", "Endocrinology"),
    ("خون", "Hematology"),
]

# Create field mappings
FIELD_TO_INDEX = {english: idx for idx, (_, english) in enumerate(MEDICAL_FIELDS)}
INDEX_TO_FIELD = {idx: (farsi, english) for idx, (farsi, english) in enumerate(MEDICAL_FIELDS)}

SUPPORTED_LANGUAGES = ["farsi", "english", "arabic", "turkish"]
EOF

echo "✓ Created config.py"

# Create models.py
cat > models.py << 'EOF'
from pydantic import BaseModel

class TriageRequest(BaseModel):
    symptoms: str
    language: str = "english"

class TriageResponse(BaseModel):
    recommended_field_farsi: str
    recommended_field_english: str
    confidence: float
    explanation: str

class TrainingExample(BaseModel):
    symptoms: str
    field: str
    language: str = "english"
EOF

echo "✓ Created models.py"

# Create ml/model.py
cat > ml/model.py << 'EOF'
import torch
import torch.nn as nn
from transformers import AutoTokenizer, AutoModel
from typing import Tuple
import os

class TriageClassifier(nn.Module):
    """Neural network for medical triage classification"""

    def __init__(self, num_classes: int, model_name: str = "bert-base-multilingual-cased"):
        super(TriageClassifier, self).__init__()

        # Use multilingual BERT for multiple language support
        self.bert = AutoModel.from_pretrained(model_name)
        self.dropout = nn.Dropout(0.3)
        self.classifier = nn.Linear(self.bert.config.hidden_size, num_classes)

    def forward(self, input_ids, attention_mask):
        outputs = self.bert(input_ids=input_ids, attention_mask=attention_mask)
        pooled_output = outputs.pooler_output
        pooled_output = self.dropout(pooled_output)
        logits = self.classifier(pooled_output)
        return logits

class TriageModel:
    """Wrapper for the triage classification model"""

    def __init__(self, num_classes: int, model_path: str = None):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.tokenizer = AutoTokenizer.from_pretrained("bert-base-multilingual-cased")
        self.model = TriageClassifier(num_classes).to(self.device)

        if model_path and os.path.exists(model_path):
            self.load_model(model_path)

        self.model.eval()

    def load_model(self, path: str):
        """Load trained model weights"""
        self.model.load_state_dict(torch.load(path, map_location=self.device))
        print(f"Model loaded from {path}")

    def save_model(self, path: str):
        """Save model weights"""
        os.makedirs(os.path.dirname(path), exist_ok=True)
        torch.save(self.model.state_dict(), path)
        print(f"Model saved to {path}")

    def predict(self, symptoms: str) -> Tuple[int, float]:
        """
        Predict medical field from symptoms
        Returns: (field_index, confidence_score)
        """
        self.model.eval()

        # Tokenize input
        inputs = self.tokenizer(
            symptoms,
            return_tensors="pt",
            padding=True,
            truncation=True,
            max_length=512
        ).to(self.device)

        # Get predictions
        with torch.no_grad():
            logits = self.model(**inputs)
            probabilities = torch.softmax(logits, dim=-1)
            confidence, predicted_class = torch.max(probabilities, dim=-1)

        return predicted_class.item(), confidence.item()
EOF

echo "✓ Created ml/model.py"

# Create ml/train.py
cat > ml/train.py << 'EOF'
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from transformers import AutoTokenizer
from sklearn.model_selection import train_test_split
import json
from typing import List
import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ml.model import TriageClassifier
from config import FIELD_TO_INDEX, MODEL_PATH

class TriageDataset(Dataset):
    """Dataset for medical triage training"""

    def __init__(self, symptoms: List[str], labels: List[int], tokenizer, max_length: int = 512):
        self.symptoms = symptoms
        self.labels = labels
        self.tokenizer = tokenizer
        self.max_length = max_length

    def __len__(self):
        return len(self.symptoms)

    def __getitem__(self, idx):
        symptom = self.symptoms[idx]
        label = self.labels[idx]

        encoding = self.tokenizer(
            symptom,
            padding='max_length',
            truncation=True,
            max_length=self.max_length,
            return_tensors='pt'
        )

        return {
            'input_ids': encoding['input_ids'].flatten(),
            'attention_mask': encoding['attention_mask'].flatten(),
            'label': torch.tensor(label, dtype=torch.long)
        }

def train_model(training_data_path: str, epochs: int = 10, batch_size: int = 16):
    """
    Train the triage model

    Args:
        training_data_path: Path to JSON file with training data
        epochs: Number of training epochs
        batch_size: Batch size for training
    """
    # Load training data
    with open(training_data_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    symptoms = [item['symptoms'] for item in data]
    fields = [item['field'] for item in data]

    # Convert fields to indices
    labels = [FIELD_TO_INDEX[field] for field in fields]

    # Split data
    X_train, X_val, y_train, y_val = train_test_split(
        symptoms, labels, test_size=0.2, random_state=42
    )

    # Initialize tokenizer and model
    tokenizer = AutoTokenizer.from_pretrained("bert-base-multilingual-cased")
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = TriageClassifier(num_classes=len(FIELD_TO_INDEX)).to(device)

    # Create datasets
    train_dataset = TriageDataset(X_train, y_train, tokenizer)
    val_dataset = TriageDataset(X_val, y_val, tokenizer)

    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size)

    # Training setup
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=2e-5)

    # Training loop
    print(f"Training on {device}")
    print(f"Training samples: {len(X_train)}, Validation samples: {len(X_val)}")

    best_val_acc = 0
    for epoch in range(epochs):
        # Training
        model.train()
        train_loss = 0
        train_correct = 0

        for batch in train_loader:
            input_ids = batch['input_ids'].to(device)
            attention_mask = batch['attention_mask'].to(device)
            labels = batch['label'].to(device)

            optimizer.zero_grad()
            outputs = model(input_ids, attention_mask)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()

            train_loss += loss.item()
            _, predicted = torch.max(outputs, 1)
            train_correct += (predicted == labels).sum().item()

        train_acc = train_correct / len(X_train)

        # Validation
        model.eval()
        val_loss = 0
        val_correct = 0

        with torch.no_grad():
            for batch in val_loader:
                input_ids = batch['input_ids'].to(device)
                attention_mask = batch['attention_mask'].to(device)
                labels = batch['label'].to(device)

                outputs = model(input_ids, attention_mask)
                loss = criterion(outputs, labels)

                val_loss += loss.item()
                _, predicted = torch.max(outputs, 1)
                val_correct += (predicted == labels).sum().item()

        val_acc = val_correct / len(X_val)

        print(f"Epoch {epoch+1}/{epochs}")
        print(f"Train Loss: {train_loss/len(train_loader):.4f}, Train Acc: {train_acc:.4f}")
        print(f"Val Loss: {val_loss/len(val_loader):.4f}, Val Acc: {val_acc:.4f}")
        print("-" * 50)

        # Save best model
        if val_acc > best_val_acc:
            best_val_acc = val_acc
            os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
            torch.save(model.state_dict(), MODEL_PATH)
            print(f"Model saved with validation accuracy: {val_acc:.4f}")

    print(f"Training complete! Best validation accuracy: {best_val_acc:.4f}")

if __name__ == "__main__":
    # Train the model
    train_model("./data/training_data.json", epochs=10, batch_size=16)
EOF

echo "✓ Created ml/train.py"

# Create services/triage_service.py
cat > services/triage_service.py << 'EOF'
from fastapi import HTTPException
import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models import TriageRequest, TriageResponse
from ml.model import TriageModel
from config import MEDICAL_FIELDS, MODEL_PATH, INDEX_TO_FIELD, SUPPORTED_LANGUAGES

class TriageService:
    def __init__(self):
        self.model = TriageModel(num_classes=len(MEDICAL_FIELDS), model_path=MODEL_PATH)

    @staticmethod
    def validate_language(language: str) -> None:
        """Validate if the language is supported"""
        if language not in SUPPORTED_LANGUAGES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported language. Supported: {SUPPORTED_LANGUAGES}"
            )

    async def analyze_symptoms(self, request: TriageRequest) -> TriageResponse:
        """
        Analyze patient symptoms and recommend a medical field
        """
        try:
            self.validate_language(request.language)

            # Get prediction from model
            field_index, confidence = self.model.predict(request.symptoms)

            # Get field names
            farsi_name, english_name = INDEX_TO_FIELD[field_index]

            # Generate explanation
            explanation = f"Based on the symptoms, the model recommends {english_name} with {confidence:.2%} confidence."

            return TriageResponse(
                recommended_field_farsi=farsi_name,
                recommended_field_english=english_name,
                confidence=confidence,
                explanation=explanation
            )

        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Triage error: {str(e)}"
            )
EOF

echo "✓ Created services/triage_service.py"

# Create main.py
cat > main.py << 'EOF'
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from config import MEDICAL_FIELDS, SUPPORTED_LANGUAGES, PORT, HOST
from models import TriageRequest, TriageResponse
from services.triage_service import TriageService

app = FastAPI(title="Medical Triage API - Local AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize service
triage_service = TriageService()

@app.get("/")
async def root():
    return {
        "message": "Medical Triage API - Local AI Model",
        "endpoints": {
            "/triage": "POST - Get field recommendation based on symptoms",
            "/fields": "GET - List all available medical fields",
            "/languages": "GET - List all supported languages"
        }
    }

@app.get("/fields")
async def get_fields():
    """Get list of all available medical fields"""
    return {
        "fields": [
            {"farsi": farsi, "english": english}
            for farsi, english in MEDICAL_FIELDS
        ]
    }

@app.get("/languages")
async def get_languages():
    """Get list of all supported languages"""
    return {
        "languages": SUPPORTED_LANGUAGES
    }

@app.post("/triage", response_model=TriageResponse)
async def triage_patient(request: TriageRequest):
    """Analyze symptoms and recommend a medical field"""
    return await triage_service.analyze_symptoms(request)

if __name__ == "__main__":
    uvicorn.run(app, host=HOST, port=PORT)
EOF

echo "✓ Created main.py"

# Create sample training data
cat > data/training_data.json << 'EOF'
[
    {
        "symptoms": "chest pain, shortness of breath, sweating, arm pain",
        "field": "Cardiology",
        "language": "english"
    },
    {
        "symptoms": "درد قفسه سینه، تنگی نفس، تعریق",
        "field": "Cardiology",
        "language": "farsi"
    },
    {
        "symptoms": "stomach pain, nausea, vomiting, diarrhea",
        "field": "Gastroenterology",
        "language": "english"
    },
    {
        "symptoms": "درد شکم، حالت تهوع، استفراغ",
        "field": "Gastroenterology",
        "language": "farsi"
    },
    {
        "symptoms": "severe headache, dizziness, vision problems, numbness",
        "field": "Neurology",
        "language": "english"
    },
    {
        "symptoms": "سردرد شدید، سرگیجه، مشکلات بینایی",
        "field": "Neurology",
        "language": "farsi"
    },
    {
        "symptoms": "knee pain, joint swelling, difficulty walking",
        "field": "Orthopedics",
        "language": "english"
    },
    {
        "symptoms": "درد زانو، تورم مفصل، مشکل در راه رفتن",
        "field": "Orthopedics",
        "language": "farsi"
    },
    {
        "symptoms": "skin rash, itching, redness, dry skin",
        "field": "Dermatology",
        "language": "english"
    },
    {
        "symptoms": "بثورات پوستی، خارش، قرمزی پوست",
        "field": "Dermatology",
        "language": "farsi"
    },
    {
        "symptoms": "blurry vision, eye pain, red eyes, sensitivity to light",
        "field": "Ophthalmology",
        "language": "english"
    },
    {
        "symptoms": "تاری دید، درد چشم، قرمزی چشم",
        "field": "Ophthalmology",
        "language": "farsi"
    },
    {
        "symptoms": "ear pain, hearing loss, ringing in ears, sore throat",
        "field": "ENT",
        "language": "english"
    },
    {
        "symptoms": "درد گوش، کم شنوایی، وزوز گوش، گلودرد",
        "field": "ENT",
        "language": "farsi"
    },
    {
        "symptoms": "depression, anxiety, mood swings, sleep problems",
        "field": "Psychiatry",
        "language": "english"
    },
    {
        "symptoms": "افسردگی، اضطراب، نوسانات خلقی",
        "field": "Psychiatry",
        "language": "farsi"
    },
    {
        "symptoms": "fever, fatigue, body aches, weakness",
        "field": "Internal Medicine",
        "language": "english"
    },
    {
        "symptoms": "تب، خستگی، درد بدن، ضعف",
        "field": "Internal Medicine",
        "language": "farsi"
    },
    {
        "symptoms": "cough, difficulty breathing, wheezing, chest tightness",
        "field": "Pulmonology",
        "language": "english"
    },
    {
        "symptoms": "سرفه، مشکل تنفسی، خس خس سینه",
        "field": "Pulmonology",
        "language": "farsi"
    }
]
EOF

echo "✓ Created sample training data"

# Create .gitignore
cat > .gitignore << 'EOF'
.env
__pycache__/
*.pyc
*.pyo
*.pyd
.Python
data/model/*.pth
*.log
.vscode/
.idea/
EOF

echo "✓ Created .gitignore"

# Create README.md
cat > README.md << 'EOF'
# Medical Triage AI System

Local AI-powered medical triage system using multilingual BERT.

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Add more training data to `data/training_data.json`

3. Train the model:
```bash
python ml/train.py
```

4. Run the API:
```bash
python main.py
```

## API Endpoints

- `GET /` - API information
- `GET /fields` - List all medical fields
- `GET /languages` - List supported languages
- `POST /triage` - Analyze symptoms and get recommendation

## Training Data Format

```json
{
    "symptoms": "chest pain, shortness of breath",
    "field": "Cardiology",
    "language": "english"
}
```

Add hundreds or thousands of examples for best accuracy!
EOF

echo "✓ Created README.md"

echo ""
echo "========================================"
echo "✅ Project structure created successfully!"
echo "========================================"
echo ""
echo "Project location: $(pwd)"
echo ""
echo "Next steps:"
echo "1. cd medical_triage"
echo "2. pip install -r requirements.txt"
echo "3. Add more training data to data/training_data.json"
echo "4. python ml/train.py"
echo "5. python main.py"
echo ""
echo "Happy coding! 🚀"