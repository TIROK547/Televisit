from fastapi import FastAPI
from pydantic import BaseModel
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch

app = FastAPI()
tokenizer = AutoTokenizer.from_pretrained('final_model_multi')
model = AutoModelForSequenceClassification.from_pretrained('final_model_multi')

class Req(BaseModel):
    text: str

@app.post("/predict")
def predict(req: Req):
    inputs = tokenizer(req.text, return_tensors='pt', truncation=True, padding=True, max_length=128)
    with torch.no_grad():
        logits = model(**inputs).logits
    probs = torch.softmax(logits, dim=1).cpu().numpy()[0]
    p_em = float(probs[1])
    threshold = 0.3
    label = 'emergency' if p_em>threshold else 'non_emergency'
    return {'label':label, 'probability_emergency':p_em}
