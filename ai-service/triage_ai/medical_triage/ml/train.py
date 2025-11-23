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
