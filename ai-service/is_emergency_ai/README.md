# 🏥 Medical Symptom Classifier

An AI-powered medical symptom classifier that determines whether symptoms indicate an emergency situation. Supports multiple languages including English, Farsi, and Arabic.

## 📋 Table of Contents

- [Features](#features)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Usage](#usage)
- [Training the Model](#training-the-model)
- [API Documentation](#api-documentation)
- [Web Interface](#web-interface)
- [Data Sources](#data-sources)
- [Contributing](#contributing)
- [License](#license)
- [Disclaimer](#disclaimer)

## ✨ Features

- 🤖 **AI-Powered Classification**: Uses BERT multilingual model for accurate predictions
- 🌍 **Multilingual Support**: Works with English, Farsi, and Arabic
- 📊 **Incremental Training**: Continue training without losing previous knowledge
- 🔄 **RESTful API**: Easy integration with FastAPI
- 💻 **Web Interface**: Simple, user-friendly UI
- 📈 **Detailed Metrics**: Tracks accuracy, precision, recall, and F1-score
- 💾 **Checkpoint System**: Save and restore training progress

## 📁 Project Structure

```
medical-symptom-classifier/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application
│   └── predict.py           # Prediction logic
├── data/
│   ├── dataset.json         # Training data
│   └── README.md            # Data documentation
├── model/
│   ├── pytorch_model.bin    # Trained model weights
│   ├── config.json          # Model configuration
│   ├── tokenizer/           # Tokenizer files
│   └── checkpoints/         # Training checkpoints
├── frontend/
│   └── index.html           # Web interface
├── train.py                 # Training script
├── requirements.txt         # Python dependencies
├── README.md               # This file
├── SETUP.md                # Detailed setup guide
└── API.md                  # API documentation
```

## 🚀 Installation

### Prerequisites

- Python 3.8 or higher
- pip package manager
- (Optional) CUDA-capable GPU for faster training

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/medical-symptom-classifier.git
cd medical-symptom-classifier
```

### Step 2: Create Virtual Environment

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Linux/Mac
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Dependencies

```bash
pip install -r requirements.txt
```

### Step 4: Prepare Data

Create your dataset in `data/dataset.json`:

```json
[
  {
    "symptoms": "Severe chest pain and difficulty breathing",
    "is_emergency": 1
  },
  {
    "symptoms": "Mild headache for 2 days",
    "is_emergency": 0
  }
]
```

## 📖 Usage

### Training the Model

#### First Training (New Model)

```bash
python train.py
```

Or customize the training:

```python
from train import train_model

train_model(
    data_path="data/dataset.json",
    model_dir="model",
    epochs=5,
    batch_size=8,
    learning_rate=2e-5,
    load_existing=False  # Create new model
)
```

#### Incremental Training (Continue Training)

```bash
python train.py --continue
```

Or in code:

```python
train_model(
    data_path="data/new_dataset.json",
    load_existing=True,  # Continue from existing model
    epochs=3,
    learning_rate=1e-5  # Lower LR for fine-tuning
)
```

### Running the API

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

### Using the Web Interface

1. Start the API server
2. Open `frontend/index.html` in your browser
3. Enter symptoms and click "Check Symptoms"

## 🎯 Training the Model

### Dataset Format

Your `dataset.json` should follow this structure:

```json
[
  {
    "symptoms": "symptom description here",
    "is_emergency": 1
  }
]
```

- `symptoms`: Text description in any supported language
- `is_emergency`: `1` for emergency, `0` for non-emergency

### Training Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| `epochs` | 3 | Number of training epochs |
| `batch_size` | 8 | Training batch size |
| `learning_rate` | 2e-5 | Learning rate (use 1e-5 for fine-tuning) |
| `max_len` | 128 | Maximum sequence length |
| `load_existing` | False | Continue from existing model |

### Training Tips

1. **Start Small**: Begin with 3-5 epochs, evaluate, then continue if needed
2. **Lower Learning Rate**: Use 1e-5 when fine-tuning existing models
3. **Monitor F1-Score**: Best indicator for imbalanced datasets
4. **Use Checkpoints**: Save after each epoch to prevent data loss
5. **Stratified Split**: Ensures balanced train/validation sets

## 📡 API Documentation

### Endpoint: POST /predict

Predicts whether symptoms indicate an emergency.

**Request:**

```json
{
  "symptoms": "Severe chest pain, shortness of breath"
}
```

**Response:**

```json
{
  "input": "Severe chest pain, shortness of breath",
  "is_emergency": true,
  "confidence": 0.95,
  "prediction": 1
}
```

**cURL Example:**

```bash
curl -X POST "http://localhost:8000/predict" \
     -H "Content-Type: application/json" \
     -d '{"symptoms": "Severe headache and dizziness"}'
```

**Python Example:**

```python
import requests

response = requests.post(
    "http://localhost:8000/predict",
    json={"symptoms": "Severe chest pain"}
)
print(response.json())
```

## 💻 Web Interface

The web interface provides:

- ✅ Simple symptom input
- ✅ Real-time emergency classification
- ✅ Confidence score visualization
- ✅ Color-coded results (red = emergency, green = safe)
- ✅ Mobile responsive design

### Customization

Update the API URL in `frontend/index.html`:

```javascript
const API_URL = 'http://your-api-url.com/predict';
```

## 📊 Data Sources

### English Sources

1. **MIMIC-III**: Clinical database from MIT
   - URL: https://physionet.org/
   - Requires: Registration and training

2. **Kaggle Datasets**:
   - Symptom2Disease
   - Medical Q&A datasets

### Farsi Sources

1. **Salamatinet.com**: Persian medical forum
2. **Iranian Medical Universities**: Contact for datasets
3. **Translation**: Use Google Translate API on English datasets

### Arabic Sources

1. **Webteb.com**: Arabic medical content
2. **Altibbi.com**: Medical Q&A platform
3. **Arabic Medical Forums**

### Data Collection Tips

- ✅ Ensure balanced dataset (50% emergency, 50% non-emergency)
- ✅ Include diverse symptoms
- ✅ Get proper ethical approval
- ✅ Comply with GDPR/HIPAA regulations
- ✅ Remove personally identifiable information (PII)

## 🤝 Contributing

We welcome contributions! Here's how:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open a Pull Request**

### Development Guidelines

- Follow PEP 8 style guide
- Add tests for new features
- Update documentation
- Ensure all tests pass

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Disclaimer

**IMPORTANT MEDICAL DISCLAIMER:**

This tool is for **educational and research purposes only**. It should NOT be used as:

- ❌ A substitute for professional medical advice
- ❌ A diagnostic tool for real patients
- ❌ Emergency decision-making system
- ❌ Medical treatment guidance

**Always consult qualified healthcare professionals for medical advice.**

The developers and contributors are not liable for any medical decisions made based on this tool's output.

## 🐛 Troubleshooting

### Common Issues

**1. CORS Error (405 Method Not Allowed)**

Add CORS middleware to FastAPI:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**2. CUDA Out of Memory**

Reduce batch size:

```python
train_model(batch_size=4)  # Instead of 8
```

**3. Model Not Loading**

Ensure model directory structure:

```
model/
├── pytorch_model.bin
├── config.json
└── tokenizer/
    ├── tokenizer_config.json
    └── vocab.txt
```

**4. Poor Accuracy**

- Check dataset balance
- Increase training epochs
- Add more training data
- Try different learning rates

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/medical-symptom-classifier/issues)
- **Email**: your.email@example.com
- **Documentation**: See [SETUP.md](SETUP.md) and [API.md](API.md)

## 🙏 Acknowledgments

- Hugging Face for transformers library
- FastAPI team
- BERT multilingual model creators
- Medical data providers

---

**Made with ❤️ for healthcare innovation**

Last Updated: November 2025

---

# 📋 SETUP.md

## Detailed Setup Guide

### System Requirements

**Minimum:**
- CPU: 4 cores
- RAM: 8GB
- Storage: 5GB free space
- Internet connection for model downloads

**Recommended:**
- CPU: 8+ cores
- RAM: 16GB+
- GPU: NVIDIA GPU with 8GB+ VRAM
- Storage: 20GB free space

### Installation Steps

#### 1. Python Environment

```bash
# Check Python version
python --version  # Should be 3.8+

# Install Python if needed
# Windows: Download from python.org
# Ubuntu: sudo apt install python3.8 python3-pip
# Mac: brew install python@3.8
```

#### 2. Install Dependencies

```bash
# Create requirements.txt
cat > requirements.txt << EOF
torch>=2.0.0
transformers>=4.30.0
fastapi>=0.100.0
uvicorn[standard]>=0.23.0
scikit-learn>=1.3.0
pydantic>=2.0.0
tqdm>=4.65.0
numpy>=1.24.0
EOF

# Install
pip install -r requirements.txt
```

#### 3. Verify Installation

```python
# test_installation.py
import torch
import transformers
from fastapi import FastAPI

print(f"✅ PyTorch: {torch.__version__}")
print(f"✅ Transformers: {transformers.__version__}")
print(f"✅ CUDA Available: {torch.cuda.is_available()}")
print(f"✅ FastAPI installed")
```

#### 4. Download Pretrained Model (Optional)

```python
from transformers import AutoTokenizer, AutoModel

model_name = "bert-base-multilingual-cased"
tokenizer = AutoTokenizer.from_pretrained(model_name)
model = AutoModel.from_pretrained(model_name)
print("✅ Model downloaded successfully")
```

### Configuration

#### Environment Variables

Create `.env` file:

```bash
API_HOST=0.0.0.0
API_PORT=8000
MODEL_PATH=./model
DATA_PATH=./data
MAX_SEQUENCE_LENGTH=128
BATCH_SIZE=8
```

#### Directory Structure

```bash
# Create directories
mkdir -p data model/checkpoints frontend app
```

### Running the Application

#### Development Mode

```bash
# Start API with auto-reload
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Production Mode

```bash
# Install gunicorn
pip install gunicorn

# Run with gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Docker Setup (Optional)

```dockerfile
# Dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```bash
# Build and run
docker build -t symptom-classifier .
docker run -p 8000:8000 symptom-classifier
```

---

# 🔌 API.md

## API Reference

### Base URL

```
http://localhost:8000
```

### Authentication

Currently no authentication required. For production, implement:
- API Keys
- OAuth2
- JWT tokens

### Endpoints

#### 1. Health Check

**GET** `/`

Check if API is running.

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0"
}
```

#### 2. Predict Emergency

**POST** `/predict`

Classify symptoms as emergency or non-emergency.

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "symptoms": "string (required)"
}
```

**Response:**
```json
{
  "input": "Severe chest pain",
  "is_emergency": true,
  "confidence": 0.95,
  "prediction": 1,
  "timestamp": "2025-11-12T10:30:00Z"
}
```

**Status Codes:**
- `200`: Success
- `400`: Bad Request (invalid input)
- `422`: Validation Error
- `500`: Internal Server Error

**Examples:**

**JavaScript:**
```javascript
const response = await fetch('http://localhost:8000/predict', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ symptoms: 'Severe headache' })
});
const data = await response.json();
```

**Python:**
```python
import requests

response = requests.post(
    'http://localhost:8000/predict',
    json={'symptoms': 'Severe headache'}
)
print(response.json())
```

**cURL:**
```bash
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{"symptoms":"Severe headache"}'
```

### Error Handling

**Error Response Format:**
```json
{
  "detail": "Error message here"
}
```

**Common Errors:**

1. **Empty symptoms:**
```json
{
  "detail": "Symptoms field cannot be empty"
}
```

2. **Model not loaded:**
```json
{
  "detail": "Model not found. Please train the model first."
}
```

### Rate Limiting

Consider implementing rate limiting for production:

```python
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter

@app.post("/predict")
@limiter.limit("10/minute")
async def predict(request: Request, data: SymptomInput):
    # Your code here
```

---

# 🧪 TESTING.md

## Testing Guide

### Unit Tests

Create `tests/test_api.py`:

```python
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_predict_emergency():
    response = client.post(
        "/predict",
        json={"symptoms": "Severe chest pain"}
    )
    assert response.status_code == 200
    assert "is_emergency" in response.json()

def test_predict_non_emergency():
    response = client.post(
        "/predict",
        json={"symptoms": "Mild headache"}
    )
    assert response.status_code == 200

def test_empty_symptoms():
    response = client.post(
        "/predict",
        json={"symptoms": ""}
    )
    assert response.status_code == 400
```

### Run Tests

```bash
# Install pytest
pip install pytest

# Run tests
pytest tests/ -v
```

---

# 📝 CONTRIBUTING.md

## Contributing Guidelines

### Getting Started

1. Fork the repository
2. Clone your fork: `git clone `
3. Create a branch: `git checkout -b feature/your-feature`
4. Make changes
5. Test your changes
6. Commit: `git commit -m "Add feature"`
7. Push: `git push origin feature/your-feature`
8. Create Pull Request

### Code Style

- Follow PEP 8
- Use type hints
- Add docstrings
- Keep functions small and focused

### Commit Messages

Format: `<type>: <description>`

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting
- `refactor`: Code restructuring
- `test`: Adding tests
- `chore`: Maintenance

Example: `feat: add Arabic language support`

### Pull Request Process

1. Update README if needed
2. Add tests for new features
3. Ensure all tests pass
4. Update CHANGELOG.md
5. Request review from maintainers

---

# 🔒 SECURITY.md

## Security Policy

### Reporting Vulnerabilities

**DO NOT** create public issues for security vulnerabilities.

Email: security@yourproject.com

Include:
- Description of vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

### Best Practices

1. **Never commit API keys or secrets**
2. **Use environment variables**
3. **Implement rate limiting**
4. **Validate all inputs**
5. **Keep dependencies updated**
6. **Use HTTPS in production**
7. **Sanitize user inputs**

### Production Checklist

- [ ] HTTPS enabled
- [ ] Rate limiting configured
- [ ] Input validation
- [ ] Error messages don't expose internals
- [ ] CORS properly configured
- [ ] Dependencies updated
- [ ] Logging implemented
- [ ] Authentication enabled
- [ ] Data encrypted at rest

---

# 📊 CHANGELOG.md

## [1.0.0] - 2025-11-12

### Added
- Initial release
- BERT multilingual model support
- FastAPI backend
- Web interface
- Incremental training
- Checkpoint system
- Multilingual support (English, Farsi, Arabic)

### Changed
- N/A

### Fixed
- N/A

---

# ⚖️ LICENSE

MIT License

Copyright (c) 2025 Alireza Ghotbi Jeshvaghani

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.