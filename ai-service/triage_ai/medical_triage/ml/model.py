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

        # Tokenize input - explicitly exclude token_type_ids
        inputs = self.tokenizer(
            symptoms,
            return_tensors="pt",
            padding=True,
            truncation=True,
            max_length=512,
            return_token_type_ids=False  # Important: Don't return token_type_ids
        )

        # Move to device
        input_ids = inputs['input_ids'].to(self.device)
        attention_mask = inputs['attention_mask'].to(self.device)

        # Get predictions
        with torch.no_grad():
            logits = self.model(input_ids, attention_mask)
            probabilities = torch.softmax(logits, dim=-1)
            confidence, predicted_class = torch.max(probabilities, dim=-1)

        return predicted_class.item(), confidence.item()