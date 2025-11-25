import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from transformers import AutoTokenizer
from sklearn.model_selection import train_test_split
import json
from typing import List
import sys
import os
from torch.cuda.amp import GradScaler
from torch.amp import autocast

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ml.model import TriageClassifier
from config import FIELD_TO_INDEX, MODEL_PATH


class TriageDataset(Dataset):
    """Dataset for medical triage training"""

    def __init__(self, symptoms: List[str], labels: List[int], tokenizer, max_length: int = 128):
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


def train_model(training_data_path: str, epochs: int = 10, batch_size: int = 1,
                accumulation_steps: int = 8, max_length: int = 128):
    """
    Train the triage model with memory optimization

    Args:
        training_data_path: Path to JSON file with training data
        epochs: Number of training epochs
        batch_size: Batch size for training (small for memory efficiency)
        accumulation_steps: Gradient accumulation steps (effective_batch = batch_size * accumulation_steps)
        max_length: Maximum sequence length (reduced from 512 to save memory)
    """
    # Load training data
    print(f"Loading training data from {training_data_path}...")
    with open(training_data_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    print(f"Loaded {len(data)} training examples")

    symptoms = []
    labels = []

    # Convert field names to indices (supports all languages)
    for item in data:
        symptom = item['symptoms']

        # Try field_id first (preferred), then fall back to field name
        if 'field_id' in item:
            field_key = item['field_id']
        else:
            field_key = item['field']

        # Check if field exists in mapping
        if field_key not in FIELD_TO_INDEX:
            print(f"⚠️  Warning: Unknown field '{field_key}', skipping...")
            continue

        symptoms.append(symptom)
        labels.append(FIELD_TO_INDEX[field_key])

    print(f"Successfully mapped {len(symptoms)} examples")

    if len(symptoms) == 0:
        print("❌ Error: No valid training examples found!")
        print("\nAvailable field mappings:")
        for field_name in sorted(set(FIELD_TO_INDEX.keys())):
            print(f"  - {field_name}")
        return

    # Print label distribution
    label_counts = {}
    for label in labels:
        label_counts[label] = label_counts.get(label, 0) + 1

    print("\nLabel distribution:")
    for label, count in sorted(label_counts.items()):
        print(f"  Index {label}: {count} examples")

    # Split data
    X_train, X_val, y_train, y_val = train_test_split(
        symptoms, labels, test_size=0.2, random_state=42, stratify=labels
    )

    # Initialize tokenizer and model
    print("\nInitializing model...")
    tokenizer = AutoTokenizer.from_pretrained("bert-base-multilingual-cased")
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    num_classes = len(set(FIELD_TO_INDEX.values()))
    model = TriageClassifier(num_classes=num_classes).to(device)

    # Enable gradient checkpointing to save memory
    if hasattr(model, 'bert') and hasattr(model.bert, 'gradient_checkpointing_enable'):
        model.bert.gradient_checkpointing_enable()
        print("✓ Gradient checkpointing enabled")

    # Create datasets with reduced max_length
    train_dataset = TriageDataset(X_train, y_train, tokenizer, max_length=max_length)
    val_dataset = TriageDataset(X_val, y_val, tokenizer, max_length=max_length)

    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size)

    # Training setup
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=2e-5)

    # Mixed precision training
    scaler = GradScaler()

    # Calculate effective batch size
    effective_batch_size = batch_size * accumulation_steps

    # Training loop
    print(f"\nTraining on {device}")
    print(f"Training samples: {len(X_train)}, Validation samples: {len(X_val)}")
    print(f"Number of classes: {num_classes}")
    print(f"Batch size: {batch_size}, Accumulation steps: {accumulation_steps}")
    print(f"Effective batch size: {effective_batch_size}")
    print(f"Max sequence length: {max_length}")
    print("=" * 60)

    best_val_acc = 0
    for epoch in range(epochs):
        # Training
        model.train()
        train_loss = 0
        train_correct = 0
        optimizer.zero_grad()

        for batch_idx, batch in enumerate(train_loader):
            input_ids = batch['input_ids'].to(device)
            attention_mask = batch['attention_mask'].to(device)
            labels_batch = batch['label'].to(device)

            # Mixed precision forward pass
            with autocast("cuda"):
                outputs = model(input_ids, attention_mask)
                loss = criterion(outputs, labels_batch)
                # Normalize loss for gradient accumulation
                loss = loss / accumulation_steps

            # Backward pass with gradient scaling
            scaler.scale(loss).backward()

            # Update weights every accumulation_steps
            if (batch_idx + 1) % accumulation_steps == 0:
                scaler.step(optimizer)
                scaler.update()
                optimizer.zero_grad()

                # Clear cache periodically
                if torch.cuda.is_available():
                    torch.cuda.empty_cache()

            train_loss += loss.item() * accumulation_steps
            _, predicted = torch.max(outputs, 1)
            train_correct += (predicted == labels_batch).sum().item()

            # Print progress every 50 batches
            if (batch_idx + 1) % 50 == 0:
                print(f"  Batch {batch_idx + 1}/{len(train_loader)}, Loss: {loss.item() * accumulation_steps:.4f}")

        # Handle remaining gradients if total batches not divisible by accumulation_steps
        if len(train_loader) % accumulation_steps != 0:
            scaler.step(optimizer)
            scaler.update()
            optimizer.zero_grad()

        train_acc = train_correct / len(X_train)

        # Validation
        model.eval()
        val_loss = 0
        val_correct = 0

        with torch.no_grad():
            for batch in val_loader:
                input_ids = batch['input_ids'].to(device)
                attention_mask = batch['attention_mask'].to(device)
                labels_batch = batch['label'].to(device)

                # Mixed precision validation
                with autocast("cuda"):
                    outputs = model(input_ids, attention_mask)
                    loss = criterion(outputs, labels_batch)

                val_loss += loss.item()
                _, predicted = torch.max(outputs, 1)
                val_correct += (predicted == labels_batch).sum().item()

        val_acc = val_correct / len(X_val)

        print(f"\n{'=' * 60}")
        print(f"Epoch {epoch + 1}/{epochs}")
        print(f"Train Loss: {train_loss / len(train_loader):.4f}, Train Acc: {train_acc:.4f}")
        print(f"Val Loss: {val_loss / len(val_loader):.4f}, Val Acc: {val_acc:.4f}")

        # Save best model
        if val_acc > best_val_acc:
            best_val_acc = val_acc
            os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
            torch.save(model.state_dict(), MODEL_PATH)
            print(f"✓ Model saved with validation accuracy: {val_acc:.4f}")

        print("=" * 60 + "\n")

        # Clear cache after each epoch
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    print(f"\n{'=' * 60}")
    print(f"✅ Training complete!")
    print(f"Best validation accuracy: {best_val_acc:.4f}")
    print(f"Model saved to: {MODEL_PATH}")
    print("=" * 60)


if __name__ == "__main__":
    # Train the model with optimized settings for low memory GPU
    # batch_size=2: Small batch to fit in GPU memory
    # accumulation_steps=8: Effective batch size = 2 * 8 = 16
    # max_length=256: Reduced from 512 to save memory
    train_model(
        "./data/training_data.json",
        epochs=10,
        batch_size=2,
        accumulation_steps=8,
        max_length=256
    )