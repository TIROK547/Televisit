from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.predict import predict_emergency

app = FastAPI()

# Add CORS middleware - PUT THIS BEFORE YOUR ROUTES
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins (change to specific domain in production)
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods including OPTIONS
    allow_headers=["*"],  # Allows all headers
)

class SymptomInput(BaseModel):
    symptoms: str

@app.post("/predict")
def predict(data: SymptomInput):
    result = predict_emergency(data.symptoms)
    return {"input": data.symptoms, **result}