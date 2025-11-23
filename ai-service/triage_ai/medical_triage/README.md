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
